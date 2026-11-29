"""Repairs the neck of the five male bases that were built from other donors (dragon, beauty, lad, nin, blen) so that they join the shoulders as cleanly as the first base (boy):
 1. triangles of the neck tube that face inwards (mixed winding: a dark zig-zag band at the throat) are turned round and their normals smoothed,
 2. the open lower rim of the tube gets a skirt that reaches down inside the body's funnel, so no hairline gap can ever show the dark inside of the body,
 3. the neck / head piece skin is colour-matched to the body, like the faces already are.
usage: python3 -I fix_necks.py <gameroot> <outroot>   (reads <gameroot>/assets/<key>, writes <outroot>/assets/<key>)"""
import sys, os, numpy as np, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_bases as BB
FLARE = 0.0
KEYS = ['dragon', 'beauty', 'lad', 'nin', 'blen']
def fix(root, out, key):
    prims, wp, tx = BB.read_pack(os.path.join(root, 'assets', key), key)
    ni = next(i for i, p in enumerate(prims) if p['mat'] == 'Skin_Neck'); p = dict(prims[ni]); body = next(q for q in prims if q['mat'] == 'Skin_Body')
    P = p['pos'].copy(); F = p['ix'].reshape(-1, 3).copy(); N = p['nrm'].copy(); UV = p['uv']; J = p['jj']; W = p['ww']
    low = P[:, 1] < 1.5625; c0 = P[low][:, [0, 2]].mean(0)
    # 1. winding
    def tri_n(F):
        n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); a = np.linalg.norm(n, axis=1); return n / np.maximum(a, 1e-12)[:, None], a
    n, ar = tri_n(F); cen = P[F].mean(1); out_ = np.c_[cen[:, 0] - c0[0], np.zeros(len(F)), cen[:, 2] - c0[1]]; out_ /= np.maximum(np.linalg.norm(out_, axis=1), 1e-9)[:, None]
    vno = (N[F] * out_[:, None, :]).sum(2).mean(1)                    # above the neck proper (jaw / nape of the head piece) a triangle is only flipped when its stored normals agree that it is inside-out
    bad = (((cen[:, 1] < 1.66) & ((n * out_).sum(1) < -.05)) | ((cen[:, 1] >= 1.66) & (cen[:, 1] < 1.80) & (np.abs(cen[:, 0]) < .12) & ((n * out_).sum(1) < -.3) & (vno < -.3))) & (ar > 1e-9); F[bad] = F[bad][:, [0, 2, 1]]
    # 1b. the bridge ring is coarse at the nape: its straight chords cut inside the body's funnel and the black inside of the body shows as slits. Every open rim edge is split (twice) and the new vertices are laid on the funnel surface.
    from scipy.spatial import cKDTree
    B = body['pos']; Bm = (B[:, 1] > 1.50) & (B[:, 1] < 1.60) & (np.abs(B[:, 0]) < .13); Bi = np.where(Bm)[0]; kd = cKDTree(B[Bi]); Pl = list(P); Nl = list(N); UVl = list(UV); Jl = list(J); Wl = list(W); Fl = [list(t) for t in F]
    for _pass in range(2):
        cnt = collections.Counter(); Pa = np.array(Pl)
        for t in Fl:
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): cnt[(min(a, b), max(a, b))] += 1
        todo = {}
        for ti, t in enumerate(Fl):
            for k in range(3):
                a, b = t[k], t[(k + 1) % 3]
                if cnt[(min(a, b), max(a, b))] == 1 and Pa[a, 1] < 1.585 and Pa[b, 1] < 1.585 and np.linalg.norm(Pa[a] - Pa[b]) > 1e-6: todo[(ti, k)] = (a, b)
        mids = {}
        for (ti, k), (a, b) in todo.items():
            ek = (min(a, b), max(a, b))
            if ek in mids: continue
            mid = (Pa[a] + Pa[b]) / 2; _, j = kd.query(mid); bp = B[Bi[j]].copy(); r = np.hypot(bp[0] - c0[0], bp[2] - c0[1]); sc = max(r - .0015, 1e-4) / max(r, 1e-6); bp[0] = c0[0] + (bp[0] - c0[0]) * sc; bp[2] = c0[1] + (bp[2] - c0[1]) * sc
            mids[ek] = len(Pl); Pl.append(bp); Nl.append(body['nrm'][Bi[j]]); UVl.append(np.asarray(UVl[a], float)); Jl.append(body['jj'][Bi[j]]); Wl.append(body['ww'][Bi[j]])
        newF = []
        for ti, t in enumerate(Fl):
            ks = [k for k in range(3) if (ti, k) in todo]
            if not ks: newF.append(t); continue
            k = ks[0]; a, b, w = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; m = mids[(min(a, b), max(a, b))]; newF += [[a, m, w], [m, b, w]]
        Fl = newF
    P = np.array(Pl, dtype=P.dtype); N = np.array(Nl, dtype=N.dtype); UV = np.array(UVl, dtype=UV.dtype); J = np.array(Jl, dtype=J.dtype); W = np.array(Wl, dtype=W.dtype); F = np.array(Fl, dtype=F.dtype)
    # smooth normals (position-welded) for every vertex of the tube below the chin; the rest keep the face-matched normals
    kk = {}; ids = np.array([kk.setdefault(tuple(np.round(v, 4)), len(kk)) for v in P]); n, ar = tri_n(F); acc = np.zeros((len(kk), 3))
    for t in range(len(F)):
        for v in F[t]: acc[ids[v]] += n[t] * ar[t]
    sm = acc[ids]; sm /= np.maximum(np.linalg.norm(sm, axis=1), 1e-9)[:, None]
    rad = np.c_[P[:, 0] - c0[0], np.zeros(len(P)), P[:, 2] - c0[1]]; rad /= np.maximum(np.linalg.norm(rad, axis=1), 1e-9)[:, None]
    tube = (P[:, 1] < 1.64); inward = (N * rad).sum(1) < .15; use = tube & (inward | (np.abs(P[:, 1] - 1.6) < 1))      # tube verts whose stored normal does not look outwards take the smooth one
    use |= (P[:, 1] < 1.80) & ((N * sm).sum(1) < .35)      # any vertex up to the jaw whose normal contradicts its own faces (black slits at the nape)
    N2 = N.copy(); N2[use] = sm[use]; N2[tube & ~use] = N[tube & ~use]
    # 2. skirt under the open rim
    E = collections.Counter(); dirs = {}
    for t in F:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            ua, ub = ids[a], ids[b]
            if ua != ub: E[(min(ua, ub), max(ua, ub))] += 1; dirs[(ids[a], ids[b])] = (a, b)
    rim = [(a, b) for (ua, ub), (a, b) in dirs.items() if E[(min(ua, ub), max(ua, ub))] == 1 and P[a, 1] < 1.585 and P[b, 1] < 1.585]
    nv = len(P); newP = []; newUV = []; newJ = []; newW = []; newN = []; newF = []; mp = {}
    def lower(v):
        if v in mp: return mp[v]
        q = P[v].copy(); q[[0, 2]] = c0 + (q[[0, 2]] - c0) * .93; q[1] -= .055; mp[v] = nv + len(newP); newP.append(q); newUV.append(UV[v]); newJ.append(J[v]); newW.append(W[v]); newN.append(N2[v]); return mp[v]
    # 2b. tiny triangular holes in the tube (a missing triangle shows as a black slit at the back of the neck): fill each one
    bd = {ids[a]: (a, b) for (ua, ub), (a, b) in dirs.items() if E[(min(ua, ub), max(ua, ub))] == 1 and 1.58 <= (P[a, 1] + P[b, 1]) / 2 < 1.64}
    holes = 0
    for u0, (a0, b0) in list(bd.items()):
        u1 = ids[b0]
        if u1 not in bd: continue
        a1, b1 = bd[u1]; u2 = ids[b1]
        if u2 not in bd: continue
        a2, b2 = bd[u2]
        if ids[b2] == u0 and len({u0, u1, u2}) == 3 and u0 == min(u0, u1, u2): newF.append([a0, a2, a1]); holes += 1
    for a, b in rim:
        la, lb = lower(a), lower(b); newF += [[b, a, la], [b, la, lb]]
    P = np.vstack([P, np.array(newP)]) if newP else P; N2 = np.vstack([N2, np.array(newN)]) if newP else N2; UV = np.vstack([UV, np.array(newUV, dtype=UV.dtype)]) if newP else UV
    J = np.vstack([J, np.array(newJ)]) if newP else J; W = np.vstack([W, np.array(newW)]) if newP else W; F = np.vstack([F, np.array(newF, dtype=F.dtype)]) if newF else F
    # 2c. flare the lowest part of the tube a few mm outwards so the saw-tooth top of the body's funnel can never poke through it,
    #     then add an inner liner (a smaller copy of the lower tube) so any hairline gap shows skin, never the black inside of the body
    w = np.clip((1.62 - P[:, 1]) / .05, 0, 1) * FLARE; P = P.copy(); P[:, 0] = c0[0] + (P[:, 0] - c0[0]) * (1 + w); P[:, 2] = c0[1] + (P[:, 2] - c0[1]) * (1 + w)
    use_t = np.unique(F[(P[F].mean(1)[:, 1] < 1.66)].reshape(-1)); remap = {int(v): len(P) + i for i, v in enumerate(use_t)}
    L = P[use_t].copy(); L[:, 0] = c0[0] + (L[:, 0] - c0[0]) * .86; L[:, 2] = c0[1] + (L[:, 2] - c0[1]) * .86
    LF = np.array([[remap[int(a)] for a in t] for t in F if all(int(a) in remap for a in t)], dtype=F.dtype)
    P = np.vstack([P, L]); N2 = np.vstack([N2, N2[use_t]]); UV = np.vstack([UV, UV[use_t]]); J = np.vstack([J, J[use_t]]); W = np.vstack([W, W[use_t]]); F = np.vstack([F, LF])
    p.update(pos=P, nrm=N2, uv=UV, jj=J, ww=W, ix=F.reshape(-1))
    # 2d. texture: the donor neck texture has black line-art areas, and triangles whose three UVs sit in different places (the UV seam at the nape) sample them as dark slits.
    #     Every vertex of the tube below the jaw is pointed at one clean skin texel of the donor's own texture (flat skin; all shading comes from the normals).
    tex = np.asarray(tx[p['srctex']]); H_, W_ = tex.shape[:2]; px = lambda uv: tex[int(np.clip(uv[1] * H_, 0, H_ - 1)), int(np.clip(uv[0] * W_, 0, W_ - 1)), :3].astype(float)
    sk = np.asarray(BB.mean_skin(tx[p["srctex"]]), float); cand = [i for i in range(len(P)) if 1.6 < P[i, 1] < 1.66]; best = min(cand, key=lambda i: np.abs(px(UV[i]) - sk).sum())
    UV = UV.copy(); UV[:] = UV[best]; p.update(uv=UV)
    # 3. colour
    t = dict(tx); bm = BB.mean_skin(tx[body['srctex']]); nm = BB.mean_skin(tx[p['srctex']]); t[p['srctex']] = BB.tone_match(tx[p['srctex']], nm, bm)
    prims[ni] = p; info = (int(bad.sum()), len(rim), holes, np.round(bm), np.round(nm))
    BB.assemble(key, [(q, t) for q in prims], wp, os.path.join(out, 'assets', key)); return info
if __name__ == '__main__':
    root, out = sys.argv[1:3]
    for k in (sys.argv[3:] or KEYS): print(k, 'flipped/rim/body/neck tone', fix(root, out, k))
