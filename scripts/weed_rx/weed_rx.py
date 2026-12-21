#!/usr/bin/env python3
"""Assess each geotagged drone still on its own, then build one spot RX map.

Nothing is stitched. `assess` opens one JPEG at a time, reads its GPS, finds
weeds in that frame, and writes that photo's record. `build` reads those
records (not the pixels) and writes the GeoJSON the Weed RX page imports.
"""

import argparse
import json
import sys
from pathlib import Path

from bands import DEFAULT_BANDS, band_for_area
from detect import detect_bgr
from exif_gps import gps_from_jpeg
from gsd import area_m2_from_pixels, ground_sample_distance_m, project_ring


def hits_to_features(path_name, gps, width, height, gsd, yaw, hits, bands):
    features = []
    for hit in hits:
        area = area_m2_from_pixels(hit["areaPx"], gsd)
        band = band_for_area(area, bands)
        if band is None:
            continue
        ring = project_ring(gps["lat"], gps["lon"], hit["ring"], width, height, gsd, yaw)
        if len(ring) < 4:
            continue
        features.append(
            {
                "type": "Feature",
                "properties": {
                    "areaM2": round(area, 6),
                    "band": band["id"],
                    "photo": path_name,
                },
                "geometry": {"type": "Polygon", "coordinates": [ring]},
            }
        )
    return features


def assess_jpeg(blob, path, focal_mm, sensor_mm, altitude_override, bands):
    gps = gps_from_jpeg(blob)
    if not gps or gps.get("lat") is None or gps.get("lon") is None:
        raise ValueError(f"{path.name}: no GPS latitude/longitude")
    altitude = altitude_override if altitude_override is not None else gps.get("altitudeM")
    if not altitude or altitude <= 0:
        raise ValueError(f"{path.name}: no altitude (EXIF/XMP or --altitude-m)")
    try:
        import cv2
        import numpy as np
    except ImportError as err:
        raise SystemExit("Install opencv-python-headless and numpy to detect weeds in photos") from err
    image = cv2.imdecode(np.frombuffer(blob, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError(f"{path.name}: not an image")
    height, width = image.shape[:2]
    gsd = ground_sample_distance_m(altitude, focal_mm, sensor_mm, width)
    yaw = gps.get("yawDeg") or 0.0
    features = hits_to_features(
        path.name, gps, width, height, gsd, yaw, detect_bgr(image), bands
    )
    del image
    return {
        "photo": path.name,
        "lat": gps["lat"],
        "lon": gps["lon"],
        "altitudeM": altitude,
        "yawDeg": yaw,
        "gsdM": gsd,
        "width": width,
        "height": height,
        "weedCount": len(features),
        "features": features,
    }


def assess_folder(photos, out_dir, focal_mm, sensor_mm, altitude_override, bands, force=False):
    """One record per JPEG. Skips a photo that already has a record unless force."""
    folder = Path(photos)
    out = Path(out_dir)
    photo_dir = out / "photos"
    photo_dir.mkdir(parents=True, exist_ok=True)
    index_path = out / "index.jsonl"
    written = 0
    for path in sorted(folder.iterdir()):
        if path.suffix.lower() not in {".jpg", ".jpeg"}:
            continue
        dest = photo_dir / f"{path.stem}.json"
        if dest.exists() and not force:
            continue
        try:
            record = assess_jpeg(
                path.read_bytes(), path, focal_mm, sensor_mm, altitude_override, bands
            )
        except ValueError as err:
            line = {"photo": path.name, "error": str(err)}
            with index_path.open("a", encoding="utf-8") as index:
                index.write(json.dumps(line) + "\n")
            print(err, file=sys.stderr)
            continue
        dest.write_text(json.dumps(record))
        with index_path.open("a", encoding="utf-8") as index:
            index.write(
                json.dumps({"photo": path.name, "weeds": record["weedCount"], "file": dest.name})
                + "\n"
            )
        written += 1
        print(f"{path.name}: {record['weedCount']} weeds")
    return written


def collect_features(assess_dir):
    """Read per-photo records. Does not open the images."""
    photo_dir = Path(assess_dir) / "photos"
    features = []
    photos = 0
    for path in sorted(photo_dir.glob("*.json")):
        record = json.loads(path.read_text(encoding="utf-8"))
        photos += 1
        features.extend(record.get("features") or [])
    return photos, features


def build_geojson(assess_dir, out_path):
    photos, features = collect_features(assess_dir)
    Path(out_path).write_text(
        json.dumps({"type": "FeatureCollection", "features": features})
    )
    return photos, len(features)


def main(argv=None):
    if argv is None:
        argv = sys.argv[1:]
    if not argv:
        from gui import launch_gui
        launch_gui()
        return
    parser = argparse.ArgumentParser(description="Assess each drone photo, then build a weed map")
    sub = parser.add_subparsers(dest="command", required=True)

    assess = sub.add_parser("assess", help="Detect weeds in each JPEG and write one record per photo")
    assess.add_argument("--photos", required=True)
    assess.add_argument("--out", required=True, help="Folder for per-photo JSON records")
    assess.add_argument("--focal-mm", type=float, default=8.8)
    assess.add_argument("--sensor-mm", type=float, default=6.3)
    assess.add_argument("--altitude-m", type=float, default=None)
    assess.add_argument("--force", action="store_true", help="Re-assess photos that already have a record")

    build = sub.add_parser("build", help="Combine per-photo records into one GeoJSON for the RX map")
    build.add_argument("--assessed", required=True, help="Folder written by assess")
    build.add_argument("--out", required=True, help="GeoJSON path")

    args = parser.parse_args(argv)
    if args.command == "assess":
        count = assess_folder(
            args.photos, args.out, args.focal_mm, args.sensor_mm, args.altitude_m, DEFAULT_BANDS, args.force
        )
        print(f"Assessed {count} new photos into {args.out}")
        return
    photos, weeds = build_geojson(args.assessed, args.out)
    print(f"Built {weeds} weeds from {photos} photos into {args.out}")


if __name__ == "__main__":
    main()
