"""Retexture the packed props (assets/props) in place: tools/npc/build_props.py baked the kit's wood as flat single-colour triangles (palette sheet),
which reads as cartoon plastic. Here every wood / iron triangle of those prims is re-mapped with world-space (triplanar) UVs onto the tileable
procedural textures of prop_tex.py, grain running along each board's long side; trim sheets get a forged-iron / aged-wood pass.
usage: python3 tools/npc/build_props_tex.py <repo root>"""
import sys, os, json, zlib, colorsys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'teen'))
import prop_tex as PT
from engine_model import write_model
REPO = sys.argv[1]; D = os.path.join(REPO, 'assets/props/')
SKIP = ('Axe_Bronze', 'Pickaxe_Bronze', 'Book_5', 'Carrot', 'Vase_2', 'FarmCrate_Apple', 'FarmCrate_Carrot')   # tool heads, books, vegetables keep their palette colours
UT, VT = 1.2, .8                                                        # one texture tile in model units (long grain x across 4 boards)

def load():
    meta = json.load(open(D + 'props.meta.json')); raw = zlib.decompress(open(D + 'props.bin', 'rb').read()); pr = []
    for p in meta['prims']:
        n = p['n']; o = p['o']
        pr.append(dict(mat=p['mat'], tex=p['tex'], pos=np.frombuffer(raw, '<f4', n * 3, o[0]).reshape(-1, 3).astype(np.float64), nrm=np.frombuffer(raw, 'i1', n * 4, o[1]).reshape(-1, 4)[:, :3] / 127.,
                       uv=np.frombuffer(raw, '<f4', n * 2, o[2]).reshape(-1, 2).astype(np.float64), jj=np.zeros((n, 4)), ww=np.tile([1, 0, 0, 0], (n, 1)), ix=np.frombuffer(raw, '<u4' if n >= 65536 else '<u2', p['ni'], o[5]).astype(np.int64)))
    return meta, pr

def clusters(P, F, ax):
    """triangles that touch and face the same way (dominant axis + sign) form one board face"""
    par = list(range(len(F)))
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    seen = {}
    for t, f in enumerate(F):
        for v in f:
            k = (tuple(np.round(P[v] * 2000).astype(int)), ax[t])
            if k in seen: par[find(t)] = find(seen[k])
            else: seen[k] = t
    return np.array([find(t) for t in range(len(F))])

def main():
    meta, pr = load(); info = json.load(open(D + 'props.info.json')); pal = np.asarray(Image.open(D + 'props.t5.webp').convert('RGB')) / 255.
    old = [Image.open(D + 'props.t%d.webp' % i).convert('RGBA') for i in range(info['tex'])]
    PALI = 5; assert old[PALI].size == (256, 256)
    # 0 trim metal, 1 trim wood, 2-4 other kit sheets, 5 palette; new: 6..8 wood dark/mid/light, 9 iron
    new = list(old); new[0] = PT.forge_trim(old[0], 11); new[1] = PT.age_trim(old[1], 12)
    new += [PT.wood((58, 38, 25), 21), PT.wood((84, 58, 38), 22), PT.wood((112, 82, 56), 23), PT.iron(24), PT.stone(25)]
    rng = np.random.default_rng(5); out = []; stats = {}
    for p in pr:
        name = p['mat'].split('|')[0]
        if p['mat'] == 'Whetstone|2':                                           # the grinding wheel: dressed stone, world-space mapped
            q = dict(p); P_ = p['pos']; fn = np.abs(p['nrm']); a = fn.argmax(1); q['tex'] = 10
            q['uv'] = np.where((a == 0)[:, None], P_[:, [2, 1]], np.where((a == 1)[:, None], P_[:, [0, 2]], P_[:, [0, 1]])) / .6 + .3
            out.append(q); info['tints'].pop('Whetstone|2', None); continue
        if p['tex'] != PALI or name in SKIP: out.append(p); continue
        P = p['pos']; F = p['ix'].reshape(-1, 3); uv = p['uv'].reshape(-1, 3, 2).mean(1)
        c = pal[(uv[:, 1] * 256).astype(int).clip(0, 255), (uv[:, 0] * 256).astype(int).clip(0, 255)]
        hsv = np.array([colorsys.rgb_to_hsv(*x) for x in c]); V = hsv[:, 2]
        cls = np.where(hsv[:, 1] < .2, 3, np.where(V < .33, 0, np.where(V < .47, 1, 2)))            # 0..2 wood tiers dark/mid/light, 3 iron
        fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
        ax = np.abs(fn).argmax(1) * 2 + (fn[np.arange(len(F)), np.abs(fn).argmax(1)] > 0)
        cl = clusters(P, F, ax); U = np.zeros((len(F), 3, 2))
        for k in np.unique(cl):
            ts = np.where(cl == k)[0]; a = ax[ts[0]] // 2; o = [i for i in range(3) if i != a]; X = P[F[ts]][:, :, o]
            ext = X.reshape(-1, 2).max(0) - X.reshape(-1, 2).min(0); g = int(ext[1] > ext[0])             # grain along the longer side of this board face
            if a == 1 and name in ('Table_Large', 'Bench', 'Workbench', 'Chair_1', 'Stool'): g = 0 if a == 1 and ext[0] >= ext[1] else 1
            r = rng.uniform(0, 1, 2); X2 = X.copy(); X2[..., 0] = X[..., g]; X2[..., 1] = X[..., 1 - g]
            U[ts, :, 0] = X2[..., 0] / UT + r[0]; U[ts, :, 1] = X2[..., 1] / VT + r[1]
        for ci, tx in ((0, 6), (1, 7), (2, 8), (3, 9)):
            m = cls == ci
            if not m.any(): continue
            Fm = F[m]; q = dict(p); n = len(Fm) * 3
            q['mat'] = p['mat'] + '~%d' % ci; q['tex'] = tx; q['pos'] = P[Fm.reshape(-1)]; q['nrm'] = p['nrm'][Fm.reshape(-1)]; q['uv'] = U[m].reshape(-1, 2)
            q['jj'] = np.zeros((n, 4)); q['ww'] = np.tile([1, 0, 0, 0], (n, 1)); q['ix'] = np.arange(n); out.append(q)
        stats[p['mat']] = np.bincount(cls, minlength=4).tolist()
    for k, v in stats.items(): print('  retex %-22s dark/mid/light/iron tris %s' % (k, v))
    # palette prims that were split no longer need their palette tint; leftover tints stay for untouched prims
    t = info['tints']
    for p in out:
        if '~' in p['mat']: t.pop(p['mat'].split('~')[0], None)
    meta2, info2, binz, texb = write_model(None, 'props', ['root'], [-1], [[0, 0, 0]], out, new)
    info2['props'] = info['props']; info2['tints'] = t; info2['palette'] = info['palette']
    json.dump(meta2, open(D + 'props.meta.json', 'w'), separators=(',', ':')); json.dump(info2, open(D + 'props.info.json', 'w'), separators=(',', ':')); open(D + 'props.bin', 'wb').write(binz)
    for f in os.listdir(D):
        if f.startswith('props.t') and f.endswith('.webp'): os.remove(D + f)
    for i, b in enumerate(texb): open(D + 'props.t%d.webp' % i, 'wb').write(b)
    print('props prims', len(out), 'tex', len(texb), 'KiB', (len(binz) + sum(map(len, texb))) // 1024)
main()
