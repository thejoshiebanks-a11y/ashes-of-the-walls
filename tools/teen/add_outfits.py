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
from scipy.sparse import coo_matrix
def dense(jj, ww):
    W = np.zeros((len(jj), 24)); np.add.at(W, (np.arange(len(jj))[:, None], jj), ww); return W
def sparse4(W):
    top = np.argsort(-W, 1)[:, :4]; tw = np.take_along_axis(W, top, 1); tw /= tw.sum(1, keepdims=True) + 1e-12; return top, tw
def smooth_w(P, F, W, mask, iters=12, alpha=.6):
    """diffuse skin weights over the garment's own surface (texture-seam duplicates welded so they never part): the cloth then changes smoothly from one leg to
    the other across the crotch and from hip to thigh, instead of tearing into long stretched triangles when the legs swing apart"""
    pr = cKDTree(P).query_pairs(5e-4, output_type='ndarray')       # weld every near-coincident vertex (texture seams are often a few mm apart, not exactly equal)
    G = coo_matrix((np.ones(len(pr)), (pr[:, 0], pr[:, 1])), shape=(len(P), len(P))); from scipy.sparse.csgraph import connected_components
    m, inv = connected_components(G, directed=False); inv = np.asarray(inv)
    Wu = np.zeros((m, 24)); cnt = np.bincount(inv, minlength=m)[:, None]; np.add.at(Wu, inv, W); Wu /= cnt
    ru = np.zeros(m); np.maximum.at(ru, inv, mask)
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); a, b = inv[E[:, 0]], inv[E[:, 1]]
    A = coo_matrix((np.ones(len(a)), (a, b)), shape=(m, m)).tocsr(); A = A + A.T; A.data[:] = 1; deg = np.asarray(A.sum(1)).ravel(); ru[deg < 1] = 0
    for _ in range(iters):
        nb = (A @ Wu) / np.maximum(deg, 1)[:, None]; Wu = (1 - alpha * ru[:, None]) * Wu + alpha * ru[:, None] * nb
    return Wu[inv]
LEG = [1, 2, 3, 4, 5, 6, 7, 8]
def blur_w(P, W, mask, r=.035, iters=3):
    """position-based blur of the skin weights over the garment's own vertex cloud: weights become a continuous function of place, so no triangle can
    straddle two bones that part (crotch, seams between pattern pieces, front/back of a skirt) and stretch into a spike"""
    tr = cKDTree(P); pr = tr.query_pairs(r, output_type='ndarray'); n = len(P)
    d = np.linalg.norm(P[pr[:, 0]] - P[pr[:, 1]], axis=1); k = np.exp(-(d / (r * .55)) ** 2)
    A = coo_matrix((np.concatenate([k, k]), (np.concatenate([pr[:, 0], pr[:, 1]]), np.concatenate([pr[:, 1], pr[:, 0]]))), shape=(n, n)).tocsr()
    for _ in range(iters):
        num = A @ W + W; den = np.asarray(A.sum(1)).ravel()[:, None] + 1; W = (1 - mask[:, None]) * W + mask[:, None] * num / den
    return W
def sym_lr(P, W, f, half):
    """left/right share of the leg weights becomes a smooth function of x alone (identical bone profile on both sides): a pair of trousers or a long skirt is one
    piece of cloth bridging both legs, so its two halves must hand over gradually instead of at a knife edge in the crotch"""
    sL = ss((P[:, 0] + half) / (2 * half)); W = W.copy()
    for l, r in ((1, 5), (2, 6), (3, 7), (4, 8)):
        t = W[:, l] + W[:, r]; W[:, l] = (1 - f) * W[:, l] + f * t * sL; W[:, r] = (1 - f) * W[:, r] + f * t * (1 - sL)
    return W
def cap_legs(W, y, hi=.98, lo=.80, cmax=.5):
    """a tunic or waistcoat hem hangs from the hips: the legs may only drag it a little, so a stride never splits it"""
    allowed = cmax * ss((hi - y) / (hi - lo)); leg = W[:, LEG].sum(1); k = np.where(leg > allowed, allowed / np.maximum(leg, 1e-9), 1.)
    W = W.copy(); W[:, 0] += (W[:, LEG] * (1 - k)[:, None]).sum(1); W[:, LEG] *= k[:, None]; return W
def skirt_w2(P, F, body):
    """a long skirt follows the legs it covers (thigh, calf, foot of the nearest leg, blended across the middle) and hangs from the pelvis at the waist,
    so a stride carries the cloth with it instead of leaving the leg to swing out through the hem"""
    n = len(P); y = P[:, 1]; legs = np.isin(body.grp, [3, 4]); lv = np.where(legs)[0]; tr = cKDTree(body.P[lv]); d, i = tr.query(P, k=8); wgt = 1 / (d + 3e-3) ** 2
    Wb = np.zeros((n, 24))
    for c in range(8):
        vi = lv[i[:, c]]
        for s in range(4): np.add.at(Wb, (np.arange(n), body.J[vi, s]), wgt[:, c] * body.W[vi, s])
    Wb /= Wb.sum(1, keepdims=True) + 1e-12
    cap = float(os.environ.get('SK', '.95')); Wt = np.zeros_like(Wb)       # long cloth hangs from the hips: only the thigh bones may drag it, calf/foot motion never reaches the hem
    for l, r in ((1, 1), (2, 1), (3, 1), (4, 1), (5, 5), (6, 5), (7, 5), (8, 5)): Wt[:, r] += Wb[:, l]
    Wt /= Wt.sum(1, keepdims=True) + 1e-12
    if os.environ.get('SKM', 'full') == 'full': Wt = Wb
    share = cap * ss((1.0 - y) / float(os.environ.get('SKR', '.12'))); W = (1 - share)[:, None] * np.eye(24)[0][None] + share[:, None] * Wt
    W = sym_lr(P, W, np.ones(n), float(os.environ.get('SKH', '.06'))); W = smooth_w(P, F, W, ss((1.04 - y) / .1), 14, .6)
    return blur_w(P, W, ss((1.04 - y) / .1), .04, 4)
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
            if spec.get('skirt'): jj, ww = sparse4(skirt_w2(P, F, body))
            else:
                W = dense(jj, ww); y = P[:, 1]; role = np.empty(len(P), object)
                for i2, nm in enumerate(names): role[offs[i2]:offs[i2 + 1]] = nm.rsplit('_', 1)[-1]
                topm = np.isin(role, ['Tops', 'Sash', 'Lining', 'Body', 'Hands', 'Collar']); botm = np.isin(role, ['Bottoms', 'Legs'])
                if topm.any(): W[topm] = cap_legs(W[topm], y[topm])
                reg = np.where(topm, ss((1.0 - y) / .22) * (y > .7), np.where(botm, ss((y - .5) / .1) * ss((1.04 - y) / .06), 0.))
                W = sym_lr(P, W, np.where(botm, ss((y - .50) / .12), 0.), .075); W = smooth_w(P, F, W, reg, 12, .6); W = blur_w(P, W, np.where(botm, reg, 0.), .035, 3); jj, ww = sparse4(W)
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
