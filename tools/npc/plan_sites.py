"""Plan where the Shiganshina civilians live, work, shop, sit and play, from the real district data (data/district.json + assets/district.bin).
Reads the engine's own 1 m collision grid (the same one the game collides the player and the camera against), the 2676 house positions and the
market / crate / cart / tree instances. Everything chosen is reachable from the player's start (one connected walkable region) and keeps a
>= 2 m free lane around anything added, so NPC props never close a street.  Output: data/story/crowd_sites.json  (+ an optional debug map).
usage: python3 tools/npc/plan_sites.py <repo root> [debug.png]"""
import sys, os, json, zlib, base64, math
import numpy as np
from scipy import ndimage as ndi

REPO = sys.argv[1]; DBG = sys.argv[2] if len(sys.argv) > 2 else None
rng = np.random.default_rng(1536)
d = json.load(open(os.path.join(REPO, 'data/district.json')))
raw = open(os.path.join(REPO, 'assets/district.bin'), 'rb').read()
buf = raw if len(raw) == d['vbytes'] + d['ibytes'] + d['nInst'] * 64 else zlib.decompress(raw)
inst = np.frombuffer(buf[d['vbytes'] + d['ibytes']:], '<f4')
c = d['collide']; X0, Z0, W, Hh = c['rect']; N = c['n']; CS = W / N
bits = np.unpackbits(np.frombuffer(base64.b64decode(c['bits']), np.uint8), bitorder='big')[:N * N].reshape(N, N)   # [row=z, col=x], 1 = blocked
free = bits == 0
free2 = ndi.binary_erosion(free, structure=np.ones((3, 3)))          # 1 m clearance all around (what an NPC body needs)
lab, nl = ndi.label(free2, structure=np.ones((3, 3)))
st = json.load(open(os.path.join(REPO, 'data/story/world.json')))['start']; sx, sz = st['x'], st['z']      # the story starts in the big northern quarter
def cell(x, z): return int((z - Z0) / CS), int((x - X0) / CS)
def pos(r, cc): return X0 + (cc + .5) * CS, Z0 + (r + .5) * CS
r0, c0 = cell(sx, sz)
if not free2[r0, c0]:                                                # nearest free cell to the spawn
    dd, (rr, cc) = ndi.distance_transform_edt(~free2, return_indices=True); r0, c0 = rr[r0, c0], cc[r0, c0]
MAIN = lab[r0, c0]; main = lab == MAIN
dt = ndi.distance_transform_edt(main) * CS
print('walkable cells', int(free.sum()), 'clear', int(free2.sum()), 'main region', int(main.sum()))
idx_r, idx_c = ndi.distance_transform_edt(~main, return_indices=True)[1]
def snap(x, z, maxd=9.0):
    r, cc = cell(x, z); r = min(max(r, 0), N - 1); cc = min(max(cc, 0), N - 1)
    rr, c2 = idx_r[r, cc], idx_c[r, cc]; px, pz = pos(rr, c2)
    return (px, pz) if math.hypot(px - x, pz - z) <= maxd else None
def clear_at(x, z): r, cc = cell(x, z); return dt[r, cc] if 0 <= r < N and 0 <= cc < N else 0
inside = lambda x, z: math.hypot(x, z + 100) < 330

def instances(prefix):
    out = []
    for dr in d['draws']:
        if dr['g'] == prefix:
            for ch in dr['chunks']:
                for k in range(ch['n']):
                    o = (ch['o'] + k) * 16; m = inst[o:o + 12].reshape(3, 4); out.append((float(m[0, 3]), float(m[2, 3]), float(m[1, 3]), float(m[0, 0]), float(m[2, 0])))
    return out
taken = []                                                           # every prop we add: (x, z, radius)
def ok_spot(x, z, rad, lane=2.2):
    if clear_at(x, z) < rad + lane * .5 + .5: return False
    return all(math.hypot(x - a, z - b) > rad + r + .6 for a, b, r in taken)

sites = {'stalls': [], 'homes': [], 'plazas': [], 'benches': [], 'tables': [], 'hauls': [], 'shops': [], 'farms': [], 'trees': [], 'patrol': [], 'wells': [], 'spawn': [sx, sz]}
# ---- market stalls: the counter sits on the stall's local +X side, the stall keeper stands behind it (-X), customers come from +X
for (x, z, y, ax, az) in instances('mk_stall_1'):
    L = math.hypot(ax, az); ax, az = ax / L, az / L
    m = (x - ax * .6, z - az * .6); cu = (x + ax * 2.3, z + az * 2.3); s = snap(*cu, 4.0)
    sites['stalls'].append({'x': round(x, 2), 'z': round(z, 2), 'y': round(y, 2), 'yaw': round(math.atan2(ax, az), 3), 'm': [round(m[0], 2), round(m[1], 2)], 'c': [round(cu[0], 2), round(cu[1], 2)], 'cn': [round(s[0], 2), round(s[1], 2)] if s else None})
    taken.append((x, z, 2.2))
sites['stalls'] = [s for s in sites['stalls'] if s['cn']]
# ---- plazas: local peaks of clearance
dtm = np.where(main, dt, 0); peaks = []
mx = ndi.maximum_filter(dtm, size=int(14 / CS))
pr, pc = np.where((dtm == mx) & (dtm >= 5.0))
cand = sorted(((dtm[r, cc], r, cc) for r, cc in zip(pr, pc)), reverse=True)
for v, r, cc in cand:
    x, z = pos(r, cc)
    if inside(x, z) and all(math.hypot(x - p['x'], z - p['z']) > 38 for p in peaks): peaks.append({'x': round(x, 1), 'z': round(z, 1), 'r': round(float(v), 1)})
    if len(peaks) >= 26: break
sites['plazas'] = peaks
# ---- benches and tables around the plazas (edges of the open space, facing the middle; >= 2 lanes left free)
for p in peaks:
    n_b = 0
    for k in range(12):
        a = rng.uniform(0, 6.283); rad = max(2.6, p['r'] - 3.2)
        x, z = p['x'] + math.cos(a) * rad, p['z'] + math.sin(a) * rad
        if p['r'] >= 5.5 and ok_spot(x, z, 1.1, 2.4) and n_b < 3:
            yaw = math.atan2(p['x'] - x, p['z'] - z)               # the sitter looks at the middle of the plaza
            sites['benches'].append({'x': round(x, 2), 'z': round(z, 2), 'yaw': round(yaw, 3), 'p': len(sites['plazas']) and peaks.index(p)}); taken.append((x, z, 1.1)); n_b += 1
    if p['r'] >= 7.0:
        for k in range(14):
            a = rng.uniform(0, 6.283); rad = p['r'] * .35
            x, z = p['x'] + math.cos(a) * rad, p['z'] + math.sin(a) * rad
            if ok_spot(x, z, 1.9, 2.6):
                sites['tables'].append({'x': round(x, 2), 'z': round(z, 2), 'yaw': round(rng.uniform(0, 3.14), 3), 'p': peaks.index(p)}); taken.append((x, z, 1.9)); break
# ---- shops of the craftsmen: workbench + anvil pair at the edge of a plaza
for p in peaks[:16]:
    for k in range(30):
        a = rng.uniform(0, 6.283); rad = p['r'] * .6
        x, z = p['x'] + math.cos(a) * rad, p['z'] + math.sin(a) * rad
        if ok_spot(x, z, 1.3, 2.4):
            yaw = math.atan2(p['x'] - x, p['z'] - z); sites['shops'].append({'x': round(x, 2), 'z': round(z, 2), 'yaw': round(yaw, 3), 'p': peaks.index(p)}); taken.append((x, z, 1.4)); break
# ---- farm plots on the roomiest open ground away from dense houses
hl = np.array([[h[0], h[1]] for h in d['houseList']])
def houses_near(x, z, r): return int((np.hypot(hl[:, 0] - x, hl[:, 1] - z) < r).sum())
fc = sorted(((p['r'] - .08 * houses_near(p['x'], p['z'], 35), i) for i, p in enumerate(peaks) if p['r'] >= 8), reverse=True)
for sc_, i in fc[:4]:
    p = peaks[i]
    for k in range(40):
        a = rng.uniform(0, 6.283); rad = rng.uniform(1.0, max(1.2, p['r'] * .45))
        x, z = p['x'] + math.cos(a) * rad, p['z'] + math.sin(a) * rad
        if ok_spot(x, z, 2.6, 2.6):
            sites['farms'].append({'x': round(x, 2), 'z': round(z, 2), 'yaw': round(rng.choice([0, 1.5708]), 3), 'p': i}); taken.append((x, z, 2.7)); break
# ---- hauling: existing crate stacks / sacks / carts of the district are the loading points
crates = [(x, z) for (x, z, y, a, b) in instances('prop_crates') if inside(x, z)] + [(x, z) for (x, z, y, a, b) in instances('prop_cart') if inside(x, z)] + [(x, z) for (x, z, y, a, b) in instances('prop_barrels')[::3] if inside(x, z)] + [(x, z) for (x, z, y, a, b) in instances('prop_sacks')[::2] if inside(x, z)]
pts = []
for x, z in crates:
    s = snap(x, z, 6.0)
    if s and clear_at(*s) >= 0.9: pts.append((x, z, s))
print('haul points', len(pts))
rng.shuffle(pts); used = set()
for i, (x, z, s) in enumerate(pts):
    if i in used: continue
    best = None
    for j, (x2, z2, s2) in enumerate(pts):
        if j == i or j in used: continue
        dd = math.hypot(x - x2, z - z2)
        if 14 < dd < 80 and (best is None or abs(dd - 40) < abs(best[1] - 40)): best = (j, dd)
    if best:
        used.add(i); used.add(best[0]); sites['hauls'].append({'a': [round(x, 1), round(z, 1)], 'an': [round(s[0], 1), round(s[1], 1)], 'b': [round(pts[best[0]][0], 1), round(pts[best[0]][1], 1)], 'bn': [round(pts[best[0]][2][0], 1), round(pts[best[0]][2][1], 1)]})
    if len(sites['hauls']) >= 16: break
# ---- trees to chop and wells
for x, z, y, a, b in instances('tree_leaf'):
    s = snap(x, z, 5.0)
    if s and inside(x, z) and clear_at(*s) >= 1.0: sites['trees'].append({'x': round(x, 1), 'z': round(z, 1), 'n': [round(s[0], 1), round(s[1], 1)]})
for x, z, y, a, b in instances('mk_well_0'):
    s = snap(x, z, 5.0)
    if s: sites['wells'].append({'x': round(x, 1), 'z': round(z, 1), 'n': [round(s[0], 1), round(s[1], 1)]})
# ---- homes: a door spot (free cell next to the house) for a spread of the houses reachable from the start
cellh = {}
for (x, z, rot, tp) in d['houseList']:
    if not inside(x, z): continue
    s = snap(x, z, 8.0)
    if not s or clear_at(*s) < 1.0: continue
    key = (int(x // 22), int(z // 22)); cellh.setdefault(key, []).append((x, z, s, rot))
for key, lst in cellh.items():
    for (x, z, s, rot) in lst[:4]: sites['homes'].append({'x': round(x, 1), 'z': round(z, 1), 'd': [round(s[0], 1), round(s[1], 1)]})
# ---- guard patrols: loops through the big plazas nearest the start, and one wide loop
near = sorted(peaks, key=lambda p: math.hypot(p['x'] - sx, p['z'] - sz))[:9]
cx = sum(p['x'] for p in near) / len(near); cz = sum(p['z'] for p in near) / len(near)
near.sort(key=lambda p: math.atan2(p['z'] - cz, p['x'] - cx)); sites['patrol'].append([[p['x'], p['z']] for p in near])
far = sorted(peaks, key=lambda p: -math.hypot(p['x'] - cx, p['z'] - cz))[:8]; far.sort(key=lambda p: math.atan2(p['z'] - cz, p['x'] - cx)); sites['patrol'].append([[p['x'], p['z']] for p in far])
sites['meta'] = {'cell': CS, 'region': MAIN.item(), 'counts': {k: len(v) for k, v in sites.items() if isinstance(v, list)}}
json.dump(sites, open(os.path.join(REPO, 'data/story/crowd_sites.json'), 'w'), separators=(',', ':'))
print(sites['meta']['counts'], os.path.getsize(os.path.join(REPO, 'data/story/crowd_sites.json')) // 1024, 'KiB')
if DBG:
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (N, N), (20, 20, 24)); a = np.array(im)
    a[free] = (60, 60, 70); a[main] = (110, 110, 120); a[bits == 1] = (25, 25, 30); im = Image.fromarray(a); g = ImageDraw.Draw(im)
    def P(x, z): r, cc = cell(x, z); return cc, r
    for k, col in (('stalls', (255, 160, 0)), ('benches', (0, 220, 255)), ('tables', (0, 255, 120)), ('shops', (255, 80, 255)), ('farms', (80, 255, 80)), ('trees', (20, 160, 20)), ('wells', (80, 80, 255)), ('homes', (255, 255, 255))):
        for s in sites[k]:
            x, y = P(s['x'], s['z']); g.ellipse((x - 2, y - 2, x + 2, y + 2), fill=col)
    for p in peaks: x, y = P(p['x'], p['z']); g.ellipse((x - 3, y - 3, x + 3, y + 3), outline=(255, 255, 0))
    for h in sites['hauls']: g.line((*P(*h['an']), *P(*h['bn'])), fill=(255, 0, 0))
    for pt in sites['patrol']: g.line([P(*q) for q in pt + [pt[0]]], fill=(255, 120, 120))
    im.crop((100, 80, 680, 560)).resize((1160, 960)).save(DBG)
