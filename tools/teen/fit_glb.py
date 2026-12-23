import sys, io, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from gltf_reader import GLTF
from PIL import Image
import os
A=os.environ.get('GLB_DIR','/mnt/user-data/attachments/1cc8b787-6a44-5c68-b863-72a90e02eb6d/')
FILES={'peasantM':'ca716e84-medieval_peasant_outfit_free.glb','medM':'82c4d3cc-medieval_clothing_free.glb','merchM':'254f9df4-merchants_clothing_free.glb','peasantF':'17ee2d44-medieval_peasant_female_outfit_free.glb','gownF':'bafc5951-medieval_peasant_female_outfit_free_1.glb'}
def load(key):
    g=GLTF(A+FILES[key]); par=g.parents(); parts=[]
    for ni,nd in enumerate(g.j['nodes']):
        if 'mesh' not in nd: continue
        M=g.world(ni,par)
        for pr in g.j['meshes'][nd['mesh']]['primitives']:
            a=pr['attributes']; P=g.accessor(a['POSITION']).astype(np.float64)
            P=P@M[:3,:3].T+M[:3,3]
            N=g.accessor(a['NORMAL']).astype(np.float64) if 'NORMAL' in a else None
            if N is not None:
                R=np.linalg.inv(M[:3,:3]).T; N=N@R.T; N/= (np.linalg.norm(N,axis=1,keepdims=True)+1e-9)
            UV=g.accessor(a['TEXCOORD_0']).astype(np.float32) if 'TEXCOORD_0' in a else np.zeros((len(P),2),np.float32)
            F=g.accessor(pr['indices']).reshape(-1).astype(np.int64) if 'indices' in pr else np.arange(len(P))
            mat=g.j['materials'][pr.get('material',0)] if g.j.get('materials') else {}
            tex=None; col=mat.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])
            bt=mat.get('pbrMetallicRoughness',{}).get('baseColorTexture')
            if bt is not None:
                im=g.j['images'][g.j['textures'][bt['index']]['source']]
                data,_=g.view_bytes(im['bufferView']); tex=Image.open(io.BytesIO(data)).convert('RGBA')
            parts.append(dict(name=(nd.get('name') or 'n%d'%ni),mat=mat.get('name'),pos=P,nrm=N,uv=UV,ix=F,tex=tex,col=col))
    return parts
if __name__=='__main__':
    for k in FILES:
        print('==',k)
        for p in load(k):
            P=p['pos']; print('  %-28s mat=%-14s n=%5d tri=%5d  min %s max %s tex %s col %s'%(p['name'][:28],p['mat'],len(P),len(p['ix'])//3,np.round(P.min(0),2),np.round(P.max(0),2),p['tex'].size if p['tex'] else None,np.round(p['col'],2)))
