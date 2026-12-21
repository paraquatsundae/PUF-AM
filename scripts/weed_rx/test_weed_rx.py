import json
import struct
import tempfile
import unittest
from pathlib import Path

from bands import DEFAULT_BANDS, band_for_area
from detect import detect_mask
from exif_gps import gps_from_jpeg
from gsd import area_m2_from_pixels, ground_sample_distance_m, pixel_offset_to_enu
from weed_rx import build_geojson, hits_to_features


def _tiff_with_gps():
    # 33°55'0" S, 115°4'0" E, altitude 30 m. Little-endian TIFF.
    rationals = struct.pack(
        "<IIIIII IIII IIII",
        33, 1, 55, 1, 0, 1,
        115, 1, 4, 1, 0, 1,
        30, 1,
    )
    # Layout: header, IFD0, GPS IFD, rationals.
    # We'll place rationals after the IFDs and point at them.
    # Simpler: build with known offsets.
    # Header 8 bytes. IFD0 at 8: count 1 + 1 entry 12 + next 4 = 18, ends at 26.
    # GPS IFD at 26: count 6 * 12 + 2 + 4 = 78, ends at 104.
    # Rationals at 104.
    rat_at = 104
    lat_at = rat_at
    lon_at = rat_at + 24
    alt_at = rat_at + 48

    def entry(tag, typ, count, value):
        return struct.pack("<HHII", tag, typ, count, value)

    gps_entries = b"".join(
        [
            entry(1, 2, 2, int.from_bytes(b"S\x00\x00\x00", "little")),
            entry(2, 5, 3, lat_at),
            entry(3, 2, 2, int.from_bytes(b"E\x00\x00\x00", "little")),
            entry(4, 5, 3, lon_at),
            entry(5, 2, 2, int.from_bytes(b"0\x00\x00\x00", "little")),
            entry(6, 5, 1, alt_at),
        ]
    )
    gps_ifd = struct.pack("<H", 6) + gps_entries + struct.pack("<I", 0)
    ifd0 = struct.pack("<H", 1) + entry(0x8825, 4, 1, 26) + struct.pack("<I", 0)
    body = b"II*\x00" + struct.pack("<I", 8) + ifd0 + gps_ifd + rationals
    assert len(body) > alt_at
    xmp = b'drone-dji:RelativeAltitude="28.5" drone-dji:FlightYawDegree="90"'
    # Wrap TIFF as a JPEG APP1 so the JPEG walker is covered too.
    payload = b"Exif\x00\x00" + body
    app = b"\xff\xe1" + struct.pack(">H", len(payload) + 2) + payload
    return b"\xff\xd8" + app + xmp + b"\xff\xd9"


class WeedRxMath(unittest.TestCase):
    def test_gsd_and_area(self):
        gsd = ground_sample_distance_m(30, 8.8, 6.3, 4000)
        self.assertAlmostEqual(gsd, (6.3 / 8.8) * (30 / 4000))
        self.assertAlmostEqual(area_m2_from_pixels(100, gsd), 100 * gsd * gsd)

    def test_band_edges(self):
        self.assertEqual(band_for_area(0.019, DEFAULT_BANDS)["id"], "b1")
        self.assertEqual(band_for_area(0.02, DEFAULT_BANDS)["id"], "b2")
        self.assertEqual(band_for_area(0.05, DEFAULT_BANDS)["id"], "b3")
        self.assertIsNone(band_for_area(-1, DEFAULT_BANDS))

    def test_yaw_zero_points_east(self):
        east, north = pixel_offset_to_enu(10, 0, 0.1, 0)
        self.assertAlmostEqual(east, 1.0)
        self.assertAlmostEqual(north, 0.0)

    def test_exif_and_xmp(self):
        gps = gps_from_jpeg(_tiff_with_gps())
        self.assertAlmostEqual(gps["lat"], -(33 + 55 / 60), places=5)
        self.assertAlmostEqual(gps["lon"], 115 + 4 / 60, places=5)
        self.assertAlmostEqual(gps["altitudeM"], 28.5)
        self.assertAlmostEqual(gps["yawDeg"], 90)

    def test_mask_drops_specks(self):
        mask = [[0] * 6 for _ in range(6)]
        mask[0][0] = 1
        for y in range(1, 6):
            for x in range(1, 6):
                mask[y][x] = 1
        hits = detect_mask(mask)
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["areaPx"], 25)

    def test_each_photo_is_assessed_before_the_map_is_built(self):
        gps = {"lat": -33.9, "lon": 115.1, "altitudeM": 30, "yawDeg": 0}
        hit = {"ring": [(0, 0), (4, 0), (4, 4), (0, 4)], "areaPx": 16}
        one = hits_to_features("a.jpg", gps, 100, 80, 0.05, 0, [hit], DEFAULT_BANDS)
        two = hits_to_features("b.jpg", gps, 100, 80, 0.05, 0, [hit], DEFAULT_BANDS)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            photo_dir = root / "photos"
            photo_dir.mkdir()
            (photo_dir / "a.json").write_text(json.dumps({"photo": "a.jpg", "features": one}))
            (photo_dir / "b.json").write_text(json.dumps({"photo": "b.jpg", "features": two}))
            out = root / "weeds.geojson"
            photos, weeds = build_geojson(root, out)
            self.assertEqual(photos, 2)
            self.assertEqual(weeds, 2)
            saved = json.loads(out.read_text())
            self.assertEqual(
                [feature["properties"]["photo"] for feature in saved["features"]],
                ["a.jpg", "b.jpg"],
            )


if __name__ == "__main__":
    unittest.main()
