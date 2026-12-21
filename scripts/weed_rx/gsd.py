"""Ground sample distance for a nadir drone photo."""

import math


def ground_sample_distance_m(altitude_m, focal_mm, sensor_width_mm, image_width_px):
    if altitude_m <= 0 or focal_mm <= 0 or sensor_width_mm <= 0 or image_width_px <= 0:
        return 0.0
    return (sensor_width_mm / focal_mm) * (altitude_m / image_width_px)


def area_m2_from_pixels(pixel_area, gsd_m):
    if pixel_area <= 0 or gsd_m <= 0:
        return 0.0
    return float(pixel_area) * gsd_m * gsd_m


METRES_PER_DEGREE_LAT = 111_320.0


def offset_metres_to_latlon(lat, lon, east_m, north_m):
    d_lat = north_m / METRES_PER_DEGREE_LAT
    cos_lat = math.cos(math.radians(lat))
    if abs(cos_lat) < 1e-6:
        cos_lat = 1e-6
    d_lon = east_m / (METRES_PER_DEGREE_LAT * cos_lat)
    return lon + d_lon, lat + d_lat


def pixel_offset_to_enu(dx_px, dy_px, gsd_m, yaw_deg):
    """Image x right, y down. Yaw clockwise from north. Returns east, north metres."""
    east = dx_px * gsd_m
    north = -dy_px * gsd_m
    yaw = math.radians(yaw_deg)
    return (
        east * math.cos(yaw) + north * math.sin(yaw),
        -east * math.sin(yaw) + north * math.cos(yaw),
    )


def project_ring(lat, lon, ring_xy, width_px, height_px, gsd_m, yaw_deg):
    """Pixel ring (x, y) around the photo centre -> closed [lon, lat] ring."""
    cx = width_px / 2.0
    cy = height_px / 2.0
    out = []
    for x, y in ring_xy:
        east, north = pixel_offset_to_enu(x - cx, y - cy, gsd_m, yaw_deg)
        out.append(list(offset_metres_to_latlon(lat, lon, east, north)))
    if out and out[0] != out[-1]:
        out.append(out[0])
    return out
