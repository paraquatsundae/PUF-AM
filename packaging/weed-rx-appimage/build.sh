#!/bin/bash
# Build Weed-RX-x86_64.AppImage. The photo job only: assess, then build.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PY="${WEED_RX_PYTHON:-$HOME/.local/share/venvs/PUFworks-vision/bin/python}"
WORK="$ROOT/packaging/weed-rx-appimage/work"
APPDIR="$WORK/Weed-RX.AppDir"
TOOL="$WORK/appimagetool-x86_64.AppImage"
OUT="${1:-$HOME/Applications/Weed-RX-x86_64.AppImage}"

"$PY" -m pip install --disable-pip-version-check pyinstaller
cd "$ROOT"
"$PY" -m PyInstaller packaging/weed-rx-appimage/weed-rx.spec --noconfirm --clean \
  --distpath "$WORK/dist" --workpath "$WORK/pyi"

# This Python's tkinter is linked to uv's Tcl 9, not Fedora's libtcl.
UVLIB="$HOME/.local/share/uv/python/cpython-3.12.13-linux-x86_64-gnu/lib"
DIST="$WORK/dist/weed-rx/_internal"
cp -a "$UVLIB/libtcl9.0.so" "$UVLIB/libtcl9tk9.0.so" "$DIST/"
rm -rf "$DIST/_tcl_data" "$DIST/_tk_data"
cp -a "$UVLIB/tcl9.0" "$DIST/_tcl_data"
cp -a "$UVLIB/tk9.0" "$DIST/_tk_data"

rm -rf "$APPDIR"
mkdir -p "$APPDIR/usr/bin"
cp -a "$WORK/dist/weed-rx/." "$APPDIR/usr/bin/"
cp "$ROOT/packaging/weed-rx-appimage/AppRun" "$APPDIR/AppRun"
cp "$ROOT/packaging/weed-rx-appimage/weed-rx.desktop" "$APPDIR/weed-rx.desktop"
chmod +x "$APPDIR/AppRun"

"$PY" - << 'PY'
import struct, zlib, pathlib
w = h = 256
rows = []
for y in range(h):
    row = bytearray([0])
    for x in range(w):
        edge = x < 8 or y < 8 or x >= w - 8 or y >= h - 8
        row += bytes((232, 236, 232, 255) if edge else (27, 94, 32, 255))
    rows.append(bytes(row))
raw = b"".join(rows)
def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
pathlib.Path("packaging/weed-rx-appimage/work/Weed-RX.AppDir/weed-rx.png").write_bytes(png)
PY

if [ ! -x "$TOOL" ]; then
  curl -fsSL -o "$TOOL" https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage
  chmod +x "$TOOL"
fi

mkdir -p "$(dirname "$OUT")"
ARCH=x86_64 APPIMAGE_EXTRACT_AND_RUN=1 "$TOOL" "$APPDIR" "$OUT"
chmod +x "$OUT"
echo "Wrote $OUT"
