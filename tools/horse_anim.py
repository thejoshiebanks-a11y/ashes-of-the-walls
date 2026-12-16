#!/usr/bin/env python3
"""Bake the horse glb's own animation clips for the game (v0.9.67).
   python3 tools/horse_anim.py horse.glb --out assets/horse_anim.bin --index data/horse_clips.json
Every clip is resampled at FPS and stored per joint as a unit quaternion (int16) plus translation only for the joints that move.
The joint order is the converter's (all 100 joints, same order as the model's meta.names), so the player can compose each frame's local matrices directly."""
import sys, os, json, zlib, argparse
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gltf_reader import GLTF
ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('--out', required=True); ap.add_argument('--index', required=True); ap.add_argument('--fps', type=float, default=24)
ap.add_argument('--unit', type=float, default=0.01); ap.add_argument('--keep', default='')
a = ap.parse_args()
g = GLTF(a.src); j = g.j
skin = j['skins'][0]; joints = skin['joints']; J = len(joints); nidx = {n: i for i, n in enumerate(joints)}
NAMES = {'1 Ilde': 'idle1', '2 Ilde': 'idle2', '3 Ilde': 'idle3', '4 Attack_1': 'kick', '6 Eat': 'eat', 'Buck_1': 'buck', 'Gallop': 'gallop', 'Gallop_L': 'gallop_l', 'Gallop_R': 'gallop_r', 'Jump': 'jump', 'Jump_Land': 'jump_land', 'Jump_Run': 'jump_run', 'Run_Stop': 'run_stop', 'Swim': 'swim', 'Swim_L': 'swim_l', 'Swim_R': 'swim_r', 'Walk': 'walk', 'Walk_L': 'walk_l', 'Walk_R': 'walk_r', 'Death': 'death'}
rest_t = np.zeros((J, 3)); rest_q = np.zeros((J, 4))
for i, n in enumerate(joints):
    nd = j['nodes'][n]; rest_t[i] = nd.get('translation', [0, 0, 0]); rest_q[i] = nd.get('rotation', [0, 0, 0, 1])
def slerp(q0, q1, t):
    d = np.dot(q0, q1)
    if d < 0: q1 = -q1; d = -d
    if d > .9995: r = q0 + t * (q1 - q0); return r / np.linalg.norm(r)
    th = np.arccos(d); return (np.sin((1 - t) * th) * q0 + np.sin(t * th) * q1) / np.sin(th)
def sample(ch, t, dim, rot):
    s = ch['s']; ti = ch['t']
    if t <= ti[0]: return s[0]
    if t >= ti[-1]: return s[-1]
    k = int(np.searchsorted(ti, t, 'right') - 1); u = (t - ti[k]) / (ti[k + 1] - ti[k])
    return slerp(s[k], s[k + 1], u) if rot else s[k] + (s[k + 1] - s[k]) * u
clips = []; blobs = []; index = {}; maxs = 0
for an in j['animations']:
    nm = an['name'].split('|')[-1]
    if nm not in NAMES: continue
    ch = {}; dur = 0
    for c in an['channels']:
        n = c['target']['node']
        if n not in nidx: continue
        s = an['samplers'][c['sampler']]; t = g.accessor(s['input']).reshape(-1); v = g.accessor(s['output']); dur = max(dur, float(t[-1]))
        ch[(nidx[n], c['target']['path'])] = {'t': t, 's': v}
        if c['target']['path'] == 'scale': maxs = max(maxs, float(np.abs(v - 1).max()))
    dur = max(dur, 1e-3); nf = max(2, int(round(dur * a.fps)) + 1)
    Q = np.zeros((nf, J, 4)); T = np.zeros((nf, J, 3))
    for f in range(nf):
        t = min(dur, f / a.fps)
        for i in range(J):
            c = ch.get((i, 'rotation')); Q[f, i] = sample(c, t, 4, True) if c else rest_q[i]
            c = ch.get((i, 'translation')); T[f, i] = sample(c, t, 3, False) if c else rest_t[i]
    mv = [i for i in range(J) if np.abs(T[:, i] - rest_t[i]).max() * a.unit > 1e-4]
    qb = np.round(np.clip(Q, -1, 1) * 32767).astype('<i2').tobytes(); tb = (T[:, mv] * a.unit).astype('<f4').tobytes()
    index[NAMES[nm]] = {'frames': nf, 'dur': dur, 'tj': mv, 'qo': sum(len(b) for b in blobs), 'to': sum(len(b) for b in blobs) + len(qb)}
    blobs += [qb, tb]
rt = (rest_t * a.unit).astype('<f4').tolist(); rq = rest_q.tolist()
open(a.out, 'wb').write(zlib.compress(b''.join(blobs), 9))
json.dump({'J': J, 'fps': a.fps, 'clips': index, 'restT': [[round(x, 6) for x in r] for r in rt], 'restQ': [[round(x, 6) for x in r] for r in rq], 'unit': a.unit}, open(a.index, 'w'), separators=(',', ':'))
print('clips', len(index), 'bytes', os.path.getsize(a.out), 'max scale dev', round(maxs, 4), {k: (v['frames'], len(v['tj'])) for k, v in index.items()})
