"""Orbit's index card, composed (Liam, 2026-12-11: option B): the three classes (scripts/capture/orbit-card.mjs) with
Orbit himself (scripts/capture/orbit-card-orbit.mjs) floating between the first two phones as his own layer, in front of
the screens, his soft shadow falling on them. No glow. The card loops as long as the longest class; from his longer take
this picks the stretch whose next frame is closest to its first, so he carries on across the seam.
  python3 scripts/capture/orbit-card-compose.py   -> test-results/work/frames-orbit-card/c_0001.png ...
Then:
  ffmpeg -y -framerate 30 -i test-results/work/frames-orbit-card/c_%04d.png -vf "scale=1280:800:flags=lanczos,format=yuv420p" \
    -c:v libx264 -preset slow -crf 24 -movflags +faststart -an public/work/orbit.mp4
  ffmpeg -y -i test-results/work/frames-orbit-card/c_0001.png -vf "scale=1280:800:flags=lanczos" -q:v 3 public/work/orbit.jpg"""
import glob, os, shutil
from PIL import Image, ImageFilter

PHONES = sorted(glob.glob("test-results/work/frames-orbit/f_*.png"))
HIM = sorted(glob.glob("test-results/work/frames-orbit-him/o_*.png"))
OUT = "test-results/work/frames-orbit-card"
# where he floats, in the card's frame (2560 x 1600): in the gap between the first two phones, at their boards' height
AT = (float(os.environ.get("AT_X", 0.336)), float(os.environ.get("AT_Y", 0.556)))
SCALE = float(os.environ.get("SCALE", 1.0))
SHADOW = {"offset": (24, 44), "blur": 32, "alpha": 0.6}

n = len(PHONES)
assert n and len(HIM) > n, f"need the phones ({n}) and a longer take of him ({len(HIM)})"

# the seam: the start s whose frame s + n (the one that would follow the card's last) looks most like frame s
def small(p):
    return Image.open(p).getchannel("A").resize((96, 60), Image.BILINEAR)
alphas = [small(p) for p in HIM]
def diff(a, b):
    return sum(abs(x - y) for x, y in zip(a.getdata(), b.getdata()))
best = min(range(len(HIM) - n), key=lambda s: diff(alphas[s], alphas[s + n]))
print("his stretch starts at frame", best + 1, "seam difference", diff(alphas[best], alphas[best + n]))

def shadow_of(o):
    a = o.getchannel("A").point(lambda v: int(v * SHADOW["alpha"]))
    s = Image.new("RGBA", o.size, (3, 4, 10, 0))
    s.putalpha(a)
    pad = SHADOW["blur"] * 3
    big = Image.new("RGBA", (o.width + 2 * pad, o.height + 2 * pad), (0, 0, 0, 0))
    big.alpha_composite(s, (pad, pad))
    return big.filter(ImageFilter.GaussianBlur(SHADOW["blur"])), pad

shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT)
for i, p in enumerate(PHONES):
    card = Image.open(p).convert("RGBA")
    o = Image.open(HIM[best + i]).convert("RGBA")
    if SCALE != 1:
        o = o.resize((round(o.width * SCALE), round(o.height * SCALE)), Image.LANCZOS)
    x = round(AT[0] * card.width - o.width / 2)
    y = round(AT[1] * card.height - o.height / 2)
    s, pad = shadow_of(o)
    card.alpha_composite(s, (x + SHADOW["offset"][0] - pad, y + SHADOW["offset"][1] - pad))
    card.alpha_composite(o, (x, y))
    card.convert("RGB").save(f"{OUT}/c_{i + 1:04d}.png")
print("wrote", n, "frames to", OUT)
