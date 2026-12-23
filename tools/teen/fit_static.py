"""Fit static (unskinned) garment meshes onto the engine's rigged body: re-pose sleeves to the body's T-pose arms,
slice-fit torso/legs, shrink-wrap against the skin with a slim cap, then transfer skin weights from the body."""
import sys, numpy as np

from scipy.spatial import cKDTree
from build_bases import smooth_normals
ARML = [12, 13, 14, 15]; ARMR = [20, 21, 22, 23]; LEGL = [1, 2, 3, 4]; LEGR = [5, 6, 7, 8]
def ss(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def pw(y, pairs):
    g = np.array([p[0] for p in pairs]); b = np.array([p[1] for p in pairs]); out = np.interp(y, g, b)
    lo = y < g[0]; hi = y > g[-1]
    out[lo] = b[0] + (y[lo] - g[0]) * (b[1] - b[0]) / (g[1] - g[0]); out[hi] = b[-1] + (y[hi] - g[-1]) * (b[-1] - b[-2]) / (g[-1] - g[-2]); return out
def lap_smooth(P, F, D, it=6, lam=.5, weld=None):
    """smooth a displacement field over mesh edges. `weld` maps every vertex to its unique position id so the UV-seam duplicates move together (no cracks)"""
    if weld is not None:
        nu = weld.max() + 1; cnt = np.bincount(weld, minlength=nu).astype(float); Du = np.zeros((nu, 3))
        for k in range(3): Du[:, k] = np.bincount(weld, weights=D[:, k], minlength=nu) / cnt
        return lap_smooth(np.zeros((nu, 3)), weld[F], Du, it, lam)[weld]
    n = len(P); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    cnt = np.bincount(e[:, 0], minlength=n).astype(float); cnt[cnt == 0] = 1
    for _ in range(it):
        s = np.zeros_like(D)
        for k in range(3): s[:, k] = np.bincount(e[:, 0], weights=D[e[:, 1], k], minlength=n)
        D = D * (1 - lam) + (s / cnt[:, None]) * lam
    return D
def body_groups(body):
    J = body['jj']; W = body['ww']; n = len(J); sc = np.zeros((n, 5))   # torso, armL, armR, legL, legR
    for k in range(4):
        j = J[:, k]; w = W[:, k]
        for gi, ids in enumerate([[0, 9, 10, 11, 16, 17, 18, 19], ARML, ARMR, LEGL, LEGR]): sc[:, gi] += np.where(np.isin(j, ids), w, 0)
    return sc.argmax(1), sc
class Body:
    def __init__(s, body, wp):
        s.P = body['pos']; s.F = np.asarray(body['ix']).reshape(-1, 3); s.N = smooth_normals(s.P, s.F); s.wp = wp
        if ((s.P - s.P.mean(0)) * s.N).sum(1).mean() < 0: s.N = -s.N
        s.grp, s.sc = body_groups(body); s.J = body['jj']; s.W = body['ww']
        # surface samples = vertices + triangle centroids (denser than the vertex cloud alone)
        c = s.P[s.F].mean(1); cn = s.N[s.F].mean(1); cn /= np.linalg.norm(cn, axis=1, keepdims=True) + 1e-9
        g3 = s.grp[s.F]; cg = np.array([np.bincount(r, minlength=5).argmax() for r in g3[:2000]] + [0] * 0) if False else np.where(g3[:, 0] == g3[:, 1], g3[:, 0], g3[:, 2])
        s.SP = np.concatenate([s.P, c]); s.SN = np.concatenate([s.N, cn]); s.SG = np.concatenate([s.grp, cg])
        s.tree = {g: cKDTree(s.SP[s.SG == g]) for g in range(5)}; s.idx = {g: np.where(s.SG == g)[0] for g in range(5)}
        s.vtree = {g: cKDTree(s.P[s.grp == g]) for g in range(5)}; s.vidx = {g: np.where(s.grp == g)[0] for g in range(5)}
        s.alltree = cKDTree(s.SP)
    def centre(s, g, axis, vals, half=.03):
        """centroid (other two coords) of group-g body verts around each `vals` along `axis`"""
        m = s.P[s.grp == g]; out = np.zeros((len(vals), 3))
        for i, v in enumerate(vals):
            sel = m[np.abs(m[:, axis] - v) < half]
            out[i] = sel.mean(0) if len(sel) else np.nan
        return out
def tube_shift(P, w, axis, body, g, bins, half=.035, comps=(0, 2), maxshift=.08):
    """shift garment points (weight w) so their per-slice centroid matches the body limb centroid"""
    D = np.zeros_like(P); m = w > .5
    if m.sum() < 20: return D
    vals = np.linspace(P[m][:, axis].min(), P[m][:, axis].max(), bins); bc = body.centre(g, axis, vals, half)
    gc = np.array([P[m & (np.abs(P[:, axis] - v) < half)].mean(0) if (m & (np.abs(P[:, axis] - v) < half)).sum() > 3 else [np.nan] * 3 for v in vals])
    d = np.zeros((bins, 3)); ok = ~(np.isnan(bc[:, 0]) | np.isnan(gc[:, 0]))
    for c in comps: d[ok, c] = bc[ok, c] - gc[ok, c]
    for c in comps:
        d[:, c] = np.interp(np.arange(bins), np.where(ok)[0], d[ok, c]) if ok.sum() > 1 else 0
        d[:, c] = np.convolve(np.pad(d[:, c], 2, mode='edge'), np.ones(5) / 5, 'valid')
    d = np.clip(d, -maxshift, maxshift)
    for c in comps: D[:, c] = np.interp(P[:, axis], vals, d[:, c]) * w
    return D
def wrap(P, F, grp, body, margin, cap, it=2, weld=None):
    """push cloth out of the skin (>= margin) and pull it in to at most `cap` from the skin, along the skin normal"""
    P = P.copy(); n = len(P)
    for _ in range(it):
        D = np.zeros_like(P)
        for g in range(5):
            m = grp == g
            if g == 0: m = m & (P[:, 1] >= 1.0) & (np.abs(P[:, 0]) < .14)
            if not m.any(): continue
            d, i = body.tree[g].query(P[m]); q = body.SP[body.idx[g][i]]; nn = body.SN[body.idx[g][i]]
            sd = ((P[m] - q) * nn).sum(1); cp = cap[m] if np.ndim(cap) else cap; mg = margin[m] if np.ndim(margin) else margin
            tgt = np.clip(sd, mg, np.maximum(cp, mg)); D[m] = nn * (tgt - sd)[:, None]
        ml = (grp == 0) & ((P[:, 1] < 1.0) | (np.abs(P[:, 0]) >= .14))
        if ml.any():
            d, i = body.alltree.query(P[ml]); q = body.SP[i]; nn = body.SN[i]; sd = ((P[ml] - q) * nn).sum(1)
            cp = cap[ml] if np.ndim(cap) else cap; mg = margin[ml] if np.ndim(margin) else margin
            D[ml] = nn * (np.clip(sd, mg, np.maximum(cp, mg)) - sd)[:, None]
        D = lap_smooth(P, F, D, 5, .55, weld); P = P + D
    return P
def transfer_weights(P, grp, body, k=6, y_hi=.95):
    """skin weights from the nearest body vertices. Above the hips every garment vertex blends over ALL nearby body vertices
    (torso + both arms + hips), so the cloth deforms as one continuous sheet at the shoulders and waist - no seams can open in a pose."""
    n = len(P); jj = np.zeros((n, 4), np.int64); ww = np.zeros((n, 4))
    allv = cKDTree(body.P)
    def run(m, tree, vidx, kk):
        d, i = tree.query(P[m], k=kk); vi = vidx[i]; w = 1 / (d + 2e-3) ** 2; acc = np.zeros((m.sum(), 24))
        for c in range(kk):
            for s in range(4): np.add.at(acc, (np.arange(m.sum()), body.J[vi[:, c], s]), w[:, c] * body.W[vi[:, c], s])
        top = np.argsort(-acc, 1)[:, :4]; tw = np.take_along_axis(acc, top, 1); tw /= tw.sum(1, keepdims=True) + 1e-12
        jj[m] = top; ww[m] = tw
    hi = P[:, 1] > y_hi
    if hi.any(): run(hi, allv, np.arange(len(body.P)), 10)
    for g in range(5):
        m = (grp == g) & ~hi
        if m.any(): run(m, body.vtree[g], body.vidx[g], k)
    return jj, ww
