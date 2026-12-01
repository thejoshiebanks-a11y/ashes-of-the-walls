"""Procedural, TILEABLE surface textures for the props (aged oak planks in three depths, forged iron) and a grime/wear pass for the kit's trim sheets.
Everything is generated with periodic (FFT) noise so a texture repeats without a seam; seeded, so a rebuild is byte-identical."""
import numpy as np
from PIL import Image

def pnoise(h, w, fu, fv, rng):
    """periodic noise, unit std; fu / fv = how many cycles across the tile (high = fine detail) along u (x) and v (y)"""
    z = np.fft.fft2(rng.standard_normal((h, w)))
    ky = np.fft.fftfreq(h)[:, None] * h; kx = np.fft.fftfreq(w)[None, :] * w
    z *= np.exp(-(kx ** 2 / (2 * fu ** 2) + ky ** 2 / (2 * fv ** 2)))
    a = np.fft.ifft2(z).real; return (a - a.mean()) / (a.std() + 1e-9)

def smooth(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)

def wood(base, seed, size=512, planks=4, worn=1.0):
    """aged oak boards running along u: long grain streaks, growth-ring waves, knots, hairline cracks, dark seams with a lit lip, grime in the seams.
    base = mean sRGB colour (0-255)."""
    rng = np.random.default_rng(seed); H = W = size; base = np.array(base, float)
    yy, xx = np.mgrid[0:H, 0:W]; ph = H // planks
    pid = yy // ph; ry = (yy % ph) / ph                                     # plank index, 0..1 across the plank
    off = rng.uniform(-1, 1, planks); tone = 1 + .16 * off[pid]             # every board its own tone
    wob = pnoise(H, W, 2, 5, rng)                                           # slow wander of the grain
    ring = np.sin((ry * rng.uniform(5, 9, planks)[pid] + .5 * wob + rng.uniform(0, 6, planks)[pid]) * np.pi * 2)   # growth rings
    fine = pnoise(H, W, 5, 150, rng); mid = pnoise(H, W, 9, 46, rng); blot = pnoise(H, W, 4, 5, rng)
    g = .38 * fine + .26 * mid + .2 * ring * (.5 + .5 * np.abs(wob).clip(0, 1)) + .3 * blot
    # knots: a few swirling dark ovals (periodic gaussians that also bend the neighbouring grain)
    for _ in range(planks + 1):
        cx, cy = rng.integers(0, W), rng.integers(0, H); rx, ry_ = rng.uniform(10, 26), rng.uniform(5, 12)
        dx = (xx - cx + W / 2) % W - W / 2; dy = (yy - cy + H / 2) % H - H / 2; d = (dx / rx) ** 2 + (dy / ry_) ** 2
        g -= 1.5 * np.exp(-d * .8) * (.6 + .4 * np.sin(np.sqrt(d) * 7)); g -= .5 * np.exp(-d * .12)
    # cracks along the grain
    cr = np.zeros((H, W))
    for _ in range(planks * 3):
        cy = rng.integers(0, H); cx = rng.integers(0, W); L = rng.integers(40, 160); y = float(cy)
        for i in range(L):
            x = (cx + i) % W; y += rng.normal(0, .35); cr[int(y) % H, x] = max(cr[int(y) % H, x], rng.uniform(.5, 1))
    cr = np.clip(cr + np.roll(cr, 1, 0) * .5, 0, 1)
    # seams: dark groove, a lit lip below it, grime / wear in front of it
    sd = np.minimum(yy % ph, ph - (yy % ph)).astype(float)                  # px to the nearest seam
    seam = np.exp(-(sd / 1.6) ** 2); lip = np.exp(-((yy % ph - 4.0) / 2.2) ** 2); grime = np.exp(-sd / 12.0)
    # butt joints between boards end to end
    for p in range(planks):
        jx = rng.integers(0, W); m = (pid == p) & (np.abs((xx - jx + W / 2) % W - W / 2) < 1.6); seam = np.maximum(seam, m * .9)
    lum = np.clip(.5 + .23 * g, 0, 1)
    col = np.zeros((H, W, 3)); dark = base * np.array([.46, .42, .40]); light = base * np.array([1.38, 1.32, 1.22])
    for c in range(3): col[..., c] = dark[c] + (light[c] - dark[c]) * lum
    col *= tone[..., None]
    sat = .66 - .12 * smooth(blot, 0, 1.2)[..., None] * worn                  # sun-bleached / grey patches
    gray = col.mean(2, keepdims=True); col = gray + (col - gray) * sat
    col *= (1 - .30 * grime * worn)[..., None] * np.array([1, .97, .93])    # dirt gathers at the seams
    col *= (1 - .55 * cr)[..., None]; col *= (1 - .85 * seam)[..., None]; col *= (1 + .22 * lip)[..., None]
    col += 7 * fine[..., None]                                              # micro grit
    return Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).convert('RGBA')

def iron(seed, size=512):
    """hand-forged black iron: hammered dimples, long file scratches, brown rust bloom, a few bright worn edges"""
    rng = np.random.default_rng(seed); H = W = size
    dim = pnoise(H, W, 40, 40, rng); big = pnoise(H, W, 5, 5, rng); sc = pnoise(H, W, 3, 120, rng) * .6 + pnoise(H, W, 90, 2, rng) * .4
    lum = .17 + .04 * dim + .03 * big + .035 * sc; rust = smooth(pnoise(H, W, 9, 9, rng) + .6 * big, 1.15, 2.1)
    col = np.stack([lum * 1.0 * 255 * .92, lum * 255 * .95, lum * 255 * 1.04], -1)
    rc = np.array([88, 44, 22]) / 255 * (.7 + .5 * pnoise(H, W, 60, 60, rng).clip(-1, 1) * .5)[..., None] * 255
    col = col * (1 - rust[..., None] * .75) + rc * (rust[..., None] * .75) * (.55 + lum[..., None])
    return Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).convert('RGBA')

def forge_trim(im, seed, rust=True):
    """kit metal trim sheet (flat grey with pale wear patches) -> dark forged iron: keeps the sheet's layout, adds dimples, scratches, rust, and darkens the body while the worn edges stay bright"""
    rng = np.random.default_rng(seed); a = np.asarray(im.convert('RGBA'), float); H, W = a.shape[:2]
    rgb = a[..., :3] / 255.; l = rgb.mean(2); sat = rgb.max(2) - rgb.min(2)
    wear = smooth(l, .58, .62)                                              # the pale patches are worn metal
    dim = pnoise(H, W, W // 12, H // 12, rng); fine = pnoise(H, W, W // 3, H // 3, rng); big = pnoise(H, W, 14, 14, rng)
    sc = pnoise(H, W, 6, W // 2, rng) * .5 + pnoise(H, W, W // 2, 6, rng) * .5
    body = .15 + .04 * dim + .025 * fine + .035 * big + .03 * sc
    lum = body * (1 - wear) + (.22 + .06 * dim + .05 * sc + .035 * big + .07 * smooth(sc, 1.4, 2.6)) * wear
    out = np.stack([lum * .82, lum * .93, lum * 1.12], -1)
    brown = (rgb[..., 0] - rgb[..., 2]) > .08                               # the sheet's own brown = bronze / rust
    rm = np.clip(smooth(big + .5 * dim, 1.5, 2.6) * .0 + brown * .0, 0, 1)
    out = out * (1 - rm[..., None]) + (np.stack([.42, .22, .10], -1) * (.45 + 1.5 * lum[..., None])) * rm[..., None]
    a[..., :3] = np.clip(out, 0, 1) * 255; return Image.fromarray(a.astype(np.uint8))

def age_trim(im, seed):
    """wood trim sheets: keep colours, add grain streaks + grime so they match the planks"""
    rng = np.random.default_rng(seed); a = np.asarray(im.convert('RGBA'), float); H, W = a.shape[:2]
    gr = pnoise(H, W, 6, W // 3, rng) * .6 + pnoise(H, W, W // 4, 8, rng) * .4; fine = pnoise(H, W, W // 3, H // 3, rng)
    m = 1 + .14 * gr + .05 * fine; g = a[..., :3].mean(2, keepdims=True); c = g + (a[..., :3] - g) * .78
    a[..., :3] = np.clip(c * m[..., None] * .92, 0, 255); return Image.fromarray(a.astype(np.uint8))

def stone(seed, size=512):
    """grindstone / dressed sandstone: grey-warm grit, pits and faint strata"""
    rng = np.random.default_rng(seed); H = W = size
    g = .5 * pnoise(H, W, 90, 90, rng) + .35 * pnoise(H, W, 22, 22, rng) + .3 * pnoise(H, W, 4, 30, rng) + .25 * pnoise(H, W, 5, 5, rng)
    pit = smooth(pnoise(H, W, 70, 70, rng), 1.4, 2.4)
    l = (.50 + .085 * g) * (1 - .45 * pit) * 255
    return Image.fromarray(np.clip(np.stack([l * 1.0, l * .965, l * .90], -1), 0, 255).astype(np.uint8)).convert('RGBA')
