"""GPS and DJI yaw/relative altitude from a JPEG. Stdlib only."""

import struct


def _rationals(data, offset, count):
    out = []
    for i in range(count):
        n, d = struct.unpack_from("<II", data, offset + i * 8)
        out.append(n / d if d else 0.0)
    return out


def _dms_to_deg(parts, ref):
    deg = parts[0] + parts[1] / 60.0 + (parts[2] / 3600.0 if len(parts) > 2 else 0.0)
    if ref in ("S", "W"):
        deg = -deg
    return deg


def _ifd_map(data, offset, endian):
    count = struct.unpack_from(endian + "H", data, offset)[0]
    entries = {}
    pos = offset + 2
    for _ in range(count):
        tag, typ, n, val = struct.unpack_from(endian + "HHII", data, pos)
        entries[tag] = (typ, n, val)
        pos += 12
    return entries


def _ascii(data, typ, n, val, endian):
    if n <= 4:
        raw = struct.pack(endian + "I", val)[:n]
    else:
        raw = data[val : val + n]
    return raw.split(b"\x00", 1)[0].decode("ascii", "ignore")


def gps_from_tiff(data):
    if data[:2] == b"II":
        endian = "<"
    elif data[:2] == b"MM":
        endian = ">"
    else:
        return None
    ifd0 = struct.unpack_from(endian + "I", data, 4)[0]
    root = _ifd_map(data, ifd0, endian)
    gps_ptr = root.get(0x8825)
    if not gps_ptr:
        return None
    gps = _ifd_map(data, gps_ptr[2], endian)
    lat_ref = _ascii(data, *gps[1], endian) if 1 in gps else "N"
    lon_ref = _ascii(data, *gps[3], endian) if 3 in gps else "E"
    lat = gps.get(2)
    lon = gps.get(4)
    if not lat or not lon:
        return None
    lat_deg = _dms_to_deg(_rationals(data, lat[2], 3), lat_ref)
    lon_deg = _dms_to_deg(_rationals(data, lon[2], 3), lon_ref)
    alt = None
    if 6 in gps:
        parts = _rationals(data, gps[6][2], 1)
        alt = parts[0]
        if 5 in gps and _ascii(data, *gps[5], endian) == "1":
            alt = -alt
    return {"lat": lat_deg, "lon": lon_deg, "altitudeM": alt, "yawDeg": None}


def xmp_drone_fields(blob):
    text = blob.decode("latin1", "ignore")
    out = {}
    for key, field in (
        ("RelativeAltitude", "altitudeM"),
        ("FlightYawDegree", "yawDeg"),
    ):
        token = key + '="'
        at = text.find(token)
        if at < 0:
            continue
        start = at + len(token)
        end = text.find('"', start)
        if end < 0:
            continue
        try:
            out[field] = float(text[start:end])
        except ValueError:
            continue
    return out


def gps_from_jpeg(blob):
    found = None
    i = 2
    if blob[:2] != b"\xff\xd8":
        found = gps_from_tiff(blob)
    else:
        while i + 4 < len(blob):
            if blob[i] != 0xFF:
                break
            marker = blob[i + 1]
            if marker == 0xDA:
                break
            size = struct.unpack_from(">H", blob, i + 2)[0]
            payload = blob[i + 4 : i + 2 + size]
            if marker == 0xE1 and payload[:6] == b"Exif\x00\x00":
                found = gps_from_tiff(payload[6:])
            i += 2 + size
    extra = xmp_drone_fields(blob)
    if found is None and not extra:
        return None
    found = found or {"lat": None, "lon": None, "altitudeM": None, "yawDeg": None}
    if "altitudeM" in extra:
        found["altitudeM"] = extra["altitudeM"]
    if "yawDeg" in extra:
        found["yawDeg"] = extra["yawDeg"]
    return found
