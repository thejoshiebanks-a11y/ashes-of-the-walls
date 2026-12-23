"""Fit the five static outfit garments (GLB) onto the engine bodies and write them into the packs.
usage: GLB_DIR=<dir with the .glb files> python3 add_outfits.py"""
import os, sys, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from scipy.spatial import cKDTree
from fit_specs import *
from build_bases import read_pack, assemble, smooth_normals
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
MALE = ['boy', 'dragon', 'beauty', 'lad', 'nin', 'blen']
OLD = ('Outfit_Peasant_',)
NEWP = ('Outfit_Peasant_', 'Outfit_Merchant_', 'Outfit_Yeoman_', 'Outfit_Villager_', 'Outfit_Duchess_')
def skirt_w(P):
    y = P[:, 1]; x = P[:, 0]; n = len(P)
    share = .5 * ss((1.05 - y) / .30); sL = ss(x / .12 + .5)
    jj = np.zeros((n, 4), np.int64); ww = np.zeros((n, 4)); jj[:, 1] = 1; jj[:, 2] = 5
    ww[:, 0] = 1 - share; ww[:, 1] = share * sL; ww[:, 2] = share * (1 - sL); return jj, ww
KEEP = []   # hold every source image so ids are never reused
def shoulder_patch(P, Fg, body, margin, zone_x=(.07, .31), zone_y=(1.30, 1.64), rad=.028, near=.07):
    """cover whatever part of the shoulder / upper arm skin the garment leaves open (where sleeve meets torso) with a thin cloth skin
    cut from the body surface itself, so no skin can show through at the sleeve seam in any pose"""
    T = P[Fg]; g = [(i / 4., j / 4.) for i in range(5) for j in range(5 - i)]
    S = np.concatenate([T[:, 0] * (1 - u - v) [:, None] if False else (T[:, 0] * (1 - u - v) + T[:, 1] * u + T[:, 2] * v) for u, v in g])
    tr = cKDTree(S); q = body.P + body.N * (margin - .002); d, _ = tr.query(q); ax = np.abs(body.P[:, 0])
    zone = np.isin(body.grp, [0, 1, 2]) & (ax > zone_x[0]) & (ax < zone_x[1]) & (body.P[:, 1] > zone_y[0]) & (body.P[:, 1] < zone_y[1])
    unc = zone & (d > rad)
    F = body.F; use = unc[F].any(1) & zone[F].all(1)
    if use.sum() < 6: return None
    Fk = F[use]; used = np.unique(Fk); mp = -np.ones(len(body.P), int); mp[used] = np.arange(len(used))
    Q = body.P[used] + body.N[used] * margin
    return Q, mp[Fk], used
def build(keys, body, kind, tx):
    out = []
    for key in keys:
        fn = build_male if kind == 'm' else build_female
        for names, parts, spec in fn(key, body):
            P, F, grp, offs = fit_parts(parts, spec, body, verbose=False)
            jj, ww = transfer_weights(P, grp, body)
            if spec.get('skirt'): jj, ww = skirt_w(P)
            for i, p in enumerate(parts):
                a, b = offs[i], offs[i + 1]; Fi = F[(F >= a).all(1) & (F < b).all(1)] - a
                if len(Fi) == 0: continue
                tid = id(p['tex']); KEEP.append(p['tex']); tk = 'n%d' % tid
                if tk not in tx:
                    im = p['tex']; cap = 768 if im.size[0] >= 1024 and key in ('merchant', 'yeoman') else 512
                    if im.size[0] > cap: im = im.resize((cap, cap), Image.LANCZOS)
                    tx[tk] = im
                Pi = P[a:b]
                out.append(dict(mat=names[i], pos=Pi, nrm=smooth_normals(Pi, Fi), uv=p['uv'], jj=jj[a:b], ww=ww[a:b], ix=Fi.reshape(-1), srctex=tk))
            if spec.get('patch'):
                r = shoulder_patch(P, F, body, spec['margin'] + .004, rad=.026)
                if r is not None:
                    Q, Fq, used = r; tops = [o for o in out if o['mat'] == names[0]][-1]
                    d, nn = cKDTree(tops['pos']).query(Q); uvc = tops['uv'][nn]       # colour/UV borrowed from the nearest cloth vertex (constant per patch island)
                    out.append(dict(mat=names[0].rsplit('_', 1)[0] + '_Lining', pos=Q, nrm=smooth_normals(Q, Fq), uv=uvc.astype(np.float32), jj=body.J[used], ww=body.W[used], ix=Fq.reshape(-1), srctex=tops['srctex']))
                    print('  shoulder patch', names[0], len(used), 'verts')
    return out
def main():
    tx = {}
    pr, wp, _ = read_pack(os.path.join(ROOT, 'boy'), 'boy'); bm = Body(pr[0], wp)
    male = build(['peasant', 'merchant', 'yeoman'], bm, 'm', tx)
    pr, wp, _ = read_pack(os.path.join(ROOT, 'girl'), 'girl'); bf = Body(pr[0], wp)
    fem = build(['villager', 'duchess'], bf, 'f', tx)
    for key, new in [(k, male) for k in MALE] + [('girl', fem)]:
        d = os.path.join(ROOT, key); prims, wp, t = read_pack(d, key)
        keep = [p for p in prims if not p['mat'].startswith(NEWP)]
        t2 = dict(t); t2.update(tx)
        info0 = json.load(open(os.path.join(d, key + '.info.json')))
        assemble(key, [(p, t2) for p in keep + new], wp, d)
        inf = json.load(open(os.path.join(d, key + '.info.json'))); inf['bodyHeight'] = info0['bodyHeight']
        json.dump(inf, open(os.path.join(d, key + '.info.json'), 'w'), indent=1)
if __name__ == '__main__': main()
