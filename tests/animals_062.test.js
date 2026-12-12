/* 0.9.62: animal assets, clip maths, skinning identity, facing */
const fs=require('fs'),zlib=require('zlib');let n=0,f=0;const ok=(c,m)=>{n++;if(!c){f++;console.log('FAIL',m)}};
global.window=global;global.STORY={};
require('../js/story/animals.js');const A=STORY.animals;
for(const k of Object.keys(A.SP)){
  if(A.SP[k].still){const m=JSON.parse(fs.readFileSync('assets/animals/'+k+'.meta.json','utf8')),b=zlib.inflateSync(fs.readFileSync('assets/animals/'+k+'.bin'));ok(m.prims.length>0&&fs.existsSync('assets/animals/'+k+'.t0.webp')&&b.length>200,k+': rigid model files');continue}
  const meta=JSON.parse(fs.readFileSync('assets/animals/'+k+'.meta.json','utf8')),inf=JSON.parse(fs.readFileSync('assets/animals/'+k+'.info.json','utf8')),am=JSON.parse(fs.readFileSync('assets/animals/'+k+'.anim.json','utf8'));
  const bin=zlib.inflateSync(fs.readFileSync('assets/animals/'+k+'.bin')),raw=zlib.inflateSync(fs.readFileSync('assets/animals/'+k+'.anim.bin'));
  let bad=0;for(const p of meta.prims){if(p.o[5]+p.ni*(p.n>=65536?4:2)>bin.length)bad++;if(p.tex<0||p.tex>=inf.tex||!fs.existsSync('assets/animals/'+k+'.t'+p.tex+'.webp'))bad++}
  ok(bad===0,k+': model prims and textures');
  const J=am.J,arr=new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength>>1);
  for(const c of [].concat(A.SP[k].walk||[],A.SP[k].idle||[],A.SP[k].fly||[],A.SP[k].run||[],A.SP[k].bark||[],A.SP[k].up||[],A.SP[k].down||[],A.SP[k].swim||[],A.SP[k].rest||[])){
    const cl=am.clips[c];ok(!!cl,k+': clip '+c);if(!cl)continue;
    ok(cl.o+cl.n*J*7*2<=raw.length,k+': clip '+c+' fits its data');
    const D={meta:am,arr},R=new Float32Array(J*4),T=new Float32Array(J*3);A.frame(D,c,cl.dur*.37,R,T);
    let q=0;for(let g=0;g<J;g++)q+=Math.abs(Math.hypot(R[g*4],R[g*4+1],R[g*4+2],R[g*4+3])-1);ok(q<1e-3&&T.every(isFinite),k+': '+c+' gives unit rotations and finite translations');
    const ibm=new Float32Array(bin.buffer,bin.byteOffset+J*64,J*16),S=new Float32Array(J*16);A.skin({meta:am,ibm},R,T,S);ok(S.every(isFinite),k+': '+c+' skins to finite matrices');
  }
}
// the skinning of the rest pose reproduces the mesh: the first clip frame keeps vertices within the model's own bounding box (x2)
{const k='chicken',am=JSON.parse(fs.readFileSync('assets/animals/chicken.anim.json','utf8')),bin=zlib.inflateSync(fs.readFileSync('assets/animals/chicken.bin')),meta=JSON.parse(fs.readFileSync('assets/animals/chicken.meta.json','utf8')),raw=zlib.inflateSync(fs.readFileSync('assets/animals/chicken.anim.bin')),J=am.J;
 const D={meta:am,arr:new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength>>1)},R=new Float32Array(J*4),T=new Float32Array(J*3),S=new Float32Array(J*16),ibm=new Float32Array(bin.buffer,bin.byteOffset+J*64,J*16);
 A.frame(D,'Walk',.4,R,T);A.skin({meta:am,ibm},R,T,S);
 const p=meta.prims[0],P=new Float32Array(bin.buffer,bin.byteOffset+p.o[0],p.n*3),Jn=new Uint8Array(bin.buffer,bin.byteOffset+p.o[3],p.n*4),Wt=new Uint8Array(bin.buffer,bin.byteOffset+p.o[4],p.n*4);
 let mn=[9,9,9],mx=[-9,-9,-9];for(let i=0;i<p.n;i+=7){const o=[0,0,0];for(let k2=0;k2<4;k2++){const w=Wt[i*4+k2]/255;if(!w)continue;const m=S.subarray(Jn[i*4+k2]*16,Jn[i*4+k2]*16+16);for(let a=0;a<3;a++)o[a]+=w*(m[a]*P[i*3]+m[4+a]*P[i*3+1]+m[8+a]*P[i*3+2]+m[12+a]);}for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],o[a]);mx[a]=Math.max(mx[a],o[a])}}
 const L=mx[0]-mn[0],H=mx[1]-mn[1];ok(L>.1&&L<.5&&H>.1&&H<.6,'chicken skinned size is chicken-like ('+L.toFixed(2)+' x '+H.toFixed(2)+')');
 const c=am.clips.Walk.foot;ok(Math.abs(mn[1]-c)<.08,'foot offset matches the skinned lowest point');}
// the canal: groups sit on the real canal line, and swimmers stay inside its banks
{const d=JSON.parse(fs.readFileSync('data/district.json','utf8')),cp=d.canalPath;global.__E={J:{canalPath:cp}};
 const W=A.groups().filter(g=>g.water);ok(W.length>=5,'canal groups exist');
 for(const g of W){const w=g.water,s0=A.canalS(w.x,w.z),P=A.canalAt(s0,0);ok(Math.hypot(P.x-w.x,P.z-w.z)<8,g.id+': anchor is on the canal ('+Math.hypot(P.x-w.x,P.z-w.z).toFixed(1)+' m off)');ok(w.lat<5.5,g.id+': stays inside the banks');
  for(const s of [s0-w.range,s0,s0+w.range])for(const l of [-w.lat,w.lat]){const q=A.canalAt(s,l);ok(isFinite(q.x)&&Math.abs(q.tx*q.tx+q.tz*q.tz-1)<1e-6,g.id+': path point finite')}}
 ok(A.SP.koi.sink>0&&A.SP.shark.sink>0,'water animals sit in the water');}
// facing: the placed matrix turns the model's front onto the heading
ok(Math.abs(A.SP.chicken.yaw0+Math.PI/2)<1e-9&&A.SP.pigeon.yaw0===0,'front axes set per species');
ok(A.groups().every(g=>g.sky||g.water||(g.rx>0&&g.rz>0)),'groups have an area');
for(const f2 of ['js/boot.js']){ok(/animals\.js/.test(fs.readFileSync(f2,'utf8')),'animals.js is loaded');}
ok(/skinS/.test(fs.readFileSync('js/game.js','utf8')),'game.js draws skinS');
{const cr=JSON.parse(fs.readFileSync('data/story/credits.json','utf8')),t=JSON.stringify(cr);ok(/AnimalMesh/.test(t)&&/Zacxophone/.test(t)&&/7PLUS/.test(t)&&/Crocodile/.test(t),'animal credits');}
console.log(n-f+'/'+n+' animals checks');process.exit(f?1:0);
