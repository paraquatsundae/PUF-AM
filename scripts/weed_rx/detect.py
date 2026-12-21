"""Green blobs. OpenCV when it is installed; a small flood-fill otherwise."""


def _flood_components(mask):
    """mask is a list of rows of 0/1. Returns pixel rings and areas."""
    height = len(mask)
    width = len(mask[0]) if height else 0
    seen = [[False] * width for _ in range(height)]
    found = []
    for y in range(height):
        for x in range(width):
            if not mask[y][x] or seen[y][x]:
                continue
            stack = [(x, y)]
            seen[y][x] = True
            minx = maxx = x
            miny = maxy = y
            area = 0
            while stack:
                cx, cy = stack.pop()
                area += 1
                minx = min(minx, cx)
                maxx = max(maxx, cx)
                miny = min(miny, cy)
                maxy = max(maxy, cy)
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if nx < 0 or ny < 0 or nx >= width or ny >= height:
                        continue
                    if seen[ny][nx] or not mask[ny][nx]:
                        continue
                    seen[ny][nx] = True
                    stack.append((nx, ny))
            if area < 20:
                continue
            ring = [(minx, miny), (maxx + 1, miny), (maxx + 1, maxy + 1), (minx, maxy + 1)]
            found.append({"ring": ring, "areaPx": area})
    return found


def detect_mask(mask):
    return _flood_components(mask)


def detect_bgr(image):
    """image is a numpy BGR array. Requires opencv and numpy."""
    import cv2
    import numpy as np

    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, np.array([35, 40, 40]), np.array([85, 255, 255]))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    found = []
    for contour in contours:
        area = float(cv2.contourArea(contour))
        if area < 20:
            continue
        ring = [(int(p[0][0]), int(p[0][1])) for p in contour]
        if len(ring) < 3:
            continue
        found.append({"ring": ring, "areaPx": area})
    return found
