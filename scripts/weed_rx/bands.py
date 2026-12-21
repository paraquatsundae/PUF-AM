"""Size bands in ground square metres. max is exclusive; None is open."""


def band_for_area(area_m2, bands):
    if area_m2 is None or area_m2 < 0:
        return None
    ordered = sorted(bands, key=lambda band: band["minM2"])
    for band in ordered:
        if area_m2 < band["minM2"]:
            continue
        max_m2 = band.get("maxM2")
        if max_m2 is None or area_m2 < max_m2:
            return band
    return None


DEFAULT_BANDS = [
    {"id": "b1", "label": "Band 1", "minM2": 0, "maxM2": 0.02, "rate": 30},
    {"id": "b2", "label": "Band 2", "minM2": 0.02, "maxM2": 0.05, "rate": 60},
    {"id": "b3", "label": "Band 3", "minM2": 0.05, "maxM2": None, "rate": 90},
]
