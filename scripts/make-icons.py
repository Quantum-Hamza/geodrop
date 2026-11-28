"""Draws Geodrop's app icon, adaptive icon layers and splash mark.

Run: python3 scripts/make-icons.py
A mint radar (rings + sweep + location dot) on near-black, drawn at 4x and downsampled.
"""
import math
from PIL import Image, ImageDraw, ImageFilter

BG = (11, 13, 16, 255)
MINT = (94, 234, 212, 255)
RING = (94, 234, 212, 70)
OUT = 'assets/images/'


def radar(size, scale_content=1.0, bg=BG, mono=False):
    S = size * 4
    img = Image.new('RGBA', (S, S), bg if bg else (0, 0, 0, 0))
    c = S / 2
    R = S * 0.36 * scale_content
    ring = (255, 255, 255, 255) if mono else RING
    mint = (255, 255, 255, 255) if mono else MINT

    # Sweep: a soft wedge from 12 o'clock going counter-clockwise.
    sweep = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sweep)
    steps = 40
    for i in range(steps):
        a0 = -90 - (i + 1) * (55 / steps)
        a1 = -90 - i * (55 / steps)
        alpha = int((150 if not mono else 255) * (1 - i / steps) ** 1.6)
        col = (mint[0], mint[1], mint[2], alpha)
        sd.pieslice([c - R, c - R, c + R, c + R], a0, a1, fill=col)
    img.alpha_composite(sweep)

    w = max(2, int(S * 0.012))
    # Draw translucent rings on their own layer so they blend instead of punching holes.
    rings = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rings)
    for f in (0.66, 0.33):
        r = R * f
        rd.ellipse([c - r, c - r, c + r, c + r], outline=ring, width=w)
    img.alpha_composite(rings)
    d = ImageDraw.Draw(img)
    d.ellipse([c - R, c - R, c + R, c + R], outline=mint, width=int(w * 1.6))
    # Leading edge of the sweep.
    d.line([c, c, c, c - R], fill=mint, width=int(w * 1.2))
    # A drop blip.
    bx, by = c + R * 0.42 * math.cos(math.radians(-35)), c + R * 0.42 * math.sin(math.radians(-35))
    br = R * 0.075
    d.ellipse([bx - br, by - br, bx + br, by + br], fill=mint)
    # Centre: you.
    cr = R * 0.12
    d.ellipse([c - cr * 1.7, c - cr * 1.7, c + cr * 1.7, c + cr * 1.7], fill=bg if bg else (0, 0, 0, 0))
    d.ellipse([c - cr, c - cr, c + cr, c + cr], fill=mint)
    return img.resize((size, size), Image.LANCZOS)


# Legacy / store icon: full square, content fills ~72%.
radar(1024, scale_content=1.05).save(OUT + 'icon.png')
# Adaptive icon: foreground must sit inside the inner 66% safe zone.
radar(1024, scale_content=0.92, bg=None).save(OUT + 'android-icon-foreground.png')
Image.new('RGBA', (1024, 1024), BG).save(OUT + 'android-icon-background.png')
radar(1024, scale_content=0.92, bg=None, mono=True).save(OUT + 'android-icon-monochrome.png')
# Splash mark (transparent; splash background colour set in app.json).
radar(512, scale_content=1.25, bg=None).save(OUT + 'splash-icon.png')
radar(48, scale_content=1.05).save(OUT + 'favicon.png')
# 512px store listing icon for the dApp Store.
radar(512, scale_content=1.05).save(OUT + 'store-icon-512.png')
print('icons written')
