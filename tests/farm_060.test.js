/* 0.9.60: the farmland — model files, free ground (real collision grid), solid boxes, harvest/regrow, stall, items, trade goods, map, credits */
const fs=require('fs'),zlib=require('zlib');let n=0,f=0;const ok=(c,m)=>{n++;if(!c){f++;console.log('FAIL',m)}};
for(const key of ['farmfield','farmshed','farmbarn']){
  const meta=JSON.parse(fs.readFileSync('assets/farm/'+key+'.meta.json','utf8')),info=JSON.parse(fs.readFileSync('assets/farm/'+key+'.info.json','utf8')),bin=zlib.inflateSync(fs.readFileSync('assets/farm/'+key+'.bin'));
  let bad=0;for(const p of meta.prims){const idx=p.o[5],sz=p.n>=65536?4:2;if(idx+p.ni*sz>bin.length)bad++;if(p.tex<0||p.tex>=info.tex||!fs.existsSync('assets/farm/'+key+'.t'+p.tex+'.webp'))bad++;
    const I=p.n>=65536?new Uint32Array(bin.buffer,bin.byteOffset+idx,p.ni):new Uint16Array(bin.buffer,bin.byteOffset+idx,p.ni);let mx=0;for(const v of I)if(v>mx)mx=v;if(mx>=p.n)bad++;
    const P=new Float32Array(bin.buffer,bin.byteOffset+p.o[0],p.n*3);for(const v of P)if(!isFinite(v)||Math.abs(v)>60)bad++;}
  ok(bad===0,key+': indices, textures, finite positions ('+bad+' problems)');
}
const fm=JSON.parse(fs.readFileSync('assets/farm/farmfield.meta.json','utf8'));
for(let i=1;i<=8;i++)ok(fm.prims.some(p=>p.mat.startsWith('farmfield|n'+i+'~')),'bed '+i+' has its own crop part');
ok(fm.prims.some(p=>p.mat==='farmfield|n0~soil')&&fm.prims.some(p=>p.mat==='farmfield|n0~wood'),'soil and fence parts exist');
// farm.js logic in a stub engine
global.window=global;global.STORY={state:{clock:{hour:8},farm:null},items:{CAT:{},coins:()=>10,addCoins(d){this.c=(this.c||10)+d},add(id,n){(this.got=this.got||{})[id]=(this.got[id]||0)+n;return true},addXp(){}},life:{day:()=>3},emit(){} ,ui:{toast(){}},uikit:{itemArt:{}}};
const F=require('../js/story/farm.js');
{const it=fs.readFileSync('js/story/items.js','utf8');ok(['potato','carrot','cabbage','wheat'].every(k=>new RegExp('\n    '+k+': \{').test(it)),'produce items are defined in items.js')}
ok(Object.keys(STORY.uikit.itemArt).length===4,'produce has icons');
ok(F.BEDZ.length===8&&F.CROP.length===8,'eight beds');
// every bed is inside the fence and clear of the barn/shed/stall boxes
const [x0,x1,z0,z1]=F.FENCE,B=F.localBoxes();let clash=0;
for(const z of F.BEDZ){if(z-.5<z0||z+.5>z1||F.BX[0]<x0||F.BX[1]>x1)clash++;for(const b of B){if(/fence/.test(b[0]))continue;if(F.BX[0]<b[2]&&F.BX[1]>b[1]&&z-.46<b[6]&&z+.46>b[5])clash++}}
ok(clash===0,'beds sit inside the fence and clear of buildings ('+clash+')');
const gate=F.GATE;ok(!B.some(b=>/fence_w/.test(b[0])&&b[5]<gate[1]&&b[6]>gate[0]),'the gate opening is clear');
// the field sits on ground the real collision grid calls free
const d=JSON.parse(fs.readFileSync('data/district.json','utf8')),c=d.collide,raw=Buffer.from(c.bits,'base64'),w=JSON.parse(fs.readFileSync('data/story/world.json','utf8'));
const blocked=(x,z)=>{const ix=Math.floor(x-c.rect[0]),iz=Math.floor(z-c.rect[1]),i=iz*c.n+ix;return (raw[i>>3]>>(7-(i&7)))&1};
let bl=0,tot=0;for(let x=w.farm.x+x0;x<=w.farm.x+x1;x++)for(let z=w.farm.z+z0;z<=w.farm.z+z1;z++){tot++;if(blocked(x,z))bl++}
ok(bl===0,'the whole farm rectangle is free ground ('+bl+'/'+tot+' blocked cells)');
ok(w.places.some(p=>p.id==='farm'&&p.field),'the farm is a map place with a field');
// harvest + regrow
const me={x:F.C.x+7,z:F.C.z-8};
ok(F.progress(1)===1,'a fresh bed is ripe');
STORY.state.farm={h:{1:3+8/24}};ok(Math.abs(F.progress(1)-0)<1e-9,'a bed harvested now is unripe');
STORY.state.clock.hour=8+6;ok(F.progress(1)>.45&&F.progress(1)<.55,'it is half grown after 6 game hours');
STORY.state.clock.hour=8+12.1;ok(F.progress(1)===1,'ripe again after half a game day');
// trade goods
const rel=fs.readFileSync('js/story/relations.js','utf8');
ok(/farmer: \['potato'/.test(rel)&&/merchant: \[[^\]]*'potato'/.test(rel)&&/housekeeper: \[[^\]]*'carrot'/.test(rel),'farm produce is in the town traders\' goods');
for(const id of ['potato','carrot','cabbage'])ok(new RegExp(id+": \\['").test(rel),id+' has a hand-over line');
const cr=JSON.parse(fs.readFileSync('data/story/credits.json','utf8'));ok(/arobaco/.test(JSON.stringify(cr))&&/ahmagh2e/.test(JSON.stringify(cr)),'farm models are credited');
ok(/farm\.js/.test(fs.readFileSync('js/boot.js','utf8')),'farm.js is loaded');
ok(/setFixed/.test(fs.readFileSync('js/game.js','utf8')),'engine has always-on boxes');
const main=fs.readFileSync('js/story/main.js','utf8');ok(/S\.farm\.tick/.test(main)&&/S\.farm\.load/.test(main),'main.js ticks and loads the farm');
console.log(n-f+'/'+n+' ok');process.exit(f?1:0);
