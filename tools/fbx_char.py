#!/usr/bin/env python3
"""Skinned character FBX (Blender-style export: Z-up armature with Hips/Spine/Chest/Neck/Head, Left/Right arm/leg chains) -> GLB for tools/convert_model.py.
Meshes are baked into the bind pose, turned Y-up (character faces +z, his left is +x), joints are renamed to the engine's Bip001 names, and a Spine1 bone is
inserted between Spine and Chest so all fifteen retarget pairs exist.  No animation is written (the game's own N: clips drive the body).
   python3 tools/fbx_char.py in.fbx out.glb --tex DIR --map 'meshName=texture.png,...' [--drop mesh1,mesh2]"""
import sys, os, json, struct, io, argparse
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fbxparse import parse
def nm(c): return str(c.props[1]).split('\x00')[0]
def quat(R):
    t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4]
    elif R[0, 0] > R[1, 1] and R[0, 0] > R[2, 2]: s = np.sqrt(1 + R[0, 0] - R[1, 1] - R[2, 2]) * 2; q = [s / 4, (R[0, 1] + R[1, 0]) / s, (R[0, 2] + R[2, 0]) / s, (R[2, 1] - R[1, 2]) / s]
    elif R[1, 1] > R[2, 2]: s = np.sqrt(1 + R[1, 1] - R[0, 0] - R[2, 2]) * 2; q = [(R[0, 1] + R[1, 0]) / s, s / 4, (R[1, 2] + R[2, 1]) / s, (R[0, 2] - R[2, 0]) / s]
    else: s = np.sqrt(1 + R[2, 2] - R[0, 0] - R[1, 1]) * 2; q = [(R[0, 2] + R[2, 0]) / s, (R[1, 2] + R[2, 1]) / s, s / 4, (R[1, 0] - R[0, 1]) / s]
    q = np.array(q); return q / np.linalg.norm(q)
NAMES = {'Hips': 'Bip001 Pelvis', 'Spine': 'Bip001 Spine', 'Chest': 'Bip001 Spine2', 'Neck': 'Bip001 Neck', 'Head': 'Bip001 Head'}
for side, S in (('Left', 'L'), ('Right', 'R')):
    NAMES.update({side + ' shoulder': 'Bip001 %s Clavicle' % S, side + ' arm': 'Bip001 %s UpperArm' % S, side + ' elbow': 'Bip001 %s Forearm' % S, side + ' wrist': 'Bip001 %s Hand' % S,
                  side + ' leg': 'Bip001 %s Thigh' % S, side + ' knee': 'Bip001 %s Calf' % S, side + ' ankle': 'Bip001 %s Foot' % S})
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('fbx'); ap.add_argument('out'); ap.add_argument('--tex', required=True); ap.add_argument('--map', required=True); ap.add_argument('--drop', default='')
    a = ap.parse_args(); drop = [x for x in a.drop.split(',') if x]
    root, ver = parse(a.fbx); ob = root.first('Objects'); byid = {c.props[0]: c for c in ob.children}
    conns = [(c.props[1], c.props[2], c.props[3] if len(c.props) > 3 else '') for c in root.first('Connections').children if c.props[0] in ('OO', 'OP')]
    models = {c.props[0]: c for c in ob.children if c.name == 'Model'}; parent = {}
    for s, d, p in conns:
        if s in models and d in models: parent[s] = d
    skins = {c.props[0]: c for c in ob.children if c.name == 'Deformer' and c.props[2] == 'Skin'}; clusters = {c.props[0]: c for c in ob.children if c.name == 'Deformer' and c.props[2] == 'Cluster'}
    geo_of = {}; cl_of_skin = {}; bone_of_cl = {}; skin_of_geo = {}
    for s, d, p in conns:
        if s in byid and d in byid:
            if byid[s].name == 'Geometry' and d in models: geo_of[d] = s
            if s in clusters and d in skins: cl_of_skin.setdefault(d, []).append(s)
            if s in skins and byid[d].name == 'Geometry': skin_of_geo[d] = s
            if d in clusters and s in models: bone_of_cl[d] = s
    mesh_ids = [mid for mid, m in models.items() if mid in geo_of and geo_of[mid] in skin_of_geo and nm(m) not in drop]
    jointset = {}
    for mid in mesh_ids:
        for cid in cl_of_skin[skin_of_geo[geo_of[mid]]]:
            b = bone_of_cl.get(cid)
            if b: jointset.setdefault(b, None)
    for b in list(jointset):
        x = parent.get(b)
        while x is not None and models[x].props[2] == 'LimbNode': jointset.setdefault(x, None); x = parent.get(x)
    raw = {}
    for cid, c in clusters.items():
        b = bone_of_cl.get(cid)
        if b:
            M = np.array(c.first('TransformLink').props[0], float).reshape(4, 4).T; sc = float(np.linalg.norm(M[:3, 0]))   # the armature carries a x100 scale and the Z-up fix: the links are already Y-up, only the scale goes
            M[:3, :3] /= sc; M[:3, 3] /= sc; raw[b] = M
    hips = [b for b in jointset if nm(models[b]) == 'Hips'][0]; P0 = raw[hips][:3, 3]
    Rx = np.eye(4); Rx[:3, :3] = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)     # Z-up -> Y-up (Blender front -y becomes +z)
    G = np.eye(4); G[0, 3] = -P0[0]; G[2, 3] = -P0[2]                  # recentre on the hips
    link = {b: G @ M for b, M in raw.items()}
    def depth(b):
        d = 0
        while b in parent: b = parent[b]; d += 1
        return d
    jorder = sorted(jointset, key=depth); jidx = {b: i for i, b in enumerate(jorder)}; kpar = {}
    for b in jorder:
        p = parent.get(b)
        while p is not None and p not in jidx: p = parent.get(p)
        kpar[b] = p
    for b in jorder:                                                  # bones with no cluster: parent's orientation at the child's position
        if b in link: continue
        kid = [k for k in jorder if kpar[k] == b and k in link]; M = link[kpar[b]].copy() if kpar[b] in link else np.eye(4)
        if kid: M[:3, 3] = link[kid[0]][:3, 3]
        link[b] = M
    # ---- synthetic Spine1 between Spine and Chest
    names = [NAMES.get(nm(models[b]), nm(models[b])) for b in jorder]; wm = [link[b] for b in jorder]; par = [jidx[kpar[b]] if kpar[b] is not None else -1 for b in jorder]
    si, ci = names.index('Bip001 Spine'), names.index('Bip001 Spine2')
    M1 = wm[si].copy(); M1[:3, 3] = (wm[si][:3, 3] + wm[ci][:3, 3]) / 2
    names.append('Bip001 Spine1'); wm.append(M1); par.append(si); par[ci] = len(names) - 1
    NJ = len(names); old2new = {i: i for i in range(NJ)}
    print('joints', NJ, [n for n in names if n.startswith('Bip001')][:16])
    nodes = []; top = []; kids = {i: [] for i in range(NJ)}
    for i in range(NJ):
        L = (np.linalg.inv(wm[par[i]]) if par[i] >= 0 else np.eye(4)) @ wm[i]; q = quat(L[:3, :3] / np.linalg.norm(L[:3, :3], axis=0))
        nodes.append({'name': names[i], 'translation': [float(x) for x in L[:3, 3]], 'rotation': [float(x) for x in q]})
        (top.append(i) if par[i] < 0 else kids[par[i]].append(i))
    for i, k in kids.items():
        if k: nodes[i]['children'] = k
    bin_ = bytearray(); views = []; accs = []
    def add(arr, ctype, typ):
        arr = np.ascontiguousarray(arr); off = len(bin_); bin_.extend(arr.tobytes())
        while len(bin_) % 4: bin_.append(0)
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': arr.nbytes}); acc = {'bufferView': len(views) - 1, 'componentType': ctype, 'count': int(len(arr)), 'type': typ}
        if typ == 'VEC3' and ctype == 5126: acc['min'] = [float(x) for x in arr.min(0)]; acc['max'] = [float(x) for x in arr.max(0)]
        accs.append(acc); return len(accs) - 1
    mapping = [kv.split('=') for kv in a.map.split(',')]; images = []; textures = []; materials = []; matidx = {}
    def mat_for(meshname, nv=0):                                      # 'name' matches any mesh of that name; 'name:big' / 'name:small' tell two same-named meshes apart by vertex count (>5000 is big)
        for sub, fn in mapping:
            if sub == meshname or (sub.startswith(meshname + ':') and (sub.endswith(':big')) == (nv > 5000)):
                if fn not in matidx:
                    im = Image.open(os.path.join(a.tex, fn)).convert('RGB'); buf = io.BytesIO(); im.save(buf, 'PNG'); off = len(bin_); bin_.extend(buf.getvalue())
                    while len(bin_) % 4: bin_.append(0)
                    views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(buf.getvalue())}); images.append({'bufferView': len(views) - 1, 'mimeType': 'image/png'}); textures.append({'source': len(images) - 1})
                    materials.append({'name': os.path.splitext(fn)[0], 'pbrMetallicRoughness': {'baseColorTexture': {'index': len(textures) - 1}, 'metallicFactor': 0, 'roughnessFactor': .9}}); matidx[fn] = len(materials) - 1
                return matidx[fn]
        return None
    meshes = []; mesh_nodes = []
    for mid in mesh_ids:
        m = models[mid]; g = byid[geo_of[mid]]; sk = byid[skin_of_geo[geo_of[mid]]]
        V = np.array(g.first('Vertices').props[0], float).reshape(-1, 3); PV = np.array(g.first('PolygonVertexIndex').props[0], np.int64)
        polys = []; cur = []
        for i, v in enumerate(PV):
            cur.append(i)
            if v < 0: polys.append(cur); cur = []
        vi = np.where(PV < 0, -PV - 1, PV)
        def layer(name, dname, iname):
            le = g.first(name)
            if not le: return None
            mp = le.first('MappingInformationType').props[0]; rf = le.first('ReferenceInformationType').props[0]
            d = np.array(le.first(dname).props[0], float).reshape(-1, 3 if dname == 'Normals' else 2); ix = le.first(iname)
            idx = np.array(ix.props[0], np.int64) if ix is not None and rf == 'IndexToDirect' else None
            return mp, d, idx
        def per_pv(L):
            mp, d, idx = L
            if mp == 'ByPolygonVertex': return d[idx] if idx is not None else d
            if mp in ('ByVertex', 'ByVertice'): return d[vi] if idx is None else d[idx[vi]]
            raise SystemExit('mapping ' + mp)
        nrm = per_pv(layer('LayerElementNormal', 'Normals', 'NormalsIndex')); uv = per_pv(layer('LayerElementUV', 'UV', 'UVIndex'))
        W = {}; Mb = None
        for cid in cl_of_skin[sk.props[0]]:
            c = clusters[cid]; b = bone_of_cl.get(cid)
            if b is None or b not in jidx: continue
            Mb = np.array(c.first('Transform').props[0], float).reshape(4, 4).T; ii = c.first('Indexes'); ww = c.first('Weights')
            if ii is None: continue
            for i_, w_ in zip(ii.props[0], ww.props[0]): W.setdefault(int(i_), []).append((jidx[b], float(w_)))
        Mb = G @ Rx; Vw = (Mb[:3, :3] @ V.T).T + Mb[:3, 3]; Nw = (Mb[:3, :3] @ nrm.T).T; Nw /= np.linalg.norm(Nw, axis=1, keepdims=True) + 1e-9
        J = np.zeros((len(V), 4), np.uint16); Wt = np.zeros((len(V), 4), np.float32)
        for vtx, lst in W.items():
            lst = sorted(lst, key=lambda x: -x[1])[:4]; s = sum(w for _, w in lst) or 1
            for k, (j_, w_) in enumerate(lst): J[vtx, k] = j_; Wt[vtx, k] = w_ / s
        mle = g.first('LayerElementMaterial'); mats_ = np.array(mle.first('Materials').props[0], np.int64); polymat = np.zeros(len(polys), np.int64) if mle.first('MappingInformationType').props[0] == 'AllSame' else mats_
        prims = []; mt = mat_for(nm(m), len(V))
        if mt is None and not any(k.startswith(nm(m) + '#') for k, _ in mapping): print('  skip', nm(m)); continue
        for mi in sorted(set(polymat.tolist())):
            mt_ = mat_for(nm(m) + '#' + str(mi)); mt_ = mt if mt_ is None else mt_                 # 'mesh#N=texture' sets the texture of the N-th material group of a mesh
            if mt_ is None: continue
            tri = []
            for pi, pl in enumerate(polys):
                if polymat[pi] != mi: continue
                for k in range(1, len(pl) - 1): tri += [pl[0], pl[k], pl[k + 1]]
            tri = np.array(tri, np.int64)
            if not len(tri): continue
            key = np.concatenate([vi[tri][:, None].astype(float), np.round(Nw[tri], 4), np.round(uv[tri], 5)], 1)
            u, inv = np.unique(key, axis=0, return_inverse=True); first = np.zeros(len(u), np.int64); first[inv[::-1]] = np.arange(len(inv))[::-1]
            sel = tri[first]; cv = vi[sel]; tc = uv[sel].astype(np.float32); tc[:, 1] = 1 - tc[:, 1]
            prims.append({'attributes': {'POSITION': add(Vw[cv].astype(np.float32), 5126, 'VEC3'), 'NORMAL': add(Nw[sel].astype(np.float32), 5126, 'VEC3'), 'TEXCOORD_0': add(tc, 5126, 'VEC2'), 'JOINTS_0': add(J[cv], 5123, 'VEC4'), 'WEIGHTS_0': add(Wt[cv], 5126, 'VEC4')},
                          'indices': add(inv.astype(np.uint32).reshape(-1), 5125, 'SCALAR'), 'material': mt_})
            print('  ', nm(m), mi, len(cv), 'verts', len(tri) // 3, 'tris')
        meshes.append({'name': nm(m), 'primitives': prims}); nodes.append({'name': nm(m), 'mesh': len(meshes) - 1, 'skin': 0}); mesh_nodes.append(len(nodes) - 1)
    ibm = np.array([np.linalg.inv(w).T.reshape(16) for w in wm], np.float32); ibm_acc = add(ibm.reshape(-1, 16), 5126, 'MAT4')
    gl = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': top + mesh_nodes}], 'nodes': nodes, 'skins': [{'joints': list(range(NJ)), 'inverseBindMatrices': ibm_acc, 'skeleton': top[0]}],
          'meshes': meshes, 'materials': materials, 'textures': textures, 'images': images, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(gl, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); bb = bytes(bin_) + b'\0' * (-len(bin_) % 4)
    open(a.out, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(bb)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bb), 0x004E4942) + bb)
    print('wrote', a.out, len(js) + len(bb), 'bytes')
main()
