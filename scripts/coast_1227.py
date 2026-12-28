#!/usr/bin/env python3
"""Build video-engine/src/Ep1227Coast.ts, the true Pacific coast chart for Ep1227 (Nushagak to northern California).

WHY. The rough cut drew the chart as a schematic: a hand-typed lower coast, Canada a blank block. A map is
geographically correct, so this projects real public-domain data once into the episode's 1080 x 1920 frame:

  land, coast      Natural Earth 10m land (world-atlas land-10m.json, public domain)
  borders          Natural Earth 10m admin-0 land boundary lines + 50m admin-1 lines (public domain)
  rivers           Natural Earth 10m rivers and lake centerlines (public domain)
  relief, depth    AWS Terrain Tiles, terrarium encoding, zoom 5 (public dataset s3://elevation-tiles-prod)

Projection: Albers equal-area conic, standard parallels 48 and 60 N, origin 50 N 140 W, unit sphere R 6371 km,
KM_PER_PX km per frame px. The TS file carries the same constants and a coastProject(lon, lat), so every pin in
the episode is placed from a lon/lat, never by eye. Relief and depth are filled contour bands (vector, crisp at
any camera push), smoothed and Douglas-Peucker simplified.

    python3 scripts/coast_1227.py SRC_DIR      # SRC_DIR holds land10.json, bound10.geojson, lines50.geojson,
                                               # rivers10.geojson and tiles/5_<x>_<y>.png
"""
import io
import json
import math
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(REPO, "video-engine", "src", "Ep1227Coast.ts")

LAT1, LAT2, LAT0, LON0, R = 48.0, 60.0, 50.0, -140.0, 6371.0
KM_PER_PX = 2.62
OX, OY = 482.0, 930.0          # frame px of the projection origin (X = 0, Y = 0)
BOX = (-420, -560, 1500, 2480)  # x0, y0, x1, y1 drawn area in frame px (overscan for camera moves)
LAND_LEVELS = [180, 600, 1200, 2000, 3000]
DEPTH_LEVELS = [-180, -1800]
Z = 5

rad = math.radians
N = (math.sin(rad(LAT1)) + math.sin(rad(LAT2))) / 2
CC = math.cos(rad(LAT1)) ** 2 + 2 * N * math.sin(rad(LAT1))
RHO0 = math.sqrt(CC - 2 * N * math.sin(rad(LAT0))) / N

# sonar sites, lon/lat WGS84, approximate (pin scale is about 2.6 km a px). Kenai: the ADF&G sonar reach
# near Soldotna, well up from the mouth; Nushagak: the Portage Creek sonar reach; the rest at their rivers'
# lower counting reaches.
SITES = {
    "nushagak": (-157.65, 58.96),
    "kenai": (-151.10, 60.51),
    "nanaimo": (-123.89, 49.14),
    "chemainus": (-123.70, 48.87),
    "elwha": (-123.56, 48.12),
    "dungeness": (-123.13, 48.13),
    "klamath": (-123.98, 41.51),
    "mad": (-124.06, 40.93),
    "eel": (-124.12, 40.55),
}


def proj(lon, lat):
    rho = math.sqrt(CC - 2 * N * math.sin(rad(lat))) / N
    th = N * rad(lon - LON0)
    x, y = rho * math.sin(th) * R, (RHO0 - rho * math.cos(th)) * R
    return OX + x / KM_PER_PX, OY - y / KM_PER_PX


def unproj(px, py):
    x = (px - OX) * KM_PER_PX / R
    y = (OY - py) * KM_PER_PX / R
    rho = np.sqrt(x * x + (RHO0 - y) ** 2)
    th = np.arctan2(x, RHO0 - y)
    lon = LON0 + np.degrees(th / N)
    lat = np.degrees(np.arcsin(np.clip((CC - (rho * N) ** 2) / (2 * N), -1, 1)))
    return lon, lat


def dp(pts, tol):
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy) or 1e-9
        best, bi = -1.0, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / L if L > 1e-9 else math.hypot(px - ax, py - ay)
            if d > best:
                best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


def ring_simplify(pts, tol):
    if len(pts) < 4:
        return pts
    far = max(range(len(pts)), key=lambda i: math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]))
    return dp(pts[:far + 1], tol)[:-1] + dp(pts[far:], tol)


def area(pts):
    return 0.5 * abs(sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts))))


def inbox(pts, m=0):
    x0, y0, x1, y1 = BOX
    return any(x0 - m <= x <= x1 + m and y0 - m <= y <= y1 + m for x, y in pts)


def d_ring(pts, close=True):
    s = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    return s + ("Z" if close else "")


def topo_arcs(t):
    sx, sy = t["transform"]["scale"]
    tx, ty = t["transform"]["translate"]
    out = []
    for arc in t["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in arc:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        out.append(pts)
    return out


def topo_rings(t, obj):
    arcs = topo_arcs(t)

    def ring(idx):
        pts = []
        for a in idx:
            seg = arcs[a] if a >= 0 else arcs[~a][::-1]
            pts += seg if not pts else seg[1:]
        return pts

    rings = []
    for g in t["objects"][obj]["geometries"]:
        polys = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
        for poly in polys:
            for r in poly:
                rings.append(ring(r))
    return rings


def lonlat_ok(pts):
    return any(-185 < lo < -100 and 20 < la < 76 for lo, la in pts)


def proj_line(pts):
    return [proj(lo if lo < 0 else lo - 360, la) for lo, la in pts]


def land_path(src):
    t = json.load(open(os.path.join(src, "land10.json")))
    out = []
    for r in topo_rings(t, "land"):
        if not lonlat_ok(r):
            continue
        p = proj_line(r)
        if not inbox(p, 40):
            continue
        p = ring_simplify(p, 0.85)
        if len(p) < 3 or area(p) < 9:
            continue
        out.append(d_ring(p))
    return " ".join(out)


def lines_path(geo, keep, tol=0.7):
    out = []
    for ft in geo["features"]:
        if not keep(ft["properties"]):
            continue
        g = ft["geometry"]
        if g is None:
            continue
        ls = [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]
        for l in ls:
            if not lonlat_ok(l):
                continue
            p = proj_line(l)
            if not inbox(p, 40):
                continue
            p = dp(p, tol)
            if len(p) >= 2:
                out.append(d_ring(p, close=False))
    return " ".join(out)


def dem_grid(src, step=1.0):
    files = [f for f in os.listdir(os.path.join(src, "tiles")) if f.startswith(f"{Z}_")]
    xs = sorted({int(f.split("_")[1]) for f in files})
    ys = sorted({int(f.split("_")[2].split(".")[0]) for f in files})
    mos = np.zeros((len(ys) * 256, len(xs) * 256), np.float32)
    for f in files:
        x, y = int(f.split("_")[1]), int(f.split("_")[2].split(".")[0])
        a = np.asarray(Image.open(os.path.join(src, "tiles", f)).convert("RGB")).astype(np.float32)
        e = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        mos[(y - ys[0]) * 256:(y - ys[0] + 1) * 256, (x - xs[0]) * 256:(x - xs[0] + 1) * 256] = e
    x0, y0, x1, y1 = BOX
    gx = np.arange(x0, x1 + step, step)
    gy = np.arange(y0, y1 + step, step)
    PX, PY = np.meshgrid(gx, gy)
    lon, lat = unproj(PX, PY)
    n = 2 ** Z * 256
    mx = (lon + 180) / 360 * n - xs[0] * 256
    r = np.radians(np.clip(lat, -84, 84))
    my = (1 - np.log(np.tan(r) + 1 / np.cos(r)) / math.pi) / 2 * n - ys[0] * 256
    e = map_coordinates(mos, [my, mx], order=1, mode="nearest")
    return gx, gy, gaussian_filter(e, 1.4)


def band_paths(gx, gy, e, levels, above=True):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    out = []
    for lv in levels:
        fig = plt.figure()
        if above:
            cs = plt.contourf(gx, gy, e, levels=[lv, 1e5])
        else:
            cs = plt.contourf(gx, gy, e, levels=[-1e5, lv])
        parts = []
        for path in cs.get_paths():
            ring = []
            for (x, y), code in zip(path.vertices, path.codes):
                if code == 1:
                    if len(ring) >= 3:
                        parts.append(ring)
                    ring = [(x, y)]
                elif code == 79:
                    if len(ring) >= 3:
                        parts.append(ring)
                    ring = []
                else:
                    ring.append((x, y))
            if len(ring) >= 3:
                parts.append(ring)
        plt.close(fig)
        ds = []
        for ring in parts:
            s = ring_simplify([(float(x), float(y)) for x, y in ring], 0.9)
            if len(s) >= 3 and area(s) > 14:
                ds.append(d_ring(s))
        out.append(" ".join(ds))
    return out


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    land = land_path(src)
    b0 = json.load(open(os.path.join(src, "bound10.geojson")))
    intl = lines_path(b0, lambda p: {p.get("ADM0_LEFT"), p.get("ADM0_RIGHT")} >= {"Canada", "United States of America"})
    b1 = json.load(open(os.path.join(src, "lines50.geojson")))
    admin = lines_path(b1, lambda p: p.get("adm0_name") in ("Canada", "United States of America") or p.get("ADM0_NAME") in ("Canada", "United States of America"))
    rv = json.load(open(os.path.join(src, "rivers10.geojson")))
    rivers = lines_path(rv, lambda p: (p.get("scalerank") or 9) <= 7 and p.get("featurecla", "").startswith("River"), tol=0.9)
    gx, gy, e = dem_grid(src)
    bands = band_paths(gx, gy, e, LAND_LEVELS, above=True)
    depth = band_paths(gx, gy, e, DEPTH_LEVELS, above=False)
    sites = {k: [round(v, 1) for v in proj(*ll)] for k, ll in SITES.items()}
    data = {"land": land, "bands": bands, "depth": depth, "intl": intl, "admin": admin, "rivers": rivers}
    with open(OUT, "w") as fh:
        fh.write("// GENERATED by scripts/coast_1227.py from public-domain Natural Earth and AWS Terrain Tiles. Never edit.\n")
        fh.write(f"export const COAST_FIT = {json.dumps({'lat1': LAT1, 'lat2': LAT2, 'lat0': LAT0, 'lon0': LON0, 'R': R, 'kmPerPx': KM_PER_PX, 'ox': OX, 'oy': OY, 'box': BOX})};\n")
        fh.write(f"export const COAST_LAND_LEVELS = {json.dumps(LAND_LEVELS)};\n")
        fh.write(f"export const COAST_SITES: Record<string, [number, number]> = {json.dumps(sites)};\n")
        for k, v in data.items():
            fh.write(f"export const COAST_{k.upper()} = {json.dumps(v)};\n")
        fh.write(
            "const rad = (d: number) => (d * Math.PI) / 180;\n"
            "const NN = (Math.sin(rad(COAST_FIT.lat1)) + Math.sin(rad(COAST_FIT.lat2))) / 2;\n"
            "const CC = Math.cos(rad(COAST_FIT.lat1)) ** 2 + 2 * NN * Math.sin(rad(COAST_FIT.lat1));\n"
            "const RHO0 = Math.sqrt(CC - 2 * NN * Math.sin(rad(COAST_FIT.lat0))) / NN;\n"
            "/** a lon/lat (WGS84 degrees) in Ep1227 frame px, the same projection as every path in this file */\n"
            "export function coastProject(lon: number, lat: number): [number, number] {\n"
            "  const rho = Math.sqrt(CC - 2 * NN * Math.sin(rad(lat))) / NN;\n"
            "  const th = NN * rad(lon - COAST_FIT.lon0);\n"
            "  const x = rho * Math.sin(th) * COAST_FIT.R, y = (RHO0 - rho * Math.cos(th)) * COAST_FIT.R;\n"
            "  return [COAST_FIT.ox + x / COAST_FIT.kmPerPx, COAST_FIT.oy - y / COAST_FIT.kmPerPx];\n"
            "}\n")
    print(OUT, os.path.getsize(OUT), "bytes", sites)


if __name__ == "__main__":
    main()
