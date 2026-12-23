import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fit_drive import *; from fit_glb import load
from PIL import Image
CAP=(.03,.03,.028)
# each: (glb, [ (part indices or comp-selector, names, spec) ])
def male_specs():
    return {
 'peasantM': [([3,1],['Outfit_Peasant_Tops','Outfit_Peasant_Collar'],dict(ymap=[(1.10,.80),(1.70,1.30),(2.20,1.66)],sx=.70,sz=.70,crotch=.93,cap=CAP,margin=.009,
     arm=dict(pivot=(.20,1.85,0),cuff=(.50,1.66,0),xb=.36,x0=.15,r0=.14,rr=.10,u0=-.10,ur=.16))),
   ([2],['Outfit_Peasant_Bottoms'],dict(ymap=[(.67,.54),(.92,.95),(1.55,1.14)],sx=.70,sz=.70,crotch=.93,cap=(.036,.036,.03),margin=.015)),
   ([0],['Outfit_Peasant_Boots'],dict(ymap=[(0,0),(.12,.16),(.34,.58)],sx=.70,sz=.70,crotch=.93,cap=(.03,.03,.034),margin=.021))],
    }
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def comps(p):
    F=p['ix'].reshape(-1,3); key=np.round(p['pos']*1e4).astype(np.int64); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.reshape(-1)
    r=np.concatenate([inv[F[:,0]],inv[F[:,1]],inv[F[:,2]]]); c=np.concatenate([inv[F[:,1]],inv[F[:,2]],inv[F[:,0]]]); m=inv.max()+1
    k,lab=connected_components(coo_matrix((np.ones(len(r)),(r,c)),shape=(m,m)),directed=False); return lab[inv]
def sub(p, lab, ids):
    F=p['ix'].reshape(-1,3); keep=np.isin(lab[F[:,0]],ids); Fk=F[keep]; used=np.unique(Fk); mp=-np.ones(len(p['pos']),int); mp[used]=np.arange(len(used))
    q=dict(p); q['pos']=p['pos'][used]; q['uv']=p['uv'][used]; q['nrm']=None if p['nrm'] is None else p['nrm'][used]; q['ix']=mp[Fk].reshape(-1); return q
def split_by_comp(p, groups):
    lab=comps(p); out=[]; assigned=set()
    for ids in groups:
        if ids=='rest': ids=[i for i in np.unique(lab) if i not in assigned]
        assigned|=set(ids); out.append(sub(p,lab,ids))
    return out
def build_male(key, body):
    """returns list of (names, P, F, grp, offs, parts)"""
    res=[]
    if key=='peasant':
        ps=load('peasantM')
        for idx,names,spec in male_specs()['peasantM']:
            if names[0]=='Outfit_Peasant_Tops': spec=dict(spec,margin=.021,cap=(.045,.036,.03),layers=[([0],[1])],gap=.008,patch=True)
            res.append((names,[ps[i] for i in idx],spec))
    elif key=='merchant':
        p=load('merchM')[0]; Y=[(-.02,0),(.99,.97),(1.5,1.64)]
        top,bot,boo=split_by_comp(p,[[0,6,8],[2],[1,3,4,5,10,11,12,13]])
        base=dict(ymap=Y,sx=.95,sz=.95,crotch=.93,cap=(.042,.036,.032),margin=.015)
        res.append((['Outfit_Merchant_Tops'],[top],dict(base,margin=.020,patch=True,arm=dict(pivot=(.14,1.40,0),cuff=(.54,.95,0),xb=.57,x0=.20,r0=.20,rr=.10,u0=-.12,ur=.20,edge=[(.9,.19),(1.15,.18),(1.3,.20),(1.4,.21)],ew=.05,rmax=.3))))
        res.append((['Outfit_Merchant_Bottoms'],[bot],dict(base,margin=.015)))
        res.append((['Outfit_Merchant_Boots'],[boo],dict(base,margin=.020)))
    elif key=='yeoman':
        p=load('medM')[0]; Y=[(0,0),(.97,.97),(1.55,1.58)]
        lab=comps(p); allc=[i for i in np.unique(lab)]
        vest=[49]; belt=[53,55,63]; brac=[0,64]; bot=[51]; boo=[50,52,61,62]
        rest=[i for i in allc if i not in vest+belt+brac+bot+boo]
        top,sash,bra,bot_,boo_=[sub(p,lab,g) for g in (vest+rest,belt,brac,bot,boo)]
        base=dict(ymap=Y,sx=.92,sz=.92,crotch=.93,cap=(.042,.036,.032),margin=.015)
        res.append((['Outfit_Yeoman_Tops','Outfit_Yeoman_Sash','Outfit_Yeoman_Hands'],[top,sash,bra],dict(base,margin=.020,layers=[([0],[1,2])],arm=dict(pivot=(.2,1.40,0),cuff=(.50,1.15,0),xb=.49,x0=.33,r0=.13,rr=.09,u0=-.05,ur=.12))))
        res.append((['Outfit_Yeoman_Bottoms'],[bot_],dict(base,margin=.015)))
        res.append((['Outfit_Yeoman_Boots'],[boo_],dict(base,margin=.020)))
    return res
def build_female(key, body):
    res=[]
    CAPF=(.03,.03,.03)
    if key=='villager':
        ps=load('peasantF'); Y=[(.15,.06),(.78,1.10),(.90,1.30),(1.09,1.60)]
        arm=dict(pivot=(.11,1.0,0),cuff=(.28,.72,0),xb=.58,x0=.1,edge=[(.6,.10),(.9,.10),(1.0,.10),(1.1,.10)],ew=.03,rmax=.4)
        base=dict(ymap=Y,sx=1.15,sz=1.15,crotch=.95,cap=CAPF,margin=.012)
        res.append((['Outfit_Villager_Tops','Outfit_Villager_Collar','Outfit_Villager_Sash','Outfit_Villager_Hands','Outfit_Villager_Lining','Outfit_Villager_Body'],[ps[2],ps[3],ps[0],ps[1],ps[6],ps[7]],dict(base,arm=arm,margin=.020,patch=True,torso_z=True,layers=[([4,5],[0,1,2,3])],gap=.008)))
        res.append((['Outfit_Villager_Bottoms','Outfit_Villager_Legs'],[ps[4],ps[5]],dict(base,skirt=True,free_below=1.03,cap=(.03,.03,.03),margin=.018,nowrap_below=.2,layers=[([0],[1])],gap=.009)))
    elif key=='duchess':
        p=load('gownF')[0]; Y=[(0,0),(.62,.98),(.78,1.18),(1.09,1.60)]
        slv,bod,bot=split_by_comp(p,[[0,8,3,7],[4,6],'rest'])
        arm=dict(pivot=(.11,1.0,0),cuff=(.30,.70,0),xb=.58,x0=.1,r0=.001,rr=.001)
        base=dict(ymap=Y,sx=1.12,sz=1.12,crotch=.95,cap=CAPF,margin=.012)
        res.append((['Outfit_Duchess_Hands','Outfit_Duchess_Tops'],[slv,bod],dict(base,arm=arm,margin=.019,patch=True,armall=[0],layers=[([1],[0])],gap=.006)))
        res.append((['Outfit_Duchess_Bottoms'],[bot],dict(base,skirt=True,free_below=1.03,margin=.017)))
    return res
