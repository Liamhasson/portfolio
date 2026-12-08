# Challenge 02's redlines (8 Dec 2026): my orange pencil over the AI's version of each drift, drawn in the hand of the
# Character board's sketchbook: loose tapered strokes gone over two or three times, faint construction lines, hand
# hatching and graphite grain. Each drift is cut into layers so the page can draw them in turn (redline.tsx).
#
# The frames: the bounce is orbit-clip.mjs drift-glued at 3.7 s (he has landed, his spheres in the same ring), the answer
# is orbit-clip.mjs before-1 at 2.0 s (the answer outlined, no Next). Run those two specs, then
#   ffmpeg -ss 3.7 -i drift-glued.mp4 -frames:v 1 bounce.png; ffmpeg -ss 2.0 -i before-1.mp4 -frames:v 1 answer.png
# and save each as public/case-studies/orbit/challenges/redline/<id>.jpg. The facts note is the page's own card (5:4);
# the places of its words below were measured on the page.
#
# Usage: python3 scripts/capture/orbit-redline.py   (writes the layers as webp next to the frames)
import math, os, random, sys
from PIL import Image, ImageDraw, ImageChops

S = 4            # supersampling for strokes
TAU = math.tau
ORANGE = (255, 146, 92)
WK = 2.3   # the page shows a screen at about a third of its pixels, so every stroke is drawn heavier
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "public", "case-studies", "orbit", "challenges", "redline")

# from the Character sketchbook's pencil (the same strokes as its sketches)
def stroke(d, path, w0, a0, rnd):
    """One pencil stroke: tapered ends, pressure that swells and fades."""
    n = len(path)
    if n < 2: return
    ph, f = rnd.uniform(0, TAU), rnd.uniform(1.2, 3.2)
    for i in range(n - 1):
        t = i / (n - 1)
        taper = max(.12, min(1, t / .1, (1 - t) / .16))
        press = .72 + .28 * math.sin(ph + f * TAU * t)
        w = max(1, round(w0 * S * (.5 + .5 * taper) * press))
        d.line([path[i], path[i + 1]], fill=int(a0 * taper * press), width=w)

def loop_path(sh, rnd, dr=0.0, over=.4, wob=1.0, start=None, total=None, shift=1.2, circle=False):
    st = rnd.uniform(-math.pi, math.pi) if start is None else start
    tot = TAU + over if total is None else total
    sx, sy = rnd.uniform(-shift, shift), rnd.uniform(-shift, shift)
    p = [rnd.uniform(0, TAU) for _ in range(3)]
    amp = wob * (.012 * sh.R + .35)
    drift = rnd.uniform(-1, 1) * (.025 * sh.R + .8)
    steps = max(24, int(tot / TAU * max(60, sh.R * 1.6)))
    out = []
    for i in range(steps + 1):
        th = st + tot * i / steps
        base = sh.Rm if circle else sh.at(th)
        r = base * (1 + dr) + amp * (.6 * math.sin(2 * th + p[0]) + .3 * math.sin(3 * th + p[1]) + .15 * math.sin(5 * th + p[2])) + drift * i / steps
        out.append(((sh.cx + sx + r * math.cos(th)) * S, (sh.cy + sy + r * math.sin(th)) * S))
    return out

class Ell:
    """An ellipse, with the radius at any angle, so loop_path can go round it."""
    def __init__(self, cx, cy, rx, ry, rot=0.0):
        self.cx, self.cy, self.rx, self.ry, self.rot = cx, cy, rx, ry, rot
        self.R = math.sqrt(rx * ry); self.Rm = self.R
    def at(self, th):
        t = th - self.rot
        return self.rx * self.ry / math.hypot(self.ry * math.cos(t), self.rx * math.sin(t))

class Layer:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.L = Image.new("L", (w * S, h * S), 0); self.d = ImageDraw.Draw(self.L)
    def line(self, pts, w0, a0, rnd):
        stroke(self.d, [(x * S, y * S) for x, y in pts], w0 * WK, min(255, a0 * 1.08), rnd)
    def out(self, seed):
        a = self.L.resize((self.w, self.h), Image.LANCZOS)
        g = Image.effect_noise((self.w, self.h), 60).point(lambda v: max(0, min(255, int(120 + v * .6))))
        a = ImageChops.multiply(a, g)
        o = Image.new("RGBA", (self.w, self.h), ORANGE + (0,)); o.putalpha(a); return o

def bow(p0, p1, b, n=24):
    """A hand line from p0 to p1 that bows by b px."""
    (x0, y0), (x1, y1) = p0, p1
    nx, ny = -(y1 - y0), x1 - x0; l = math.hypot(nx, ny) or 1; nx, ny = nx / l, ny / l
    return [(x0 + (x1 - x0) * t + nx * b * math.sin(math.pi * t), y0 + (y1 - y0) * t + ny * b * math.sin(math.pi * t)) for t in [i / n for i in range(n + 1)]]

def hand_loop(lay, cx, cy, rx, ry, rnd, turns=2.2, w0=5.2, rot=-7):
    """The redline: a loop that goes round about twice, drifting as the hand goes round again, never closing."""
    r = math.radians(rot + rnd.uniform(-2, 2)); st = rnd.uniform(-2.3, -1.7); tot = TAU * turns
    p = [rnd.uniform(0, TAU) for _ in range(3)]; pts = []
    for i in range(321):
        t = i / 320; th = st + tot * t
        k = 1 + .1 * t + .035 * math.sin(2 * th + p[0]) + .02 * math.sin(3 * th + p[1])
        ex, ey = rx * k * math.cos(th), ry * (k + .05 * math.sin(th + p[2])) * math.sin(th)
        ox, oy = 5 * t, -4 * t
        pts.append((cx + ox + ex * math.cos(r) - ey * math.sin(r), cy + oy + ex * math.sin(r) + ey * math.cos(r)))
    lay.line(pts, w0, 252, rnd)
    print("  its loop starts at", round(math.degrees(st) + 90 - 8), "deg (the page's `from`)", file=sys.stderr)

def outline(lay, e, rnd, weight=1.0):
    """A shape drawn the sketchbook's way: two passes and, if big, a third partial one."""
    for kw in ({"dr": rnd.uniform(-.01, .01), "over": rnd.uniform(.25, .6)}, {"dr": rnd.uniform(.03, .06), "over": rnd.uniform(.4, .9), "wob": 1.8}):
        pts = loop_path(e, rnd, **kw); lay.line([(x / S, y / S) for x, y in pts], (1.45 if "wob" not in kw else .85) * weight, 235 if "wob" not in kw else 160, rnd)

def hatch_ell(lay, e, rnd, spacing=(6, 9), alpha=170, ang=58):
    a = math.radians(ang + rnd.uniform(-4, 4)); ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
    R = max(e.rx, e.ry); s = -R
    while s < R:
        s += rnd.uniform(*spacing); ts = []
        for j in range(61):
            t = -R + 2 * R * j / 60; x, y = nx * s + ux * t, ny * s + uy * t
            if (x / (e.rx * .92)) ** 2 + (y / (e.ry * .92)) ** 2 < 1 and x * .6 + y * .8 > -R * .1: ts.append(t)
        if len(ts) < 2: continue
        t0, t1 = ts[0] + rnd.uniform(-2, 2), ts[-1] + rnd.uniform(-2, 2)
        lay.line(bow((e.cx + nx * s + ux * t0, e.cy + ny * s + uy * t0), (e.cx + nx * s + ux * t1, e.cy + ny * s + uy * t1), rnd.uniform(-1.5, 1.5), 8), .62, rnd.uniform(.75, 1) * alpha, rnd)

def arrow(lay, p0, p1, b, rnd, w0=2.6, head=26):
    pts = bow(p0, p1, b, 30); lay.line(pts, w0, 230, rnd)
    (xa, ya), (xb, yb) = pts[-4], pts[-1]; ang = math.atan2(yb - ya, xb - xa)
    for s in (1, -1):
        a = ang + math.pi + s * .45 + rnd.uniform(-.06, .06)
        lay.line(bow((xb, yb), (xb + head * math.cos(a), yb + head * math.sin(a)), rnd.uniform(-2, 2), 8), w0 * .9, 225, rnd)

def rounded(lay, x0, y0, x1, y1, r, rnd, w0, a0, jit=2.5):
    """A rounded box drawn as one loose stroke that overshoots where it started."""
    pts = []; cs = [(x1 - r, y0 + r, -math.pi / 2), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, math.pi / 2), (x0 + r, y0 + r, math.pi)]
    for cx, cy, a0_ in cs:
        for i in range(13):
            a = a0_ + math.pi / 2 * i / 12; pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    pts = pts + pts[:6]
    j = [rnd.uniform(0, TAU) for _ in range(2)]
    pts = [(x + jit * math.sin(i * .21 + j[0]), y + jit * math.sin(i * .17 + j[1])) for i, (x, y) in enumerate(pts)]
    lay.line(pts, w0, a0, rnd)

W, H = 780, 1688

def bounce():
    """The 17 Nov dive (drift-glued at 3.7 s): he has landed under the board with his spheres in the same ring as
    before the dive. The redline: a loop round the glued ring, then where they should be, trailing behind him on the
    way down (as drift-bounce shows them), and the squash where they land."""
    rnd = random.Random(7)
    loop = Layer(W, H); hand_loop(loop, 386, 1186, 206, 98, rnd, w0=3.6)
    trail = Layer(W, H)
    trail.line(bow((392, 1000), (390, 1092), 3, 12), .7, 110, rnd)               # the line he dives along, faint
    ghosts = [Ell(214, 1040, 20, 34), Ell(286, 1012, 13, 23), Ell(560, 1040, 20, 34), Ell(500, 1010, 13, 23), Ell(440, 1050, 10, 17)]
    for g in ghosts:
        outline(trail, g, rnd, 1.3); hatch_ell(trail, g, rnd, (4, 5.5), 215)
        for dx in (-g.rx * .45, g.rx * .35):                                       # speed streaks above each
            top = g.cy - g.ry - rnd.uniform(10, 14)
            trail.line(bow((g.cx + dx, top), (g.cx + dx * 1.1, top - rnd.uniform(26, 40)), rnd.uniform(-2, 2), 10), .75, 200, rnd)
    land = Layer(W, H)
    for k, (w_, y_) in enumerate(((150, 1312), (96, 1338))):                      # the squash as they land
        land.line([(386 - w_ / 2 + w_ * t, y_ + 9 * math.sin(math.pi * t) * (1 if k else .8)) for t in [i / 24 for i in range(25)]], 1.4 - k * .3, 235, rnd)
    arrow(land, (178, 1168), (204, 1092), -8, rnd, 1.3, 22)
    arrow(land, (596, 1168), (570, 1092), 8, rnd, 1.3, 22)
    return {"loop": loop.out(1), "trail": trail.out(2), "land": land.out(3)}

def answer():
    """Before the usability round (before-1 at 2.0 s): the right answer outlined for a moment, no Next, then the
    class moves on. The redline: a loop round the answer, and the Next button sketched in beside it where it went."""
    rnd = random.Random(11)
    loop = Layer(W, H); hand_loop(loop, 390, 1622, 176, 54, rnd, turns=2.1, w0=3.4, rot=-3)
    nxt = Layer(W, H)
    nxt.line(bow((60, 1584), (770, 1582), -1, 30), .55, 100, rnd)                  # the row's guides, faint
    nxt.line(bow((70, 1662), (770, 1664), 1, 30), .55, 95, rnd)
    rounded(nxt, 576, 1584, 750, 1661, 38, rnd, 1.5, 240); rounded(nxt, 572, 1581, 754, 1665, 40, rnd, .9, 160, 3.5)
    hatch_ell(nxt, Ell(663, 1623, 80, 32), rnd, (9, 12), 150, 62)
    arrow(nxt, (540, 1500), (628, 1566), 10, rnd, 1.3, 24)
    return {"loop": loop.out(4), "next": nxt.out(5)}

FW, FH = 800, 640

def facts():
    """The earlier claim as a note (5:4; its words at the places the page puts them, in % of the note: line one 8 to 81.6
    across, 24.6 to 35.3 down; line two 8 to 51.3, 35.3 to 46; "doesn't" 41.4 to 63.6). The redline: both lines struck
    through, each stroke gone over twice, and "doesn't" looped."""
    rnd = random.Random(13)
    X, Y = lambda v: v / 100 * FW, lambda v: v / 100 * FH
    strike = Layer(FW, FH)
    for (x0, x1, y) in ((5.5, 84.5, 30.6), (5.5, 54.5, 41.4)):
        for g in range(2):
            j = lambda: rnd.uniform(-.5, .5)
            strike.line(bow((X(x0 + j()), Y(y + .9 + j())), (X(x1 + j()), Y(y - .8 + j())), rnd.uniform(-3, 3), 30), 1.5 if g == 0 else .9, 250 if g == 0 else 175, rnd)
    loop = Layer(FW, FH); hand_loop(loop, X(52.6), Y(30.2), X(14.2), Y(9.2), rnd, turns=2.1, w0=2.6, rot=-4)
    return {"strike": strike.out(6), "loop": loop.out(7)}

if __name__ == "__main__":
    for name, fn in (("bounce", bounce), ("answer", answer), ("facts", facts)):
        for k, im in fn().items():
            im.save(os.path.join(OUT, f"{name}-{k}.webp"), quality=82, method=6); print(name, k)
