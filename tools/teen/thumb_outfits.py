"""Textured software render of the outfit thumbnails (assets/teen/ui/outfit_N.webp, 150x200) straight from the packs.
usage: python3 thumb_outfits.py   (renders the Peasant / Merchant / Yeoman / Villager / Duchess cards)"""
import os, re, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from build_bases import read_pack, smooth_normals
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
def render(prims, texs, W=150, H=200, ch=1.95, cy=.96, yaw=0., ss=3, bg=(226, 220, 208)):
    w, h = W * ss, H * ss; zb = np.full((h, w), -1e9); img = np.zeros((h, w, 3)); img[:] = bg
    sc = h / ch; c, s = np.cos(yaw), np.sin(yaw); L = np.array([.35, .55, .75]); L /= np.linalg.norm(L)
    for p in prims:
        P = p['pos']; x = P[:, 0] * c + P[:, 2] * s; z = -P[:, 0] * s + P[:, 2] * c
        N = smooth_normals(P, p['ix'].reshape(-1, 3)); nx = N[:, 0] * c + N[:, 2] * s; nz = -N[:, 0] * s + N[:, 2] * c; Nv = np.stack([nx, N[:, 1], nz], 1)
        sh = np.clip(Nv @ L, 0, 1) * .55 + .5
        px = x * sc + w / 2; py = h / 2 - (P[:, 1] - cy) * sc
        tex = np.asarray(texs[p['srctex']].convert('RGBA'), np.float32) / 255 if p['srctex'] is not None else None
        T = p['ix'].reshape(-1, 3); uv = p['uv']
        for t in T:
            a, b, d = t; xs = px[[a, b, d]]; ys = py[[a, b, d]]
            x0, x1 = int(max(0, xs.min())), int(min(w - 1, xs.max() + 1)); y0, y1 = int(max(0, ys.min())), int(min(h - 1, ys.max() + 1))
            if x0 > x1 or y0 > y1: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
            den = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
            if abs(den) < 1e-9: continue
            l1 = ((ys[1] - ys[2]) * (gx - xs[2]) + (xs[2] - xs[1]) * (gy - ys[2])) / den; l2 = ((ys[2] - ys[0]) * (gx - xs[2]) + (xs[0] - xs[2]) * (gy - ys[2])) / den; l3 = 1 - l1 - l2
            m = (l1 >= 0) & (l2 >= 0) & (l3 >= 0)
            if not m.any(): continue
            zz = l1 * z[a] + l2 * z[b] + l3 * z[d]; sub = zb[y0:y1 + 1, x0:x1 + 1]; ok = m & (zz > sub)
            if not ok.any(): continue
            shv = l1 * sh[a] + l2 * sh[b] + l3 * sh[d]
            if tex is not None:
                u = (l1 * uv[a, 0] + l2 * uv[b, 0] + l3 * uv[d, 0]) % 1.0; v = (l1 * uv[a, 1] + l2 * uv[b, 1] + l3 * uv[d, 1]) % 1.0
                th, tw = tex.shape[:2]; col = tex[np.clip((v * th).astype(int), 0, th - 1), np.clip((u * tw).astype(int), 0, tw - 1)]
                ok = ok & (col[..., 3] > .5); rgb = col[..., :3] * 255
            else: rgb = np.broadcast_to(np.array([200, 160, 130.]), (*gx.shape, 3))
            sub[ok] = zz[ok]; img[y0:y1 + 1, x0:x1 + 1][ok] = (rgb * shv[..., None])[ok]
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)); return im.resize((W, H), Image.LANCZOS)
def pose(prims, wp, deg=66):
    """swing both arms down (rigid LBS about the shoulder joints) so the cards show a natural stance"""
    out = []
    def R(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]])
    for p in prims:
        q = dict(p); P = p['pos']; acc = np.zeros_like(P)
        for k in range(4):
            j = p['jj'][:, k]; w = p['ww'][:, k][:, None]
            for ids, piv, sg in (([13, 14, 15], wp[13], -1), ([21, 22, 23], wp[21], 1)):
                m = np.isin(j, ids)
                if m.any(): acc[m] += w[m] * ((P[m] - piv) @ R(sg * np.radians(deg)).T + piv - P[m])
        q['pos'] = P + acc; out.append(q)
    return out
def pick(prims, rx): return [p for p in prims if re.search(rx, p['mat'])]
CARDS = {'outfit_1': ('boy', 'Skin_Body$|Face0_|Hair_B0$|Hair_B0Back|Outfit_Peasant_', 'Skin_BodyD$|Skin_BodyL$'),
         'outfit_10': ('boy', 'Face0_|Hair_B0$|Hair_B0Back|Outfit_Merchant_', 'Skin_BodyD$'),
         'outfit_11': ('boy', 'Face0_|Hair_B0$|Hair_B0Back|Outfit_Yeoman_', 'Skin_BodyD$'),
         'outfit_12': ('girl', 'Face6_|Hair_FA0$|Hair_FA0Back|Outfit_Villager_', 'Skin_BodyD$'),
         'outfit_13': ('girl', 'Face6_|Hair_FA0$|Hair_FA0Back|Outfit_Duchess_', 'Skin_BodyD$')}
if __name__ == '__main__':
    cache = {}
    for name, (key, rx, skin) in CARDS.items():
        if key not in cache: cache[key] = read_pack(os.path.join(ROOT, key), key)
        prims, wp, tx = cache[key]; ps = pose(pick(prims, rx) + pick(prims, skin), wp)
        im = render(ps, tx); im.save(os.path.join(ROOT, 'teen', 'ui', name + '.webp'), quality=90, method=6); im.save('/home/claude/work/of/%s.png' % name); print(name, len(ps))
