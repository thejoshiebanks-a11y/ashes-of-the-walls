"""Pack the chosen Quaternius Fantasy Props MegaKit (CC0) models into ONE engine model "props" (assets/props/props.*).
One single-joint model holds every prop; a material name is "<Prop>|<n>", so the game draws one prop at a time by skipping every other material
(the same static-actor path the Colossal uses). The trim-sheet textures are shared by all props (4 images).
Vertex colours (baked ambient occlusion / tint in the kit) cannot be drawn by the engine's shader, so:
  * a primitive whose vertex colour barely varies keeps its trim texture and gets the mean colour as a per-material tint (info.tints);
  * a primitive whose vertex colour varies is baked per triangle (texture sample at the centroid x vertex colour) into a small palette sheet.
usage: python3 tools/npc/build_props.py <Fantasy Props glTF dir> <repo root>"""
import sys, os, json, io
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..')); sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'teen'))
from gltf_reader import GLTF
from engine_model import write_model

SRC, REPO = sys.argv[1], sys.argv[2]
PROPS = ['Stall_Empty', 'Stall_Cart_Empty', 'Barrel', 'Barrel_Apples', 'Barrel_Holder', 'Crate_Wooden', 'Crate_Metal', 'FarmCrate_Apple', 'FarmCrate_Carrot', 'FarmCrate_Empty',
         'Table_Large', 'Bench', 'Chair_1', 'Stool', 'Bucket_Wooden_1', 'Bucket_Metal', 'Workbench', 'Workbench_Drawers', 'Anvil', 'Anvil_Log', 'Chest_Wood', 'Carrot', 'Bag', 'Pouch_Large',
         'Axe_Bronze', 'Pickaxe_Bronze', 'Torch_Metal', 'Pot_1', 'Mug', 'Rope_1', 'Bottle_1', 'Scroll_1', 'Book_5', 'Whetstone', 'Cauldron', 'Lantern_Wall', 'Vase_2', 'Table_Plate']
TEXSIZE = {'T_Trim_Furniture_BaseColor': 1024, 'T_Trim_Metal_BaseColor': 1024}
PAL = 64                                                       # palette sheet: PAL x PAL cells of 4 px

def qm(q):
    x, y, z, w = q
    return np.array([[1 - 2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1 - 2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1 - 2*(x*x+y*y)]])
def node_world(j, par, i):
    nd = j['nodes'][i]; M = np.eye(4)
    if 'matrix' in nd: M = np.array(nd['matrix'], float).reshape(4, 4).T
    else:
        M[:3, :3] = qm(nd.get('rotation', [0, 0, 0, 1])) * np.array(nd.get('scale', [1, 1, 1]))[None, :]; M[:3, 3] = nd.get('translation', [0, 0, 0])
    return (node_world(j, par, par[i]) @ M) if i in par else M
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)

def main():
    images = {}; imlist = []                                   # uri -> index
    def img_index(uri):
        if uri not in images:
            im = Image.open(os.path.join(SRC, uri)).convert('RGBA'); sz = TEXSIZE.get(os.path.splitext(uri)[0], 512)
            if im.size[0] > sz: im = im.resize((sz, sz), Image.LANCZOS)
            images[uri] = len(imlist); imlist.append((uri, im))
        return images[uri]
    palette = []; pal_index = {}
    def cell(rgb):
        key = tuple(int(round(x * 255 / 4)) * 4 for x in rgb)   # quantise to 6 bits a channel
        key = tuple(min(255, k) for k in key)
        if key not in pal_index:
            if len(palette) >= PAL * PAL: return min(range(len(palette)), key=lambda i: sum((palette[i][c] - key[c]) ** 2 for c in range(3)))
            pal_index[key] = len(palette); palette.append(key)
        return pal_index[key]
    prims = []; tints = {}; info_props = {}
    PAL_TEX = None
    pending = []                                               # prims that use the palette sheet get their tex index afterwards
    for name in PROPS:
        g = GLTF(os.path.join(SRC, name + '.gltf')); j = g.j; par = g.parents() if hasattr(g, 'parents') else {}
        par = {c: i for i, n in enumerate(j['nodes']) for c in n.get('children', [])}
        lo = np.full(3, 1e9); hi = np.full(3, -1e9); k = 0
        for ni, nd in enumerate(j['nodes']):
            if 'mesh' not in nd: continue
            W = node_world(j, par, ni); NW = np.linalg.inv(W[:3, :3]).T
            for pr in j['meshes'][nd['mesh']]['primitives']:
                a = pr['attributes']; pos = g.accessor(a['POSITION']).astype(float); nrm = g.accessor(a['NORMAL']).astype(float); uv = g.accessor(a['TEXCOORD_0']).astype(float)
                ix = g.accessor(pr['indices']).reshape(-1).astype(np.int64)
                pos = pos @ W[:3, :3].T + W[:3, 3]; nrm = nrm @ NW.T; nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-9
                mat = j['materials'][pr['material']]; bct = mat['pbrMetallicRoughness'].get('baseColorTexture')
                uri = j['images'][j['textures'][bct['index']]['source']]['uri']; ti = img_index(uri)
                col = g.accessor(a['COLOR_0'])[:, :3].astype(float) if 'COLOR_0' in a else None
                lo = np.minimum(lo, pos.min(0)); hi = np.maximum(hi, pos.max(0)); mname = '%s|%d' % (name, k); k += 1
                if col is not None and col.std(0).max() > 0.08:       # baked per triangle
                    tex = np.asarray(imlist[ti][1], float)[..., :3] / 255.0; h, w = tex.shape[:2]
                    tri = ix.reshape(-1, 3); P = []; N = []; U = []; ii = []
                    for t in tri:
                        c = uv[t].mean(0) % 1.0; px = min(w - 1, int(c[0] * w)); py = min(h - 1, int(c[1] * h))
                        rgb = srgb(lin(tex[py, px]) * col[t].mean(0))
                        ci = cell(rgb); base = len(P)
                        for v in t: P.append(pos[v]); N.append(nrm[v]); U.append([(ci % PAL * 4 + 2) / (PAL * 4), (ci // PAL * 4 + 2) / (PAL * 4)])
                        ii += [base, base + 1, base + 2]
                    p = dict(mat=mname, tex=None, pos=np.array(P), nrm=np.array(N), uv=np.array(U), jj=np.zeros((len(P), 4)), ww=np.tile([1, 0, 0, 0], (len(P), 1)), ix=np.array(ii)); pending.append(p)
                else:
                    if col is not None: tints[mname] = [round(float(x), 3) for x in col.mean(0)]
                    p = dict(mat=mname, tex=ti, pos=pos, nrm=nrm, uv=uv, jj=np.zeros((len(pos), 4)), ww=np.tile([1, 0, 0, 0], (len(pos), 1)), ix=ix)
                prims.append(p)
        info_props[name] = {'min': [round(float(x), 3) for x in lo], 'max': [round(float(x), 3) for x in hi], 'prims': k}
    if pending:
        sheet = np.zeros((PAL * 4, PAL * 4, 3), np.uint8)
        for i, c in enumerate(palette): sheet[(i // PAL) * 4:(i // PAL) * 4 + 4, (i % PAL) * 4:(i % PAL) * 4 + 4] = c
        imlist.append(('palette', Image.fromarray(sheet))); pi = len(imlist) - 1
        for p in pending: p['tex'] = pi
    meta, info, binz, texb = write_model(None, 'props', ['root'], [-1], [[0, 0, 0]], prims, [im for _, im in imlist])
    info['props'] = info_props; info['tints'] = tints; info['palette'] = len(palette)
    out = os.path.join(REPO, 'assets/props'); os.makedirs(out, exist_ok=True)
    json.dump(meta, open(out + '/props.meta.json', 'w'), separators=(',', ':')); json.dump(info, open(out + '/props.info.json', 'w'), separators=(',', ':'))
    open(out + '/props.bin', 'wb').write(binz)
    for i, b in enumerate(texb): open(out + '/props.t%d.webp' % i, 'wb').write(b)
    tot = len(binz) + sum(len(b) for b in texb)
    print('props', len(PROPS), 'prims', len(prims), 'palette cells', len(palette), 'textures', [u for u, _ in imlist], 'verts', info['verts'], 'size KiB', tot // 1024)
main()
