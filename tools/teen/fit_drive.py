import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from fit_static import *
from build_bases import read_pack, smooth_normals
def xform_pt(p, spec):
    p = np.array(p, float); q = p.copy(); q[1] = pw(np.array([p[1]]), spec['ymap'])[0]; q[0] *= spec['sx']; q[2] *= spec.get('sz', 1); return q
def fit_parts(parts, spec, body, verbose=True):
    offs = np.cumsum([0] + [len(p['pos']) for p in parts]); P = np.concatenate([p['pos'] for p in parts]).copy()
    F = np.concatenate([p['ix'].reshape(-1, 3) + offs[i] for i, p in enumerate(parts)])
    _, weld = np.unique(np.round(P * 1e4).astype(np.int64), axis=0, return_inverse=True); weld = weld.reshape(-1)
    RAW = P.copy()
    P[:, 1] = pw(P[:, 1], spec['ymap']); P[:, 0] *= spec['sx']; P[:, 2] *= spec.get('sz', 1)
    P0 = P.copy(); wp = body.wp; n = len(P)
    # ---- arms: re-pose sleeves to the body's arm axis
    warm = {}
    for side, sg in (('L', 1), ('R', -1)):
        A = spec.get('arm')
        if not A: warm[side] = np.zeros(n); continue
        piv = xform_pt(A['pivot'], spec); cuff = xform_pt(A['cuff'], spec); piv[0] *= sg; cuff[0] *= sg   # spec given for +x
        jU = 13 if side == 'L' else 21; jH = 15 if side == 'L' else 23
        Pb = wp[jU].copy(); tb = np.array([A['xb'] * sg, wp[jU][1], wp[jU][2]])
        db = tb - Pb; db /= np.linalg.norm(db)
        d = cuff - piv; Lg = np.linalg.norm(d); d /= Lg; Lb = np.linalg.norm(tb - Pb); sa = Lb / Lg
        rel = P0 - piv; a = rel @ d; perp = rel - a[:, None] * d; pr = np.linalg.norm(perp, axis=1)
        sidem = (P0[:, 0] * sg > A.get('x0', .0) * spec['sx'])
        w = ss((a - A.get('u0', -.02)) / A.get('ur', .06)) * (1 - ss((pr - A.get('r0', .10)) / A.get('rr', .08))) * sidem
        # rotation d -> db (Rodrigues)
        v = np.cross(d, db); c = d @ db; vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); R = np.eye(3) + vx + vx @ vx / (1 + c)
        newp = Pb + (a * sa)[:, None] * db + (perp @ R.T) * A.get('girth', 1.0)
        if 'edge' in A:
            ey = np.array([e[0] for e in A['edge']]); ex = np.array([e[1] for e in A['edge']])
            w = ss((np.abs(RAW[:, 0]) - np.interp(RAW[:, 1], ey, ex)) / A.get('ew', .05)) * (RAW[:, 0] * sg > 0) * (1 - ss((pr - A.get('rmax', .30)) / .06))
        if spec.get('armall') is not None:
            aa = np.concatenate([np.full(len(p['pos']), 1.0 if i in spec['armall'] else 0.0) for i, p in enumerate(parts)])
            w = np.maximum(w, aa * (RAW[:, 0] * sg > 0))
        P = P + (newp - P0) * w[:, None]; warm[side] = w
        if verbose: print(' arm', side, 'w>.5:', (w > .5).sum(), 'sa %.2f' % sa)
    # ---- legs: membership & tube shift
    cy = spec['crotch']; yv = P[:, 1]; wleg = {}
    for side, sg in (('L', 1), ('R', -1)):
        w = ss((cy - yv) / .10 + .15) * ss((P[:, 0] * sg + .03) / .05) * (1 - np.maximum(warm['L'], warm['R']))
        wleg[side] = w
    if spec.get('skirt'): wleg = {'L': wleg['L'] * 0, 'R': wleg['R'] * 0}
    for side, g in (('L', 3), ('R', 4)):
        P = P + tube_shift(P, wleg[side], 1, body, g, 40, comps=(0, 2))
    # ---- arm tube shift (slices along x)
    for side, g in (('L', 1), ('R', 2)):
        if warm[side].sum() > 20:
            P = P + tube_shift(P, warm[side], 0, body, g, 24, half=.04, comps=(1, 2), maxshift=.16)
    # ---- torso z-slice centre
    wt = (1 - np.maximum(warm['L'], warm['R'])) * (1 - np.maximum(wleg['L'], wleg['R']))
    m = (wt > .5) & (np.abs(P[:, 0]) < .3)
    if m.any() and spec.get('torso_z', True):
        ys = np.linspace(P[m][:, 1].min(), P[m][:, 1].max(), 30); bz = []; gz = []
        tm = body.P[(body.grp == 0) & (np.abs(body.P[:, 0]) < .25)]
        for y in ys:
            gs = P[m & (np.abs(P[:, 1] - y) < .04)]; bs = tm[np.abs(tm[:, 1] - y) < .04]
            if len(gs) > 5 and len(bs) > 5: gz.append((gs[:, 2].min() + gs[:, 2].max()) / 2); bz.append((bs[:, 2].min() + bs[:, 2].max()) / 2)
            else: gz.append(np.nan); bz.append(np.nan)
        gz = np.array(gz); bz = np.array(bz); ok = ~np.isnan(gz); d = np.interp(ys, ys[ok], (bz - gz)[ok])
        d = np.convolve(np.pad(d, 2, mode='edge'), np.ones(5) / 5, 'valid'); d = np.clip(d, -.1, .1)
        P[:, 2] += np.interp(P[:, 1], ys, d) * wt
    # ---- group + wrap
    grp = np.zeros(n, int); grp[wleg['L'] > .5] = 3; grp[wleg['R'] > .5] = 4; grp[warm['L'] > .25] = 1; grp[warm['R'] > .25] = 2
    cap = np.full(n, spec['cap'][0]); cap[np.isin(grp, [1, 2])] = spec['cap'][1]; cap[np.isin(grp, [3, 4])] = spec['cap'][2]
    if spec.get('free_below') is not None:   # skirts: no slimming cap below the hip line
        cap[(yv < spec['free_below'])] = 9
    mg = np.full(n, spec['margin']); 
    nb = spec.get('nowrap_below')
    Pw = wrap(P, F, grp, body, mg, cap, it=3, weld=weld)
    if nb is not None:   # hems that hang near the feet: keep the garment's own shape there (blend out of the wrap)
        k = ss((nb - P[:, 1]) / .08)[:, None]; Pw = Pw * (1 - k) + P * k
    P = Pw
    # layer ordering: every outer piece sits a few mm clear of the inner ones (no z-fighting, no skin or lining poking through)
    for inner, outer in spec.get('layers', []):
        ii = np.concatenate([np.arange(offs[i], offs[i + 1]) for i in inner]); oo = np.concatenate([np.arange(offs[i], offs[i + 1]) for i in outer])
        Fi = np.concatenate([F[(F >= offs[i]).all(1) & (F < offs[i + 1]).all(1)] for i in inner])
        N = smooth_normals(P, F); c = P[Fi].mean(1); cn = N[Fi].mean(1)
        SP = np.concatenate([P[ii], c]); SN = np.concatenate([N[ii], cn]); d0, j0 = body.alltree.query(SP); out = ((SP - body.SP[j0]) * body.SN[j0]).sum(1)
        # make inner normals point away from the body
        flip = (SN * (SP - body.SP[j0])).sum(1) < 0; SN[flip] *= -1
        tr = cKDTree(SP); gap = spec.get('gap', .007)
        for _ in range(2):
            d, j = tr.query(P[oo]); sd = ((P[oo] - SP[j]) * SN[j]).sum(1); near = d < .05
            push = np.where(near & (sd < gap), gap - sd, 0)
            Dp = np.zeros_like(P); Dp[oo] = SN[j] * push[:, None]; nu = weld.max() + 1; cnt = np.bincount(weld, minlength=nu); Du = np.stack([np.bincount(weld, weights=Dp[:, k], minlength=nu) for k in range(3)], 1) / np.maximum(cnt, 1)[:, None]; P += Du[weld]
    return P, F, grp, offs
def to_prims(parts, P, F, grp, offs, body, names, spec):
    out = []; jj, ww = transfer_weights(P, grp, body)
    for i, p in enumerate(parts):
        a, b = offs[i], offs[i + 1]; Fi = F[(F >= a).all(1) & (F < b).all(1)] - a; Pi = P[a:b]
        out.append(dict(mat=names[i], pos=Pi, nrm=smooth_normals(Pi, Fi), uv=p['uv'], jj=jj[a:b], ww=ww[a:b], ix=Fi.reshape(-1), srctex=None, tex_img=p['tex']))
    return out
