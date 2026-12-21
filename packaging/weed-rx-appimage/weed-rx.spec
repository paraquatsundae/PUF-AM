# -*- mode: python ; coding: utf-8 -*-
"""Standalone Weed RX assess/build tool. No farm UI."""
from PyInstaller.utils.hooks import collect_all

cv2_datas, cv2_binaries, cv2_hidden = collect_all("cv2")

a = Analysis(
    ["../../scripts/weed_rx/weed_rx.py"],
    pathex=["../../scripts/weed_rx"],
    binaries=cv2_binaries,
    datas=cv2_datas,
    hiddenimports=cv2_hidden
    + ["bands", "detect", "exif_gps", "gsd", "gui", "numpy", "tkinter", "tkinter.filedialog", "tkinter.ttk", "tkinter.messagebox"],
    noarchive=False,
)
pyz = PYZ(a.pure)
exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="weed-rx",
    console=True,
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    name="weed-rx",
)
