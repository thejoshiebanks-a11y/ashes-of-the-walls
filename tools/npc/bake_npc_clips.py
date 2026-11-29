"""Bake the civilian activity clips of three CC0 animation packs into the game's direction-clip format.
Sources (all share one 65-bone UE-style humanoid: pelvis, spine_01..03, neck_01, Head, clavicle/upperarm/lowerarm/hand, thigh/calf/foot):
  * Quaternius Universal Animation Library (UAL1_Standard.glb, 43 clips in one file)
  * 3D Valley "NPC and character animations" (one clip per glb)
  * KinemIQ Free Animations CC0 (one clip per glb, skeleton nodes without a skin)
The game stores a clip as bone-pair directions in the pelvis frame + the pelvis quaternion + the pelvis height ratio (see tools/add_glb_clips.py), so a clip
drives any rig with the same bone pairs at that rig's own proportions: no limb is stretched and no foot is dragged by a different leg length.
Output: assets/npc_anims.bin (zlib int16, same layout as the game's anims.bin) and data/npc_clips.json (offsets, frame counts, natural walking speed, loop flag).
usage: python3 tools/npc/bake_npc_clips.py <root with the unzipped packs> <repo root>"""
import sys, os, json, zlib
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from gltf_reader import GLTF

SRC, REPO = sys.argv[1], sys.argv[2]
UE2BIP = {'pelvis': 'Pelvis', 'spine_01': 'Spine', 'spine_02': 'Spine1', 'spine_03': 'Spine2', 'neck_01': 'Neck', 'Head': 'Head',
          'clavicle_l': 'L Clavicle', 'upperarm_l': 'L UpperArm', 'lowerarm_l': 'L Forearm', 'hand_l': 'L Hand', 'thigh_l': 'L Thigh', 'calf_l': 'L Calf', 'foot_l': 'L Foot',
          'clavicle_r': 'R Clavicle', 'upperarm_r': 'R UpperArm', 'lowerarm_r': 'R Forearm', 'hand_r': 'R Hand', 'thigh_r': 'R Thigh', 'calf_r': 'R Calf', 'foot_r': 'R Foot'}
BIP2UE = {'Bip001 ' + v: k for k, v in UE2BIP.items()}
PAIRS = json.load(open(os.path.join(REPO, 'data/models.json')))['anims']['meta']['pairs']

P_UAL = os.path.join(SRC, 'f98ea1bc-Universal_Animation_LibraryStandard/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb')
D_NPC = os.path.join(SRC, '13353e65-NPC_and_character_animations/NPC and character animations')
D_KIN = os.path.join(SRC, '5c602e05-KinemIQ_Free_Animations_CC0_GLB/GLB')
# name in the game -> (file, clip in file or None, loop)
CLIPS = {
 # Quaternius UAL
 'N:idle': (P_UAL, 'Idle_Loop', 1), 'N:idle_talk': (P_UAL, 'Idle_Talking_Loop', 1), 'N:walk': (P_UAL, 'Walk_Loop', 1), 'N:walk_formal': (P_UAL, 'Walk_Formal_Loop', 1),
 'N:jog': (P_UAL, 'Jog_Fwd_Loop', 1), 'N:sprint': (P_UAL, 'Sprint_Loop', 1), 'N:sit': (P_UAL, 'Sitting_Idle_Loop', 1), 'N:sit_talk': (P_UAL, 'Sitting_Talking_Loop', 1),
 'N:sit_enter': (P_UAL, 'Sitting_Enter', 0), 'N:sit_exit': (P_UAL, 'Sitting_Exit', 0), 'N:interact': (P_UAL, 'Interact', 0), 'N:pickup_table': (P_UAL, 'PickUp_Table', 0),
 'N:push_loop': (P_UAL, 'Push_Loop', 1), 'N:kneel_fix': (P_UAL, 'Fixing_Kneeling', 1), 'N:crouch': (P_UAL, 'Crouch_Idle_Loop', 1), 'N:dance': (P_UAL, 'Dance_Loop', 1),
 'N:torch_idle': (P_UAL, 'Idle_Torch_Loop', 1), 'N:guard_idle': (P_UAL, 'Sword_Idle', 1),
 # 3D Valley NPC animations
 'N:carry_walk': (os.path.join(D_NPC, 'carry-walk.glb'), None, 1), 'N:chop': (os.path.join(D_NPC, 'chop-tree.glb'), None, 1), 'N:harvest': (os.path.join(D_NPC, 'harvest.glb'), None, 1),
 'N:interact2': (os.path.join(D_NPC, 'interact.glb'), None, 0), 'N:open_chest': (os.path.join(D_NPC, 'open-chest.glb'), None, 0), 'N:pick_up': (os.path.join(D_NPC, 'pick-up.glb'), None, 0),
 'N:plant': (os.path.join(D_NPC, 'plant.glb'), None, 1), 'N:push': (os.path.join(D_NPC, 'push.glb'), None, 1), 'N:repair': (os.path.join(D_NPC, 'repair.glb'), None, 1),
 'N:sit_talk2': (os.path.join(D_NPC, 'sitting-talk.glb'), None, 1), 'N:sit2': (os.path.join(D_NPC, 'sitting.glb'), None, 1), 'N:talk': (os.path.join(D_NPC, 'talk.glb'), None, 1),
 'N:water': (os.path.join(D_NPC, 'water.glb'), None, 1),
 # KinemIQ
 'N:arms_folded': (os.path.join(D_KIN, 'Idle_arms_folded_waiting.glb'), None, 1), 'N:relaxed': (os.path.join(D_KIN, 'Idle_relaxed.glb'), None, 1), 'N:kin_talk': (os.path.join(D_KIN, 'Idle_talking.glb'), None, 1),
 'N:kin_walk': (os.path.join(D_KIN, 'Walk_forwards.glb'), None, 1), 'N:kin_walk_formal': (os.path.join(D_KIN, 'Walk_formal.glb'), None, 1), 'N:kin_carry': (os.path.join(D_KIN, 'Walk_carrying.glb'), None, 1),
 'N:kin_jog': (os.path.join(D_KIN, 'Run_jog_forwards.glb'), None, 1), 'N:kin_run': (os.path.join(D_KIN, 'Run_sprint.glb'), None, 1), 'N:kin_pickup': (os.path.join(D_KIN, 'Action_pick_up_from_a_table.glb'), None, 0),
 'N:kin_sit_down': (os.path.join(D_KIN, 'Action_sit_down.glb'), None, 0), 'N:kin_stand_up': (os.path.join(D_KIN, 'Action_stand_up_from_sitting.glb'), None, 0), 'N:kin_interact': (os.path.join(D_KIN, 'Action_interact.glb'), None, 0),
 'N:kin_crouch': (os.path.join(D_KIN, 'Idle_crouching.glb'), None, 1), 'N:startle': (os.path.join(D_KIN, 'Hit_knockback.glb'), None, 0), 'N:flinch': (os.path.join(D_KIN, 'Hit_to_the_chest.glb'), None, 0),
 'N:kin_dance': (os.path.join(D_KIN, 'Action_dance.glb'), None, 1),
}

def qm(q):
    x, y, z, w = q
    return np.array([[1 - 2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1 - 2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1 - 2*(x*x+y*y)]])
def slerp(a, b, t):
    a = np.asarray(a, float); b = np.asarray(b, float); d = a @ b
    if d < 0: b = -b; d = -d
    if d > 0.9995: r = a + (b - a) * t
    else:
        th = np.arccos(d); r = (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)
    return r / np.linalg.norm(r)
def qfrom(M):
    t = np.trace(M)
    if t > 0: s = np.sqrt(t + 1) * 2; w, x, y, z = s / 4, (M[2, 1] - M[1, 2]) / s, (M[0, 2] - M[2, 0]) / s, (M[1, 0] - M[0, 1]) / s
    elif M[0, 0] > M[1, 1] and M[0, 0] > M[2, 2]: s = np.sqrt(1 + M[0, 0] - M[1, 1] - M[2, 2]) * 2; w, x, y, z = (M[2, 1] - M[1, 2]) / s, s / 4, (M[0, 1] + M[1, 0]) / s, (M[0, 2] + M[2, 0]) / s
    elif M[1, 1] > M[2, 2]: s = np.sqrt(1 + M[1, 1] - M[0, 0] - M[2, 2]) * 2; w, x, y, z = (M[0, 2] - M[2, 0]) / s, (M[0, 1] + M[1, 0]) / s, s / 4, (M[1, 2] + M[2, 1]) / s
    else: s = np.sqrt(1 + M[2, 2] - M[0, 0] - M[1, 1]) * 2; w, x, y, z = (M[1, 0] - M[0, 1]) / s, (M[0, 2] + M[2, 0]) / s, (M[1, 2] + M[2, 1]) / s, s / 4
    q = np.array([w, x, y, z]); q /= np.linalg.norm(q); return q if q[0] >= 0 else -q

class Rig:
    def __init__(self, path):
        self.g = GLTF(path); j = self.g.j; self.nodes = j['nodes']; self.par = self.g.parents()
        self.by = {}
        for i, n in enumerate(self.nodes):
            nm = n.get('name', '')
            if nm in UE2BIP and nm not in self.by: self.by[nm] = i
        miss = [k for k in UE2BIP if k not in self.by]
        if miss: raise SystemExit(path + ': missing bones ' + str(miss))
        self.rest = {}
        w0 = self.worlds({}); R = w0(self.by['pelvis'])[:3, :3]; self.Rrest = R / np.linalg.norm(R, axis=0); self.ypel0 = w0(self.by['pelvis'])[1, 3]
        self.w0 = w0; self.own = (self.Rrest, self.ypel0)
    def trs(self, n, o):
        nd = self.nodes[n]
        if 'matrix' in nd and not any(k in nd for k in ('translation', 'rotation', 'scale')) and not o: return np.array(nd['matrix'], float).reshape(4, 4).T
        t = o.get('t', nd.get('translation', [0, 0, 0])); r = o.get('r', nd.get('rotation', [0, 0, 0, 1])); s = o.get('s', nd.get('scale', [1, 1, 1]))
        M = np.eye(4); M[:3, :3] = qm(r) * np.array(s)[None, :]; M[:3, 3] = t; return M
    def worlds(self, over):
        cache = {}
        def w(n):
            if n in cache: return cache[n]
            M = self.trs(n, over.get(n, {})); cache[n] = (w(self.par[n]) @ M) if n in self.par else M; return cache[n]
        return w

def sample(g, anim, t):
    over = {}
    for ch in anim['channels']:
        s = anim['samplers'][ch['sampler']]; ti = g.accessor(s['input']).reshape(-1); v = g.accessor(s['output'])
        p = ch['target']['path']
        if p == 'weights': continue
        i = int(np.searchsorted(ti, t, side='right') - 1); i = max(0, min(i, len(ti) - 1)); i2 = min(i + 1, len(ti) - 1)
        k = 0 if i2 == i else float(np.clip((t - ti[i]) / (ti[i2] - ti[i]), 0, 1))
        val = slerp(v[i], v[i2], k) if p == 'rotation' else v[i] * (1 - k) + v[i2] * k
        over.setdefault(ch['target']['node'], {})[{'translation': 't', 'rotation': 'r', 'scale': 's'}[p]] = val
    return over

def bake(rig, anim, loop):
    g = rig.g; dur = max(float(g.accessor(s['input']).max()) for s in anim['samplers']); n = max(2, int(round(dur * 30)) + 1)
    D = np.zeros((n, 45), np.float32); Q = np.zeros((n, 4), np.float32); Y = np.zeros(n, np.float32); FZ = np.zeros((n, 2)); FY = np.zeros((n, 2))
    pel = rig.by['pelvis']
    for f in range(n):
        w = rig.worlds(sample(g, anim, min(f / 30, dur))); Rp = w(pel)[:3, :3]; Rp = Rp / np.linalg.norm(Rp, axis=0); qrel = Rp @ rig.Rrest.T
        Q[f] = qfrom(qrel); Y[f] = w(pel)[1, 3] / rig.ypel0
        for pi, (p, c) in enumerate(PAIRS):
            d = w(rig.by[BIP2UE[c]])[:3, 3] - w(rig.by[BIP2UE[p]])[:3, 3]; d = d / (np.linalg.norm(d) + 1e-9); D[f, pi * 3:pi * 3 + 3] = qrel.T @ d
        pp = w(pel)[:3, 3]
        for k, nm in enumerate(('foot_l', 'foot_r')):
            q = w(rig.by[nm])[:3, 3]; FZ[f, k] = q[2] - pp[2]; FY[f, k] = q[1]
    # natural ground speed (metres/second at the source's own scale): how fast the planted foot slides back under the pelvis
    sp = []; 
    for k in range(2):
        order = np.argsort(FY[:, k]); st = set(order[:max(3, int(n * .45))].tolist())
        for f in range(n - 1):
            if f in st and f + 1 in st: sp.append(-(FZ[f + 1, k] - FZ[f, k]) * 30)
    spd = float(np.median(sp)) if len(sp) > 6 else 0.0
    rpp = float(np.mean([FZ[:, k].max() - FZ[:, k].min() for k in range(2)])); T = (n - 1) / 30.0; spd2 = 2.0 * rpp / T
    if spd2 < 1.5: spd = spd2                          # walking clips: step length x step rate (the stance estimate agrees); running clips: mean of both estimates
    elif spd > 0: spd = (spd + spd2) / 2
    else: spd = 0.0
    if spd < 0.2: spd = 0.0                            # standing / working clips travel nowhere
    if loop:                                              # make the loop seamless: ease the last frames into the first
        K = min(10, n // 4)
        for i in range(n - K, n):
            u = (i - (n - K) + 1) / K; u = u * u * (3 - 2 * u)
            for pi in range(15):
                a = D[i, pi*3:pi*3+3]; b = D[0, pi*3:pi*3+3]; r = a * (1 - u) + b * u; D[i, pi*3:pi*3+3] = r / (np.linalg.norm(r) + 1e-9)
            Q[i] = slerp(Q[i], Q[0], u); Y[i] = Y[i] * (1 - u) + Y[0] * u
    return D, Q, Y, n, spd

def standing(rig, anim):                                  # pelvis height of a standing frame of this skeleton family
    w = rig.worlds(sample(rig.g, anim, 0.0)); return w(rig.by['pelvis'])[1, 3]
def main():
    out = bytearray(); meta = {}; cache = {}
    ual = Rig(P_UAL); cache[P_UAL] = ual; REF_R = ual.Rrest
    fam = {'ual': ual.ypel0, 'npc': None, 'kin': None}
    r = Rig(os.path.join(D_NPC, 'talk.glb')); fam['npc'] = standing(r, r.g.j['animations'][0])
    r = Rig(os.path.join(D_KIN, 'Idle_relaxed.glb')); fam['kin'] = standing(r, r.g.j['animations'][0])
    print('standing pelvis heights', fam)
    for name, (path, cn, loop) in CLIPS.items():
        if path not in cache: cache[path] = Rig(path)
        rig = cache[path]; rig.Rrest = REF_R; rig.ypel0 = fam['ual'] if path == P_UAL else fam['npc'] if path.startswith(D_NPC) else fam['kin']; anims = rig.g.j['animations']
        a = next((x for x in anims if x['name'] == cn), None) if cn else anims[0]
        if a is None: raise SystemExit('missing clip ' + str(cn) + ' in ' + path)
        D, Q, Y, n, spd = bake(rig, a, loop)
        blob = np.concatenate([np.round(D.reshape(-1) * 32767), np.round(Q.reshape(-1) * 32767), np.round(Y * 10000)]).astype('<i2').tobytes()
        meta[name] = {'n': n, 'fps': 30, 'o': len(out), 'loop': int(loop), 'v': round(float(spd), 3), 'ph': round(float(rig.ypel0), 4)}; out += blob
        print('%-18s %4d frames  speed %.2f m/s  pelvis %.3f' % (name, n, spd, rig.ypel0))
    open(os.path.join(REPO, 'assets/npc_anims.bin'), 'wb').write(zlib.compress(bytes(out), 9))
    json.dump({'clips': meta, 'bytes': len(out)}, open(os.path.join(REPO, 'data/npc_clips.json'), 'w'), separators=(',', ':'))
    print('wrote', len(meta), 'clips', len(out) // 1024, 'KiB raw')
main()
