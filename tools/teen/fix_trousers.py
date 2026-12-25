"""0.9.76: trouser skinning fix. Weights are re-derived from the SAME-SIDE body vertices (so inner-thigh vertices can no longer pick up the other leg), the few
triangles that bridge the two legs below the crotch are handed to one leg (their far corners are cloned), and the weights are then relaxed over the whole cut mesh (strong in the hip/thigh zone) so
neighbouring vertices never pull apart in a run. Run once; idempotent only from pristine packs."""
import os, sys, json, numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_bases import read_pack, assemble
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
MALE = ['boy', 'dragon', 'beauty', 'lad', 'nin', 'blen']
TARGET = ('Outfit_Peasant_Bottoms', 'Outfit_Merchant_Bottoms', 'Outfit_Yeoman_Bottoms')
YCUT = .80
DEAD = 0          # corners this close to the midline need no clone: the weight relaxation already keeps them smooth
def ss(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
def dense(jj, ww, n=24):
    W = np.zeros((len(jj), n))
    for k in range(jj.shape[1]): np.add.at(W, (np.arange(len(jj)), jj[:, k]), ww[:, k])
    return W
def sparse(W, k=4):
    idx = np.argsort(-W, 1)[:, :k]; w = np.take_along_axis(W, idx, 1); w = w / w.sum(1, keepdims=True); return idx.astype(np.uint8), w.astype(np.float32)
def edges(F):
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); return np.unique(np.sort(E, 1), axis=0)
def fix(p, body):
    P = p['pos']; BP = body['pos']; BW = dense(body['jj'], body['ww'])
    out = np.zeros((len(P), 24))
    for side in (True, False):
        bi = np.where((BP[:, 0] > 0) == side)[0]; m = (P[:, 0] > 0) == side
        if not m.any(): continue
        d, ix = cKDTree(BP[bi]).query(P[m], k=4); w = 1 / (d + .004); w /= w.sum(1, keepdims=True)
        out[m] = np.einsum('nk,nkj->nj', w, BW[bi[ix]])
    F = p['ix'].reshape(-1, 3).copy(); x = P[:, 0]; y = P[:, 1]; sx = np.sign(x[F]); sx[sx == 0] = 1; sd = np.where(np.abs(x[F]) < DEAD, 0, sx)
    bad = np.where((sd.min(1) * sd.max(1) < 0) & (y[F].max(1) < YCUT))[0]
    pos, nrm, uv, Wl = [P], [p['nrm']], [p['uv']], [out]; nv = len(P); cl = {}
    for t in bad:                                   # a triangle bridging the two legs is given to the leg most of it lies on; its other corners become clones that follow that leg
        maj = 1 if sx[t].sum() > 0 else -1
        for c in range(3):
            v = F[t, c]
            if sx[t, c] != maj:
                if (v, maj) not in cl:
                    cl[(v, maj)] = nv; nv += 1; src = [u for u in F[t] if (1 if x[u] > 0 else -1) == maj or x[u] == 0]
                    pos.append(P[v:v + 1]); nrm.append(p['nrm'][v:v + 1]); uv.append(p['uv'][v:v + 1]); Wl.append(out[src[0] if src else v][None])
                F[t, c] = cl[(v, maj)]
    P = np.concatenate(pos); out = np.concatenate(Wl); y = P[:, 1]
    E = edges(F); n = len(P); keep = .95 - .45 * ss((y - .6) / .2) * ss((1.0 - y) / .1); W = out
    for _ in range(60):
        S = np.zeros_like(W); C = np.zeros(n); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); np.add.at(C, E[:, 0], 1); np.add.at(C, E[:, 1], 1)
        A = np.where(C[:, None] > 0, S / np.maximum(C, 1)[:, None], W); W = (1 - keep[:, None]) * A + keep[:, None] * W
    jj, ww = sparse(W); q = dict(p); q['pos'] = P.astype(p['pos'].dtype); q['nrm'] = np.concatenate(nrm).astype(p['nrm'].dtype); q['uv'] = np.concatenate(uv).astype(p['uv'].dtype); q['jj'] = jj.astype(p['jj'].dtype); q['ww'] = ww.astype(p['ww'].dtype); q['ix'] = F.reshape(-1).astype(p['ix'].dtype)
    return q, len(bad)
def main():
    pr, wp, _ = read_pack(os.path.join(ROOT, 'boy'), 'boy'); body = [p for p in pr if p['mat'].endswith('Skin_Body')][0]
    for key in MALE:
        d = os.path.join(ROOT, key); prims, wp, t = read_pack(d, key); new = []; n = 0
        for p in prims:
            if p['mat'] in TARGET: p, c = fix(p, body); n += c
            new.append((p, t))
        info0 = json.load(open(os.path.join(d, key + '.info.json')))
        assemble(key, new, wp, d)
        inf = json.load(open(os.path.join(d, key + '.info.json'))); inf['bodyHeight'] = info0['bodyHeight']; json.dump(inf, open(os.path.join(d, key + '.info.json'), 'w'), indent=1)
        print(key, 'removed bridging tris', n)
if __name__ == '__main__': main()
