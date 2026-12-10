/* 0.9.58: boats pass UNDER every bridge (the engine lowers the upper works), the boat crews ride on the deck, the clock is 24 h = 1 real hour */
const fs=require('fs'),assert=require('assert');let n=0,f=0;const ok=(c,m)=>{n++;if(!c){f++;console.log('FAIL',m)}};
const eng=fs.readFileSync('js/engine.js','utf8'),game=fs.readFileSync('js/game.js','utf8');
const J=JSON.parse(fs.readFileSync('data/district.json','utf8'));
const m=eng.match(/const BRIDGES=(\[\[.*?\]\]);/);ok(!!m,'bridge table exists');const BR=eval(m[1]);
const L=J.canalPath.cum[J.canalPath.cum.length-1];
// the same maths as Engine.updateBoats
function k(s,bob){let kk=1;for(const br of BR){const hl=16.5+(br[1]-br[0])/2,mid=(br[0]+br[1])/2;let dd=Math.abs(s-mid);dd=Math.min(dd,L-dd);const w=Math.min(1,Math.max(0,(hl+6-dd)/6)),tk=(br[2]-.45-Math.abs(bob))/4.75;const kb=1+(Math.min(1,tk)-1)*w*w*(3-2*w);if(kb<kk)kk=kb}return kk}
let worst=-9,clash=0;
for(let s=0;s<L;s+=.25)for(const bob of[0,.07,-.07]){const kk=k(s,bob);
  for(const br of BR){const half=14+(br[1]-br[0])/2+.0,mid=(br[0]+br[1])/2;let dd=Math.abs(s-mid);dd=Math.min(dd,L-dd);
    // boat footprint (28 m long hull, cabin -15.6..13) overlaps the deck span when |s-mid| < 15.6 + span/2
    if(dd<15.6+(br[1]-br[0])/2){const top=4.75*kk+Math.abs(bob);worst=Math.max(worst,top-br[2]);if(top>br[2]-.2)clash++}}}
ok(clash===0,'no boat roof ever reaches a bridge deck ('+clash+' clashes, worst margin '+(3.2-worst-3.2).toFixed(2)+')');
ok(k(0.0,0)===1||BR.every(b=>b[0]>20),'far from every bridge the boat is not squashed');
ok(/boats\.js/.test(fs.readFileSync('js/boot.js','utf8')),'boats.js is loaded');
ok(/hour=\(hour\+dt\*24\/3600\)%24/.test(game),'24 hours = 3600 real seconds');
ok(!/Move me to my objective/.test(fs.readFileSync('js/story/gmenu.js','utf8')),'the objective teleport button is gone');
ok(!/fastTravel|stuck:/.test(fs.readFileSync('js/story/main.js','utf8')),'no fast-travel left');
ok(/if\(a\.swim\)return\['SWIM',1\]/.test(game),'actors swim when in water');
ok(/CH_crowd_\//.test(game)||/\^CH_crowd_/.test(game),'monk mouth rule');
// crew placement maths
global.window=global;global.STORY={};eval(fs.readFileSync('js/story/boats.js','utf8'));const B=STORY.boats;
const xf={R:[[0,0,1],[0,1,0],[-1,0,0]],px:10,py:-3.5,pz:20};const p=B.place(xf,{x:2,y:1,z:5});
ok(Math.abs(p.x-15)<1e-9&&Math.abs(p.y-(-2.5))<1e-9&&Math.abs(p.z-18)<1e-9,'crew spot maps onto the moving deck');
ok(B.SPOTS.big.length>=3&&B.SPOTS.row.length===1,'big boats have a captain and deckhands, row boats a rower');
console.log(n-f+'/'+n+' ok');process.exit(f?1:0);
