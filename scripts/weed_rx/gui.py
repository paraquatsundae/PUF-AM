"""Window used when the AppImage is opened with no command."""

import queue
import threading
from pathlib import Path


def launch_gui():
    import tkinter as tk
    from tkinter import filedialog, messagebox, ttk

    from bands import DEFAULT_BANDS
    from weed_rx import assess_folder, build_geojson

    root = tk.Tk()
    root.title("Weed RX")
    root.geometry("640x420")

    photos = tk.StringVar()
    assessed = tk.StringVar()
    geojson = tk.StringVar()
    altitude = tk.StringVar()
    log_q = queue.Queue()

    def choose_photos():
        path = filedialog.askdirectory(title="Folder of drone JPEGs")
        if not path:
            return
        photos.set(path)
        assessed.set(str(Path(path).parent / (Path(path).name + "-assessed")))
        geojson.set(str(Path(assessed.get()) / "weeds.geojson"))

    def write_log(line):
        log.configure(state="normal")
        log.insert("end", line + "\n")
        log.see("end")
        log.configure(state="disabled")

    def pump():
        try:
            while True:
                write_log(log_q.get_nowait())
        except queue.Empty:
            pass
        root.after(200, pump)

    def run():
        if not photos.get():
            messagebox.showerror("Weed RX", "Choose the folder of drone photos.")
            return
        start.configure(state="disabled")

        def work():
            try:
                alt = float(altitude.get()) if altitude.get().strip() else None
                log_q.put("Assessing each photo…")
                count = assess_folder(
                    photos.get(), assessed.get(), 8.8, 6.3, alt, DEFAULT_BANDS, False
                )
                log_q.put(f"Assessed {count} new photos.")
                n_photos, weeds = build_geojson(assessed.get(), geojson.get())
                log_q.put(f"Built {weeds} weeds from {n_photos} photos.")
                log_q.put(geojson.get())
                log_q.put("Import that file on the Weed RX page.")
            except Exception as err:
                log_q.put(str(err))
            finally:
                root.after(0, lambda: start.configure(state="normal"))

        threading.Thread(target=work, daemon=True).start()

    frame = ttk.Frame(root, padding=12)
    frame.pack(fill="both", expand=True)
    ttk.Label(frame, text="Drone photo folder").grid(row=0, column=0, sticky="w")
    ttk.Entry(frame, textvariable=photos, width=52).grid(row=1, column=0, sticky="ew")
    ttk.Button(frame, text="Choose", command=choose_photos).grid(row=1, column=1, padx=(8, 0))
    ttk.Label(frame, text="Altitude in metres, if the photos have none").grid(row=2, column=0, sticky="w", pady=(8, 0))
    ttk.Entry(frame, textvariable=altitude, width=12).grid(row=3, column=0, sticky="w")
    start = ttk.Button(frame, text="Assess photos and build GeoJSON", command=run)
    start.grid(row=4, column=0, sticky="w", pady=(12, 8))
    log = tk.Text(frame, height=12, state="disabled")
    log.grid(row=5, column=0, columnspan=2, sticky="nsew")
    frame.columnconfigure(0, weight=1)
    frame.rowconfigure(5, weight=1)
    pump()
    root.mainloop()
