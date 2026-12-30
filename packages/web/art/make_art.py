"""Draws the gold relief artwork in public/art. All shapes are original.

Every ornament is a height map (roses, leaves, mouldings, satin) that is then
lit from the top left and coloured with one gold ramp, so all pieces match.

    uv run --with numpy --with scipy --with pillow packages/web/art/make_art.py
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter

OUT = Path(__file__).parent.parent / "public" / "art"
S = 2  # drawn at twice the output size, then reduced
TAU = 2 * np.pi

GOLD = [(0, (16, 13, 4)), (0.2, (52, 44, 15)), (0.42, (116, 99, 38)),
        (0.62, (176, 154, 74)), (0.8, (222, 203, 126)), (1, (255, 247, 208))]
DARK = [(0, (12, 10, 3)), (0.35, (34, 29, 10)), (0.6, (62, 54, 20)),
        (0.85, (128, 112, 50)), (1, (214, 196, 124))]


def clip01(a):
    return np.clip(a, 0, 1)


class Relief:
    def __init__(self, w, h):
        self.w, self.h = w * S, h * S
        self.z = np.zeros((self.h, self.w), np.float32)
        self.a = np.zeros((self.h, self.w), np.float32)
        self.sunk = np.zeros((self.h, self.w), np.float32)  # darker recesses

    def place(self, shape, x, y, size, angle=0.0, z=0.0, squash=1.0):
        """Put a shape (heights in units of its size) on top of what is there."""
        x, y, r = x * S, y * S, size * S
        x0, x1 = max(0, int(x - r * 1.3)), min(self.w, int(x + r * 1.3) + 1)
        y0, y1 = max(0, int(y - r * 1.3)), min(self.h, int(y + r * 1.3) + 1)
        if x0 >= x1 or y0 >= y1:
            return
        gy, gx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        gx, gy = (gx - x) / r, (gy - y) / r
        c, s = np.cos(angle), np.sin(angle)
        h, m = shape(gx * c + gy * s, (-gx * s + gy * c) / squash)
        m = clip01(m * r * 0.5 + 0.5) if m.dtype != bool else m.astype(np.float32)
        box = np.s_[y0:y1, x0:x1]
        on = m > 0.5
        self.z[box][on] = (z * S + h * r)[on]
        self.a[box] = np.maximum(self.a[box], m)
        self.sunk[box][on] = 0

    def add(self, height, mask):
        self.z = np.where(mask > 0.5, height, self.z)
        self.a = np.maximum(self.a, mask)

    def light(self, ramp=GOLD, bump=1.0, shine=0.35, power=22, ao=1.0):
        z = gaussian_filter(self.z, 0.8) * bump
        gy, gx = np.gradient(z)
        n = 1 / np.sqrt(gx * gx + gy * gy + 1)
        diffuse = (gx * 0.46 + gy * 0.62 + 0.64) * n
        half = clip01((gx * 0.26 + gy * 0.36 + 0.9) * n)
        shade = sum(clip01((gaussian_filter(z, k * S) - z) / (k * S * 1.6))
                    for k in (3, 9))
        v = 0.06 + 0.86 * clip01(diffuse) + shine * half**power - 0.55 * ao * shade
        v = v * (1 - 0.62 * gaussian_filter(self.sunk, 1))
        return paint(clip01(v), ramp), self.a

    def save(self, name, **kw):
        rgb, a = self.light(**kw)
        write(name, rgb, a)


def paint(v, ramp):
    at = [p for p, _ in ramp]
    return np.stack([np.interp(v, at, [c[i] for _, c in ramp]) for i in range(3)], -1)


def write(name, rgb, a, shadow=0):
    if shadow:
        soft = gaussian_filter(np.roll(a, (shadow * S, 0), (0, 1)), shadow * S) * 0.6
        total = a + soft * (1 - a)
        rgb = rgb * (a / np.maximum(total, 1e-4))[..., None]
        a = total
    img = np.dstack([rgb, clip01(a) * 255]).astype(np.uint8)
    im = Image.fromarray(img, "RGBA")
    im = im.resize((im.width // S, im.height // S), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=84, method=6)


# ---------- flowers and leaves (unit size) ----------


def petals(rings, seed, ruffle=0.03, lip=0.05):
    rng = np.random.default_rng(seed)
    spec = []
    for n, d, a, b, z in rings:
        turn = rng.uniform(0, TAU)
        for i in range(n):
            spec.append((turn + TAU * i / n + rng.uniform(-0.15, 0.15),
                         d * rng.uniform(0.92, 1.08), a, b * rng.uniform(0.9, 1.1),
                         z + 0.02 * (i % 3), rng.uniform(0, TAU)))

    def shape(x, y):
        h = np.full(x.shape, -1.0, np.float32)
        best = np.full(x.shape, -1.0, np.float32)
        for t, d, a, b, z, ph in spec:
            c, s = np.cos(t), np.sin(t)
            u, v = (x * c + y * s - d) / a, (-x * s + y * c) / b
            ang = np.arctan2(v, u)
            rho = np.hypot(u, v) * (1 + ruffle * np.sin(5 * ang + ph)
                                    + ruffle * 0.7 * np.sin(9 * ang + 2 * ph))
            m = (1 - rho) * min(a, b)
            k = m > 0
            ph_h = (z + 0.17 * clip01((u + 1) / 2) ** 1.6
                    + lip * np.exp(-(((rho - 0.84) / 0.13) ** 2)) * clip01(u + 0.6)
                    - 0.05 * v * v)
            h[k] = ph_h[k]
            best = np.maximum(best, m)
        return h, best

    return shape


ROSE = [(6, 0.52, 0.46, 0.5, 0.0), (5, 0.4, 0.4, 0.43, 0.13), (5, 0.28, 0.32, 0.36, 0.25),
        (4, 0.18, 0.24, 0.28, 0.36), (3, 0.1, 0.17, 0.2, 0.45), (2, 0.045, 0.1, 0.13, 0.52)]
PEONY = [(9, 0.6, 0.38, 0.32, 0.0), (8, 0.46, 0.34, 0.28, 0.1), (8, 0.33, 0.28, 0.23, 0.2),
         (7, 0.22, 0.2, 0.17, 0.29), (6, 0.12, 0.13, 0.11, 0.36)]
BUD = [(3, 0.2, 0.42, 0.4, 0.0), (3, 0.12, 0.3, 0.3, 0.2), (2, 0.05, 0.18, 0.2, 0.34)]

roses = [petals(ROSE, s) for s in range(6)]
peonies = [petals(PEONY, s, 0.07, 0.04) for s in range(20, 23)]
buds = [petals(BUD, s) for s in range(40, 43)]


def blossom(x, y):
    t = np.arctan2(y, x)
    r = np.hypot(x, y)
    edge = 0.55 + 0.42 * np.abs(np.cos(2.5 * t)) ** 0.7
    h = 0.12 + 0.3 * (r / edge) ** 2 - 0.12 * np.abs(np.sin(2.5 * t))
    core = r < 0.2
    h = np.where(core, 0.42 - r * r * 4, h)
    return h.astype(np.float32), (edge - r).astype(np.float32)


def leaf(x, y):
    t = clip01((x + 1) / 2)
    w = 0.42 * np.sin(np.pi * t**0.8) ** 0.9
    mid = 0.05 * np.sin(np.pi * t)
    v = y - mid
    veins = 0.035 * np.sin((np.abs(v) * 1.4 - x) * 26)
    h = 0.16 - 0.3 * np.abs(v) + 0.12 * np.sin(np.pi * t) + veins * clip01(np.abs(v) * 8)
    h -= 0.07 * np.exp(-((v / 0.03) ** 2))
    m = np.where((x > -1) & (x < 1), w - np.abs(v), -1)
    return h.astype(np.float32), m.astype(np.float32)


def dome(x, y):
    r2 = x * x + y * y
    return np.sqrt(clip01(1 - r2)).astype(np.float32), (1 - np.sqrt(r2)).astype(np.float32)


def bouquet(art, flowers, seed=0, z=30):
    """flowers: (kind, x, y, size). Leaves fan out below, flowers go on top."""
    rng = np.random.default_rng(seed)
    cx = np.mean([f[1] for f in flowers])
    cy = np.mean([f[2] for f in flowers])
    for kind, x, y, r in flowers:
        if kind == "s":
            continue
        out = np.arctan2(y - cy, x - cx)
        for i in range(7):
            t = out + (i - 3) * 0.75 + rng.uniform(-0.2, 0.2)
            size = r * rng.uniform(0.5, 0.68)
            d = r * 0.92 + size * 0.35
            art.place(leaf, x + d * np.cos(t), y + d * np.sin(t), size, t,
                      z - 8 + rng.uniform(-3, 3))
    for i, (kind, x, y, r) in enumerate(sorted(flowers, key=lambda f: f[3] if f[0] != "s" else 0)):
        shape = {"r": roses, "p": peonies, "b": buds, "s": [blossom]}[kind]
        art.place(shape[i % len(shape)], x, y, r, rng.uniform(0, TAU), z + i * 1.5)


def spray(art, pts, seed=0, z=26, size=15):
    """A stem of leaves and small blossoms along a curve."""
    rng = np.random.default_rng(seed)
    p = curve(pts, 40)
    stroke = np.array(line_mask(art, [p], 3))
    art.add(stroke * 6 * S + z * S * 0.8, stroke)
    for i in range(2, 40, 4):
        t = np.arctan2(*(p[min(i + 1, 39)] - p[i - 1])[::-1])
        for side in (-1, 1):
            a = t + side * rng.uniform(0.6, 1.0)
            k = size * rng.uniform(0.8, 1.15) * (1.1 - i / 80)
            art.place(leaf, p[i][0] + k * np.cos(a), p[i][1] + k * np.sin(a), k, a, z)
        if i % 8 == 2:
            art.place(blossom, *(p[i] + rng.uniform(-5, 5, 2)), size * 0.72, rng.uniform(0, 6), z + 8)
    art.place(buds[0], *p[-1], size * 0.7, 0, z + 6)


# ---------- lines and mouldings ----------


def curve(points, n=60):
    """Smooth line through the points (Catmull-Rom)."""
    p = np.array([points[0], *points, points[-1]], float)
    out = []
    per = max(2, n // (len(points) - 1))
    for i in range(1, len(p) - 2):
        t = np.linspace(0, 1, per, endpoint=i == len(p) - 3)[:, None]
        a, b, c, d = p[i - 1 : i + 3]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2
                          + (3 * b - a - 3 * c + d) * t**3))
    pts = np.concatenate(out)
    return pts if len(pts) >= n else np.array(
        [np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(pts)), pts[:, k]) for k in (0, 1)]).T


def bezier(*seg, n=40):
    t = np.linspace(0, 1, n)[:, None]
    a, b, c, d = np.array(seg, float)
    return a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t**3


def line_mask(art, lines, width):
    im = Image.new("L", (art.w, art.h))
    d = ImageDraw.Draw(im)
    for ln in lines:
        d.line([tuple(q * S) for q in np.asarray(ln)], fill=255, width=max(1, int(width * S)), joint="curve")
    return gaussian_filter(np.asarray(im, np.float32) / 255, 0.7)


def resample(path, step):
    seg = np.hypot(*np.diff(path, axis=0).T)
    at = np.concatenate([[0], np.cumsum(seg)])
    k = np.linspace(0, at[-1], max(2, int(at[-1] / step)))
    return np.array([np.interp(k, at, path[:, i]) for i in (0, 1)]).T


def spiral(cx, cy, r, start, turn, turns=1.35, n=26):
    t = np.linspace(0, 1, n)
    a = start + turn * TAU * turns * t
    rr = r * (1 - 0.86 * t)
    return np.stack([cx + rr * np.cos(a), cy + rr * np.sin(a)], 1)


def scrolls(path, width):
    """A waving vine that follows a path, with a curl in every bend."""
    wave = width * 1.9
    p = resample(path, wave / 24)
    t = np.gradient(p, axis=0)
    t /= np.hypot(*t.T)[:, None]
    n = np.stack([-t[:, 1], t[:, 0]], 1)
    k = np.arange(len(p)) / 24 * TAU
    lines = [p + n * (np.sin(k) * width * 0.34)[:, None]]
    for i in range(6, len(p) - 6, 12):
        side = 1 if (i // 12) % 2 else -1  # the hollow side of this bend
        c = p[i] + n[i] * side * width * 0.1
        a = np.arctan2(*(-t[i])[::-1])
        lines.append(spiral(*c, width * 0.33, a, side, 1.45))
        lines.append(np.array([c - t[i] * width * 0.33, p[i - 6]]))
    return lines


def moulding(art, path, half, z=10, beads=True):
    """A carved frame: raised rims, beads, and scrolls in the sunk middle."""
    line = Image.new("L", (art.w, art.h), 255)
    ImageDraw.Draw(line).line([tuple(q * S) for q in path], fill=0, width=1)
    d = distance_transform_edt(np.asarray(line) > 0).astype(np.float32) / S
    m = clip01((half - d) * S + 0.5)
    rim = np.exp(-(((d - half + 4) / 3.2) ** 2)) * 9 + np.exp(-(((d - half + 13) / 1.8) ** 2)) * 4
    art.add((z + rim) * S, m)
    ink = line_mask(art, scrolls(path, (half - 14) * 2), 3)
    ink = gaussian_filter(ink, 1.2) * (d < half - 13)
    art.z += ink * 7 * S * (m > 0.5)
    art.sunk = np.maximum(art.sunk, clip01(1 - ink * 1.6) * (d < half - 13) * m)
    if beads:
        p = resample(path, 8)
        t = np.gradient(p, axis=0)
        n = np.stack([-t[:, 1], t[:, 0]], 1) / np.hypot(*t.T)[:, None]
        for side in (-1, 1):
            for q in p + n * side * (half - 8.5):
                art.place(dome, *q, 2.4, 0, z + 2)


def finial(art, x, y, r, z=40):
    """Khmer lotus-bud tip."""
    for a, k, dy in ((-0.62, 0.62, 0.25), (0.62, 0.62, 0.25), (-0.32, 0.8, 0.05), (0.32, 0.8, 0.05)):
        art.place(leaf, x + np.sin(a) * r * 0.55, y + r * dy, r * k, a - np.pi / 2, z)
    art.place(leaf, x, y - r * 0.2, r, -np.pi / 2, z + 6, 0.8)
    art.place(dome, x, y + r * 0.75, r * 0.3, 0, z + 10)


def mirror(points, cx):
    left = np.array(points, float)
    right = left[::-1].copy()
    right[:, 0] = 2 * cx - right[:, 0]
    return np.concatenate([left, right])


# ---------- the pieces ----------


def arch_path(cx, top, shoulder, half, foot):
    """Pointed Khmer arch, left foot to right foot."""
    k = half / 295
    v = shoulder - top
    left = np.concatenate([
        [[cx - half, foot], [cx - half, shoulder + 90 * k]],
        bezier((cx - half, shoulder + 90 * k), (cx - half, shoulder - 5 * k),
               (cx - 250 * k, shoulder - 45 * k), (cx - 192 * k, shoulder - 40 * k)),
        bezier((cx - 192 * k, shoulder - 40 * k), (cx - 175 * k, shoulder - 0.52 * v),
               (cx - 40 * k, shoulder - 0.6 * v), (cx, top)),
    ])
    return mirror(left, cx)


def arch():
    art = Relief(800, 1240)
    path = arch_path(400, 96, 330, 292, 1120)
    moulding(art, path, 34)
    finial(art, 400, 66, 40)
    for sx in (1, -1):
        X = lambda x: 400 + sx * (x - 400)
        for i, (x, y, dx, n) in enumerate(((205, 262, -8, 105), (170, 330, 0, 150), (262, 232, 4, 75))):
            spray(art, [(X(x), y), (X(x + dx + 6), y + n * 0.5), (X(x + dx), y + n)], i + 3, 22, 10)
        bouquet(art, [("p", X(128), 268, 62), ("r", X(84), 352, 44), ("b", X(196), 218, 30),
                      ("s", X(70), 288, 18), ("s", X(172), 312, 17), ("s", X(110), 414, 16),
                      ("s", X(150), 200, 16), ("b", X(62), 420, 22)], 5 + sx)
        spray(art, [(X(108), 930), (X(128), 820), (X(104), 700)], 9, 24, 19)
        spray(art, [(X(150), 960), (X(182), 880), (X(170), 800)], 12, 24, 16)
    bouquet(art, [("p", 92, 1002, 58), ("r", 168, 1062, 74), ("r", 148, 924, 44), ("p", 92, 1128, 62),
                  ("r", 268, 1122, 50), ("b", 216, 980, 26), ("s", 232, 1172, 19), ("s", 326, 1150, 20),
                  ("s", 60, 930, 18), ("b", 352, 1172, 22), ("s", 296, 1066, 16), ("s", 172, 1158, 18)], 21, 34)
    bouquet(art, [("r", 636, 1070, 76), ("p", 708, 994, 60), ("r", 712, 1116, 56), ("r", 542, 1132, 46),
                  ("b", 590, 986, 27), ("r", 700, 908, 38), ("s", 480, 1158, 20), ("s", 572, 1070, 17),
                  ("b", 448, 1176, 21), ("s", 744, 926, 17), ("s", 632, 1168, 19), ("s", 402, 1168, 17)], 22, 34)
    art.save("arch")
    # Opening of the arch in percent, for clipping portraits in the stylesheet.
    inner = resample(path, 60)
    print("arch clip:", ", ".join(f"{x / 8:.1f}% {y / 12.4:.1f}%" for x, y in inner))


def lattice(art, cell=54, z=4, ink=2.4):
    """Woven pattern of the doors, envelope and columns."""
    w, h = art.w // S, art.h // S
    lines, dots = [], []
    y = np.linspace(0, cell, 16)
    for j in range(-1, h // cell + 2):
        for i in range(-1, w // cell + 2):
            ox, oy = i * cell + (cell / 2 if j % 2 else 0), j * cell * 0.5 * 2
            bend = cell * 0.25 * (1 - np.cos(TAU * y / cell))
            for s in (-1, 1):
                lines.append(np.stack([ox + s * bend, oy + y], 1))
                c = cell * 0.12
                lines.append(spiral(ox + s * cell * 0.21, oy + cell * 0.66, c, np.pi / 2, s, 1.1, 14))
                lines.append(spiral(ox + s * cell * 0.21, oy + cell * 0.34, c, -np.pi / 2, -s, 1.1, 14))
            dots.append((ox, oy))
            dots.append((ox, oy + cell / 2))
    m = gaussian_filter(line_mask(art, lines, ink), 1.0)
    art.z += (z + m * 5) * S
    for x, y0 in dots:
        for a in range(4):
            t = a * np.pi / 2 - np.pi / 2
            art.place(leaf, x + 4.5 * np.cos(t), y0 + 4.5 * np.sin(t), 5, t, z + 3)


def door():
    w, h = 400, 1640
    art = Relief(w, h)
    lattice(art)
    # Outline of the left leaf: scalloped shoulder rising to the middle.
    left = np.concatenate([
        [[22, h - 22], [22, 290]],
        bezier((22, 290), (24, 210), (70, 178), (150, 176)),
        bezier((150, 176), (168, 90), (260, 34), (378, 22)),
        [[378, h - 22], [22, h - 22]],
    ])
    im = Image.new("L", (art.w, art.h))
    ImageDraw.Draw(im).polygon([tuple(q * S) for q in left], fill=255)
    inside = np.asarray(im) > 0
    d = distance_transform_edt(inside) / S + 0.0
    m = clip01(gaussian_filter(inside.astype(np.float32), 0.7))
    rim = np.exp(-(((d - 5) / 3) ** 2)) * 9 + np.exp(-(((d - 21) / 2) ** 2)) * 7
    flat = (d < 24) & inside
    art.z = np.where(flat, (6 + rim) * S, art.z)
    for off in (13,):
        ring = Image.fromarray(((d > off) * 255).astype(np.uint8))
        edge = np.asarray(ring, np.float32) / 255
        ys, xs = np.where((edge > 0) & (d < off + 1 / S) & inside)
        order = np.arange(0, len(xs), 1)
        last = []
        for k in order[:: max(1, len(order) // 4000)]:
            q = (xs[k] / S, ys[k] / S)
            if all((q[0] - a) ** 2 + (q[1] - b) ** 2 > 81 for a, b in last[-60:]):
                last.append(q)
                art.place(dome, *q, 2.8, 0, 7)
    art.a = m.astype(np.float32)
    gold, a = art.light(bump=0.9, shine=0.2)
    dark, _ = art.light(ramp=DARK, bump=1.25, shine=0.5)
    t = clip01((26 - d) / 2)[..., None]
    write("door", gold * t + dark * (1 - t), a)


def corner():
    art = Relief(340, 460)
    spray(art, [(60, 300), (50, 170), (66, 40)], 2, 22, 20)
    spray(art, [(110, 330), (124, 230), (112, 150)], 4, 22, 17)
    spray(art, [(190, 420), (260, 424), (322, 436)], 6, 22, 14)
    bouquet(art, [("r", 84, 286, 46), ("p", 74, 386, 58), ("r", 172, 400, 50), ("b", 134, 318, 25),
                  ("s", 40, 226, 17), ("s", 238, 432, 18), ("b", 256, 396, 18), ("s", 126, 440, 17),
                  ("b", 76, 200, 22), ("s", 134, 260, 14)], 31)
    art.save("corner")


def rounded(art, x0, y0, x1, y1, r):
    gy, gx = np.mgrid[0 : art.h, 0 : art.w].astype(np.float32) / S
    qx = np.abs(gx - (x0 + x1) / 2) - (x1 - x0) / 2 + r
    qy = np.abs(gy - (y0 + y1) / 2) - (y1 - y0) / 2 + r
    return r - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)


def plaque():
    art = Relief(640, 300)
    for s in (0, 1):
        X = lambda x: 640 - x if s else x
        lines = [spiral(X(38), 118, 24, 0 if s else np.pi, 1 if s else -1, 1.5),
                 spiral(X(38), 192, 24, 0 if s else np.pi, -1 if s else 1, 1.5),
                 curve([(X(60), 90), (X(22), 155), (X(60), 220)])]
        m = line_mask(art, lines, 9)
        art.add(gaussian_filter(m, 4) * 26 * S, m)
        art.place(leaf, X(24), 155, 20, 0 if s else np.pi, 16)
    d = rounded(art, 48, 40, 592, 272, 52)
    rim = np.exp(-(((d - 7) / 5) ** 2)) * 13 + np.exp(-(((d - 24) / 2.5) ** 2)) * 7
    art.add((8 + rim) * S, clip01(d * S + 0.5))
    for q in resample(np.array([(100, 55.5), (540, 55.5)]), 9):
        art.place(dome, *q, 2.8, 0, 9)
        art.place(dome, q[0], 256.5, 2.8, 0, 9)
    bouquet(art, [("r", 320, 42, 27), ("r", 280, 48, 19), ("r", 360, 48, 19), ("s", 252, 48, 11),
                  ("s", 388, 48, 11), ("s", 302, 18, 9), ("s", 340, 18, 9)], 8, 26)
    rgb, a = art.light()
    panel = clip01((d - 29) * S)[..., None]
    write("plaque", rgb * (1 - panel) + np.array([30, 26, 10]) * panel, a)


def satin(art, outline, knot, folds, z, height, twist=0.0):
    """A piece of ribbon: folds fan out from the knot."""
    pts = np.array(outline, float)
    im = Image.new("L", (art.w, art.h))
    ImageDraw.Draw(im).polygon([tuple(q * S) for q in pts], fill=255)
    m = gaussian_filter(np.asarray(im, np.float32) / 255, 0.8)
    d = distance_transform_edt(m > 0.5) / S
    gy, gx = np.mgrid[0 : art.h, 0 : art.w].astype(np.float32) / S
    dx, dy = gx - knot[0], gy - knot[1]
    r = np.hypot(dx, dy)
    mid = pts.mean(0) - knot
    t = np.arctan2(dy, dx) - np.arctan2(mid[1], mid[0])
    t = (t + np.pi) % TAU - np.pi
    pleat = np.zeros_like(r)
    for f, amp, ph in folds:
        pleat += amp * np.sin(f * t + ph + twist * r / 100)
    soft = clip01((gaussian_filter(m, 20 * S) - 0.32) / 0.68)
    puff = np.sin(soft * np.pi / 2) * height + clip01(d / 5) * 2
    h = z + puff + pleat * clip01(r / 80) * np.exp(-r / 420) * clip01(d / 26)
    art.add((h * S).astype(np.float32), m)


def bow():
    art = Relief(640, 620)
    k = np.array([320, 250])
    flip = lambda pts: [(640 - x, y) for x, y in pts]
    tail = np.concatenate([bezier((300, 262), (250, 340), (190, 430), (92, 540)),
                           [[92, 540], [160, 522], [204, 596]],
                           bezier((204, 596), (270, 500), (322, 400), (336, 268))])
    back = np.concatenate([bezier((318, 240), (240, 270), (120, 300), (40, 372)),
                           bezier((40, 372), (90, 448), (220, 452), (322, 268))])
    loop = np.concatenate([bezier((322, 236), (260, 120), (180, 40), (104, 14)),
                           bezier((104, 14), (40, 40), (4, 180), (22, 268)),
                           bezier((22, 268), (110, 300), (240, 290), (322, 262))])
    inner = np.concatenate([bezier((318, 244), (270, 170), (215, 130), (160, 124)),
                            bezier((160, 124), (118, 160), (108, 210), (124, 246)),
                            bezier((124, 246), (200, 262), (270, 262), (318, 256))])
    f = [(11, 7, 0.4), (19, 3.2, 1.2), (5, 7, 0.2)]
    for pts, z, h in ((tail, 2, 13), (back, 14, 17), (loop, 32, 30), (inner, 58, 13)):
        satin(art, pts, k, f, z, h, 0.8)
        satin(art, flip(pts), k, [(a, b, -c) for a, b, c in f], z, h, -0.8)
    bouquet(art, [("r", 320, 250, 36), ("r", 280, 268, 28), ("r", 360, 262, 28), ("r", 330, 296, 27),
                  ("r", 304, 214, 23), ("s", 350, 218, 15), ("s", 262, 232, 14), ("s", 380, 232, 13),
                  ("s", 290, 306, 14), ("s", 368, 298, 13)], 3, 92)
    rgb, a = art.light(bump=1.0, shine=0.42, power=12, ao=0.9)
    write("bow", rgb, a, shadow=6)


def envelope():
    w, h = 760, 500
    grain = gaussian_filter(np.random.default_rng(1).normal(0, 1, (h * S, w * S)), 1.4)

    def paper(poly, name, z=0.0, seal=False):
        art = Relief(w, h if name != "envelope-flap" else 420)
        im = Image.new("L", (art.w, art.h))
        ImageDraw.Draw(im).polygon([(x * S, y * S) for x, y in poly], fill=255)
        m = gaussian_filter(np.asarray(im, np.float32) / 255, 0.8)
        d = distance_transform_edt(m > 0.5) / S
        if seal:
            lattice(art, 40, 3, 2)
        g = grain[: art.h, : art.w]
        art.z = np.where(d < 17 if seal else True, z * S + g * 0.8, art.z)
        art.z += (np.exp(-(((d - 3) / 1.8) ** 2)) * 4 + (np.exp(-(((d - 14) / 1.5) ** 2)) * 4 if seal else 0)) * S
        art.a = m
        gold, _ = art.light(shine=0.25)
        dark, a = art.light(ramp=DARK, shine=0.12)
        edge = clip01((6 - d) / 2 + (clip01(1.6 - np.abs(d - 14) / 1.6) if seal else 0))[..., None]
        rgb = gold * edge + dark * 0.95 * (1 - edge)
        if seal:
            top = Relief(w, 420)
            bouquet(top, [("r", 380, 262, 30), ("r", 340, 276, 23), ("r", 420, 276, 23), ("s", 312, 268, 13),
                          ("s", 448, 268, 13), ("b", 360, 232, 14), ("b", 402, 232, 14), ("s", 380, 214, 11)], 4)
            r = np.random.default_rng(9)
            for t in np.linspace(0, TAU, 26):
                top.place(dome, 380 + 45 * np.cos(t), 344 + 45 * np.sin(t), r.uniform(9, 13), 0, 20, 1)
            top.place(lambda x, y: (0.5 + 0.1 * clip01((np.hypot(x, y) - 0.72) * 9) - 0.0 * x, 1 - np.hypot(x, y)),
                      380, 344, 48, 0, 12)
            finial(top, 380, 340, 22, 38)
            rg, ta = top.light(shine=0.5)
            rgb = rgb * (1 - ta[..., None]) + rg * ta[..., None]
            a = np.maximum(a, ta)
        write(name, rgb, a, shadow=0 if name == "envelope-back" else 5)

    paper([(8, 8), (752, 8), (752, 490), (8, 490)], "envelope-back")
    paper([(8, 8), (300, 262), (460, 262), (752, 8), (752, 490), (8, 490)], "envelope-front", 3)
    paper([(8, 8), (752, 8), (400, 338), (380, 346), (360, 338)], "envelope-flap", 6, seal=True)


def column():
    w, h = 170, 1080
    art = Relief(w, h)
    lattice(art, 44, 0, 2.4)
    gy, gx = np.mgrid[0 : art.h, 0 : art.w].astype(np.float32) / S
    x = (gx - 85) / 41
    body = np.sqrt(clip01(1 - x * x)) * 30
    shaft = (np.abs(x) < 1) & (gy > 150) & (gy < 1010)
    art.z = np.where(shaft, art.z + body * S, 0)
    art.a = shaft.astype(np.float32)
    cap = np.zeros_like(shaft)
    for y0, y1, half in [(112, 126, 60), (126, 140, 54), (140, 156, 46), (1004, 1022, 48), (1022, 1044, 56), (1044, 1072, 64)] + [
            (y, y + 9, 44) for y in (330, 500, 670, 840)]:
        on = (np.abs(gx - 85) < half) & (gy >= y0) & (gy < y1)
        roll = np.sqrt(clip01(1 - ((gy - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 2)) * 8
        art.z = np.where(on, (np.sqrt(clip01(1 - ((gx - 85) / half) ** 2)) * 38 + roll) * S, art.z)
        art.a = np.maximum(art.a, on)
        cap |= on
    art.a = gaussian_filter(art.a, 0.7)
    z0 = art.z.copy()
    finial(art, 85, 66, 46, 44)
    tip = art.z != z0
    before = art.z.copy()
    spray(art, [(70, 330), (44, 260), (58, 190)], 5, 44, 15)
    spray(art, [(100, 440), (128, 510), (112, 590)], 7, 44, 14)
    bouquet(art, [("r", 62, 356, 34), ("p", 104, 404, 38), ("r", 62, 440, 28), ("b", 108, 338, 20),
                  ("s", 34, 398, 14), ("s", 128, 456, 14), ("b", 88, 484, 18), ("s", 40, 318, 13)], 14, 56)
    flowers = art.z != before
    gold, a = art.light(shine=0.45)
    dark, _ = art.light(ramp=DARK, shine=0.25)
    t = gaussian_filter((cap | tip | flowers).astype(np.float32), 0.8)[..., None]
    write("column", gold * t + dark * (1 - t), a)


def detail_frame():
    w, h = 800, 1300
    art = Relief(w, h)
    rect = np.array([(56, 56), (744, 56), (744, 1244), (56, 1244), (56, 56)], float)
    ink = gaussian_filter(line_mask(art, scrolls(rect, 62), 3.4), 1.1)
    inner = arch_path(400, 70, 330, 284, 1178)
    inner = np.concatenate([inner, inner[:1]])
    im = Image.new("L", (art.w, art.h))
    ImageDraw.Draw(im).polygon([tuple(q * S) for q in inner], fill=255)
    hole = np.asarray(im) > 0
    d = distance_transform_edt(~hole) / S
    e = rounded(art, 4, 4, w - 4, h - 4, 3)
    m = (~hole) & (e > 0)
    gy, gx = np.mgrid[0 : art.h, 0 : art.w].astype(np.float32) / S
    fill = gaussian_filter(line_mask(art, [spiral(x, y, 25, (i + j) * 1.6, 1 if (i + j) % 2 else -1, 1.6)
                                           for i, x in enumerate(range(150, 680, 50))
                                           for j, y in enumerate(range(130, 330, 50))], 3.2), 1.1)
    z = 6 + ink * 7 + fill * 7 * (d > 24)
    z = np.where(d < 22, 6 + np.exp(-(((d - 5) / 3) ** 2)) * 10 + np.exp(-(((d - 19) / 2) ** 2)) * 5, z)
    z = np.where(e < 26, 6 + np.exp(-(((e - 6) / 4) ** 2)) * 12 + np.exp(-(((e - 23) / 2) ** 2)) * 6, z)
    art.add((z * S).astype(np.float32), gaussian_filter(m.astype(np.float32), 0.7))
    curl = np.maximum(ink, fill * (d > 24))
    art.sunk = clip01(1 - curl * 1.6) * (d > 23) * (e > 27) * m
    for q in resample(inner, 8):
        n = q - np.array([400, 650])
        art.place(dome, *(q + n / np.hypot(*n) * 12), 2.4, 0, 8)
    finial(art, 400, 72, 50)
    for s in (0, 1):
        X = lambda x: 800 - x if s else x
        spray(art, [(X(120), 330), (X(108), 420), (X(118), 500)], 3 + s, 24, 16)
        bouquet(art, [("r", X(118), 118, 54), ("p" if not s else "r", X(188), 204, 66), ("r", X(98), 268, 44),
                      ("r", X(262), 112, 40), ("b", X(196), 90, 24), ("s", X(62), 190, 18), ("s", X(270), 184, 19),
                      ("s", X(148), 312, 18), ("b", X(318), 122, 20), ("s", X(74), 336, 15)], 40 + s)
    bouquet(art, [("r", 400, 1222, 50), ("r", 318, 1232, 38), ("p", 482, 1230, 42), ("b", 262, 1238, 22),
                  ("b", 540, 1238, 22), ("s", 360, 1190, 16), ("s", 446, 1188, 16), ("s", 232, 1252, 16),
                  ("s", 572, 1252, 16)], 45)
    art.save("frame")


def mount():
    art = Relief(150, 150)
    gy, gx = np.mgrid[0 : art.h, 0 : art.w].astype(np.float32) / S
    d = np.minimum(np.minimum(gx - 3, gy - 3), (146 - gx - gy) / 1.414)
    ink = line_mask(art, [spiral(36, 36, 17, 0, 1, 1.6), spiral(78, 30, 14, 2, -1, 1.5), spiral(30, 78, 14, 0, 1, 1.5),
                          spiral(110, 20, 8, 1, 1, 1.3), spiral(20, 110, 8, 1, 1, 1.3)], 3)
    z = 5 + np.exp(-(((d - 4) / 2.6) ** 2)) * 7 + gaussian_filter(ink, 1) * 7
    art.add((z * S).astype(np.float32), clip01(d * S + 0.5))
    art.save("mount")


def texture():
    """Seamless tooled-leather background."""
    n = 420
    art = Relief(n * 3, n * 3)
    rng = np.random.default_rng(3)
    base = []
    for i in range(6):
        for j in range(6):
            x, y = (i + 0.5 + rng.uniform(-0.15, 0.15)) * n / 6, (j + 0.5 + rng.uniform(-0.15, 0.15)) * n / 6
            t, s = rng.uniform(0, TAU), rng.choice([-1, 1])
            base.append(spiral(x, y, 31, t, s, 1.5))
            q = np.array([x, y]) + 31 * np.array([np.cos(t), np.sin(t)])
            base.append(bezier(q, q + 20 * np.array([np.sin(t) * s, -np.cos(t) * s]), q + 34, q + rng.uniform(18, 44, 2)))
    tiles = [ln + [a * n, b * n] for ln in base for a in (0, 1, 2) for b in (0, 1, 2)]
    m = gaussian_filter(line_mask(art, tiles, 2.2), 1.6)
    grain = np.tile(rng.normal(0, 1, (n * S, n * S)), (3, 3))
    z = m * 5 + gaussian_filter(grain, 1.5) * 1.1
    c = np.s_[n * S : 2 * n * S, n * S : 2 * n * S]
    gy, gx = np.gradient(z)
    v = ((gx * 0.6 + gy * 0.8))[c]
    rgb = np.array([41, 36, 14]) * (1 + np.clip(v, -1, 1)[..., None] * 0.5)
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize((n, n), Image.LANCZOS)
    im.save(OUT / "texture.webp", quality=70, method=6)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    pieces = [arch, door, corner, plaque, bow, envelope, column, detail_frame, mount, texture]
    for piece in pieces:
        if len(sys.argv) < 2 or piece.__name__ in sys.argv[1:]:
            piece()
