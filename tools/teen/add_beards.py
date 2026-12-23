"""Facial-hair shells for the six male packs. For every Face{n}_Skin a thin shell hugging the jaw, cheeks and upper lip is cut out
(hole left for the mouth), pushed a few millimetres off the skin and given a procedural cut-out hair texture.
Beard_<face>_1 = stubble, _2 = full beard, _3.._11 = goatee, royal, circle, mutton chops, chin strap, chevron, moustache, balbo, anchor.  usage: python3 add_beards.py"""
import os, re, sys, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from build_bases import read_pack, assemble, smooth_normals
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
MALE = ['boy', 'dragon', 'beauty', 'lad', 'nin', 'blen']
def ss(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def tex_stubble(seed=3):
    r = np.random.RandomState(seed); n = r.rand(128, 128); a = gaussian_filter(n, .85, mode='wrap'); a = (a - a.min()) / (a.max() - a.min())
    thr = np.quantile(a, .50); al = (a > thr).astype(float); al = gaussian_filter(al, .5, mode='wrap')
    lum = .22 + .16 * gaussian_filter(r.rand(128, 128), 1.0, mode='wrap')
    im = np.zeros((128, 128, 4), np.uint8); im[..., :3] = (lum * 255)[..., None]; im[..., 3] = np.clip(al * 255, 0, 255); return Image.fromarray(im)
def tex_beard(seed=5):
    r = np.random.RandomState(seed); n = r.rand(128, 128)
    st = gaussian_filter(n, (3.2, .8), mode='wrap'); st = (st - st.min()) / (st.max() - st.min())       # strands run down the face (v)
    al = np.clip((st - .22) * 5.5 + .15, 0, 1); al = gaussian_filter(al, .45, mode='wrap')
    lum = .30 + .30 * gaussian_filter(r.rand(128, 128), (2.4, .7), mode='wrap')
    im = np.zeros((128, 128, 4), np.uint8); im[..., :3] = (lum * 255)[..., None]; im[..., 3] = np.clip(al * 255, 0, 255); return Image.fromarray(im)
def outn(P, F):
    """Smooth normals that really point out of the head (three of the six faces are wound the other way)."""
    N = smooth_normals(P, F)
    return -N if np.mean(np.einsum('ij,ij->i', N, P - np.array([0, 1.72, 0]))) < 0 else N
def anat(face, mouth):
    """Landmarks of one face, measured from its own mesh: lip slit, lower-lip edge, nose underside, chin, mouth half-width."""
    P = face['pos']; mc = mouth['pos']
    my = (mc[:, 1].min() + mc[:, 1].max()) / 2; mx = (mc[:, 0].min() + mc[:, 0].max()) / 2; mw = (mc[:, 0].max() - mc[:, 0].min()) / 2
    c = P[np.abs(P[:, 0]) < .012]; tip = c[c[:, 2].argmax()]
    return dict(mx=mx, mw=mw, sl=my - .0035, nb=tip[1] - .012, chin=P[:, 1].min())
def subdiv(P, F):
    """One level of midpoint subdivision (positions only) so the thin beard shapes get clean edges."""
    E = {}; Pl = [P]; n = len(P); G = []
    def mid(a, b):
        nonlocal n
        k = (a, b) if a < b else (b, a)
        if k not in E: E[k] = n; n += 1; Pl.append(((P[a] + P[b]) / 2)[None])
        return E[k]
    for a, b, c in F:
        ab, bc, ca = mid(a, b), mid(b, c), mid(c, a); G += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
    return np.concatenate(Pl), np.array(G)
def shell(face, mouth, stage):
    """Stage 1 stubble, stage 2 full beard: jaw and cheeks, the lips left bare, nothing on the ears or up at the nose."""
    P, F = subdiv(face['pos'], face['ix'].reshape(-1, 3)); N = outn(P, F); x, y, z = P[:, 0], P[:, 1], P[:, 2]
    A = anat(face, mouth); sl, nb, chin, mx, mw = A['sl'], A['nb'], A['chin'], A['mx'], A['mw']
    lip_y = sl + (.0125 if stage == 2 else .010); cheek_y = sl + (.031 if stage == 2 else .025)
    yu = lip_y + (cheek_y - lip_y) * ss((np.abs(x - mx) - mw * 1.3) / .03); yu = np.minimum(yu, nb - .001 + (yu - lip_y) * 0)
    yu = np.where(np.abs(x - mx) < mw * 1.3, np.minimum(yu, nb - .002), yu)
    w = ss((yu - y) / .012) * ss((z - .052) / .016)
    e = ((x - mx) / (mw * 1.06)) ** 2 + ((y - sl) / .0085) ** 2; w *= ss((e - 1) / .25)
    w *= ss((.1 - np.abs(x)) / .02 + .5) if stage == 1 else 1
    off = (.0028 if stage == 1 else .0062) * ss(w / .55) - .0035 * (1 - ss(w / .3))
    Q = P + N * off[:, None]
    if stage == 2:
        low = ss((chin + .03 - y) / .03) * w; Q[:, 1] -= .008 * low; Q[:, 2] += .004 * low
    return finish(face, F, P, Q, w)
def finish(face, F, P, Q, w):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    keep = (w[F] > .03).any(1); Fk = F[keep]; used = np.unique(Fk); mp = -np.ones(len(P), int); mp[used] = np.arange(len(used))
    Pk = Q[used]; Fn = mp[Fk]
    uv = np.stack([x[used] * 15 + z[used] * 4, y[used] * 15 + x[used] * 3], 1).astype(np.float32)
    d, i = cKDTree(face['pos']).query(P[used]); jj = face['jj'][i]; ww = face['ww'][i]
    return dict(pos=Pk, nrm=smooth_normals(Pk, Fn), uv=uv, jj=jj, ww=ww, ix=Fn.reshape(-1))

STYLES = ['full', 'goatee', 'royal', 'circle', 'mutton', 'strap', 'chevron', 'mustache', 'balbo', 'anchor']        # prim index = 2 + position
def band(v, lo, hi, soft=.0025): return ss((v - lo) / soft) * ss((hi - v) / soft)
def style_shell(face, mouth, style):
    """Beard_<face>_<2+i>: the ten classic men's styles. Moustaches sit on the upper lip under the nose, chin hair under the lower lip,
    sideburns in front of the ear, a chin strap along the jaw - never on the ears, nose or lips."""
    if style == 'full': return None
    P, F = subdiv(face['pos'], face['ix'].reshape(-1, 3)); N = outn(P, F); x, y, z = P[:, 0], P[:, 1], P[:, 2]
    if style in ('mustache', 'royal', 'anchor', 'chevron'): P, F = subdiv(P, F); N = outn(P, F); x, y, z = P[:, 0], P[:, 1], P[:, 2]      # the small shapes get a second level so their edges are clean
    A = anat(face, mouth); sl, nb, chin, mx, mw = A['sl'], A['nb'], A['chin'], A['mx'], A['mw']
    ul = min(sl + .0085, nb - .0085); lb = sl - .0085; mt = nb - .0015; u = x - mx; au = np.abs(u); lowy = chin - .012      # upper-lip top, lower-lip edge, moustache ceiling
    ys = np.linspace(chin + .005, 1.715, 16); fr = z > .05; ed = np.array([np.abs(x[fr & (np.abs(y - v) < .004)]).max() if (fr & (np.abs(y - v) < .004)).any() else .09 for v in ys]); edge = np.interp(y, ys, ed)
    def mus(hw, lo=None, hi=None, soft=.005): return band(y, ul if lo is None else lo, mt if hi is None else hi, .0025) * band(au, -1, hw, soft)
    def chinp(hw, top=None): return band(y, lowy, lb + .001 if top is None else top, .0025) * band(au, -1, hw, .005) * ss((z - .09) / .02)      # front of the chin only, never the underside
    tt = np.clip((y - chin) / max(lb - chin, .01), 0, 1)
    zf = ss((z - .06) / .02); ext = True
    if style == 'goatee': w = chinp(mw * .95) * zf
    elif style == 'royal': w = np.maximum(mus(mw * 1.75, hi=ul + .0075), chinp(mw * .36)) * zf
    elif style == 'circle': w = np.maximum(np.maximum(mus(mw * 1.25), chinp(mw * 1.3)), band(au, mw * 1.0, mw * 1.35, .003) * band(y, lb, ul + .001, .003)) * zf
    elif style == 'mutton': w = band(np.abs(x), .05, .1, .006) * band(z, .052, .084 + .03 * ss((1.715 - y) / .05), .008) * band(y, 1.662, 1.752, .008); ext = False
    elif style == 'strap':
        # jawline curve: per height the outermost point of the face in front of the ear; the strap is a narrow ribbon along it, joined across the chin
        P0 = face['pos']; yy = np.linspace(chin + .004, 1.714, 30); J = []
        for v in yy:
            q = P0[(np.abs(P0[:, 1] - v) < .004) & (P0[:, 2] > .06)]
            J.append((np.abs(q[:, 0]).max(), q[np.abs(q[:, 0]).argmax(), 2]) if len(q) else (0, .1))
        J = np.array(J); xe = np.interp(y, yy, gaussian_filter(J[:, 0], 1.2)); ze = np.interp(y, yy, gaussian_filter(J[:, 1], 1.2))
        d = np.hypot(np.abs(x) - xe, z - ze)
        w = np.maximum(band(d, -1, .0085, .004) * band(y, lowy, 1.712, .006) * ss((np.abs(x) - .02) / .012) * ss((z - .06) / .012), band(y, lowy, chin + .016, .004) * band(au, -1, .045, .006) * zf)
    elif style == 'chevron': w = np.maximum(mus(mw * 1.6, lo=sl + .004), band(au, mw * .95, mw * 1.5, .004) * band(y, lb - .003, ul, .003)) * zf; ext = False
    elif style == 'mustache': w = mus(mw * 1.2) * zf; ext = False
    elif style == 'balbo': w = np.maximum(mus(mw * 1.5, hi=ul + .0085), chinp(mw * 1.3, lb - .001)) * zf
    elif style == 'anchor': w = np.maximum(np.maximum(mus(mw * 1.35, hi=ul + .0075), chinp(mw * (.15 + .55 * tt))), band(au, mw * 1.05, mw * 1.3, .0025) * band(y, lb - .010, ul, .003) * ss((z - .09) / .02)) * zf
    else: raise ValueError(style)
    if style == 'anchor': ext = False
    e = (u / (mw * 1.06)) ** 2 + ((y - sl) / .0075) ** 2; w = w * ss((e - 1) / .25)
    w = np.clip(w, 0, 1); off = .0062 * ss(w / .55) - .0035 * (1 - ss(w / .3)); Q = P + N * off[:, None]
    if ext: low = ss((chin + .03 - y) / .03) * w; Q[:, 1] -= .007 * low; Q[:, 2] += .004 * low
    return finish(face, F, P, Q, w)
def main():
    t1, t2 = tex_stubble(), tex_beard()
    for key in MALE:
        d = os.path.join(ROOT, key); prims, wp, tx = read_pack(d, key)
        prims = [p for p in prims if not p['mat'].startswith('Beard_')]; info0 = json.load(open(os.path.join(d, key + '.info.json')))
        tx = dict(tx); tx['beard1'] = t1; tx['beard2'] = t2; new = []
        for f in range(6):
            fs = [p for p in prims if p['mat'] == 'Face%d_Skin' % f][0]; mm = [p for p in prims if p['mat'] == 'Face%d_Mouth' % f]
            if mm: mo = mm[0]
            else:                                    # Face2 paints its mouth into the skin texture: use the mean mouth of the other faces
                allm = [p['pos'] for p in prims if re.match(r'Face\d_Mouth$', p['mat'])]; lo = np.mean([m.min(0) for m in allm], 0); hi = np.mean([m.max(0) for m in allm], 0); mo = dict(pos=np.array([lo, hi]))
            for st in (1, 2):
                s = shell(fs, mo, st); s['mat'] = 'Beard_%d_%d' % (f, st); s['srctex'] = 'beard%d' % st; new.append(s)
            for i, nm in enumerate(STYLES):
                if nm == 'full': continue
                s = style_shell(fs, mo, nm); s['mat'] = 'Beard_%d_%d' % (f, 2 + i); s['srctex'] = 'beard2'; new.append(s)
        assemble(key, [(p, tx) for p in prims + new], wp, d)
        inf = json.load(open(os.path.join(d, key + '.info.json'))); inf['bodyHeight'] = info0['bodyHeight']; json.dump(inf, open(os.path.join(d, key + '.info.json'), 'w'), indent=1)
        print(key, [(p['mat'], len(p['pos'])) for p in new[:2]])
if __name__ == '__main__': main()
