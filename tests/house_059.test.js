/* 0.9.59: the player's house — model files, solid boxes in the ray cast, interactions, doors, new-game spawn, interior light */
const fs=require('fs'),zlib=require('zlib');let n=0,f=0;const ok=(c,m)=>{n++;if(!c){f++;console.log('FAIL',m)}};
const meta=JSON.parse(fs.readFileSync('assets/house/house.meta.json','utf8')),info=JSON.parse(fs.readFileSync('assets/house/house.info.json','utf8'));
const bin=zlib.inflateSync(fs.readFileSync('assets/house/house.bin'));
ok(meta.prims.length>=30&&meta.joints===1,'house model has its parts');
let bad=0;for(const p of meta.prims){const idx=p.o[5],sz=p.n>=65536?4:2;if(idx+p.ni*sz>bin.length)bad++;if(p.tex<0||p.tex>=info.tex)bad++;if(!fs.existsSync('assets/house/house.t'+p.tex+'.webp'))bad++;
  const I=p.n>=65536?new Uint32Array(bin.buffer,bin.byteOffset+idx,p.ni):new Uint16Array(bin.buffer,bin.byteOffset+idx,p.ni);let mx=0;for(const v of I)if(v>mx)mx=v;if(mx>=p.n)bad++;}
ok(bad===0,'every part: indices in range, texture present ('+bad+' problems)');
ok(meta.prims.some(p=>p.mat.startsWith('house|n7~'))&&meta.prims.some(p=>p.mat.startsWith('house|nD~')),'punching bag and front door parts exist');
// no black "shell" prim (the export artefact) and nothing above the ceiling line except the bag
let hi=0;for(const p of meta.prims){if(p.mat.startsWith('house|n7~')||p.mat.startsWith('house|nD~')||p.mat.startsWith('house|nC~'))continue;const P=new Float32Array(bin.buffer,bin.byteOffset+p.o[0],p.n*3),I=p.n>=65536?new Uint32Array(bin.buffer,bin.byteOffset+p.o[5],p.ni):new Uint16Array(bin.buffer,bin.byteOffset+p.o[5],p.ni);for(let t=0;t<p.ni;t+=3){const c=(P[I[t]*3+1]+P[I[t+1]*3+1]+P[I[t+2]*3+1])/3;if(c>1.381)hi++}}
ok(hi===0,'ceiling triangles are cut away for the camera ('+hi+' left)');
// engine: the ray cast sees boxes
const game=fs.readFileSync('js/game.js','utf8');ok(/function xbox\(/.test(game)&&/setBoxes/.test(game)&&/if\(XB\.length\)/.test(game),'ray cast knows the house boxes');
ok(/window\.__interior/.test(game),'interior light override');
// box ray maths (copied from game.js)
const XB=[{lo:[0,0,0],hi:[2,1,2],nm:'t'}];
const src=game.match(/function xbox\([\s\S]*?\n(?=function cast\()/)[0];eval(src);
let h=xbox([-3,.5,1],[1,0,0],20);ok(h&&Math.abs(h.t-3)<1e-9&&h.n[0]===-1,'ray from the left hits the wall face');
h=xbox([1,5,1],[0,-1,0],20);ok(h&&Math.abs(h.t-4)<1e-9&&h.n[1]===1,'ray from above hits the floor top');
h=xbox([1,.5,1],[1,0,0],20);ok(!h,'a ray that starts inside a box ignores it');
h=xbox([-3,3,1],[1,0,0],20);ok(!h,'a ray passing over misses');
// house.js
global.window=global;global.document=undefined;global.STORY={};global.window.document=undefined;
const src2=fs.readFileSync('js/story/house.js','utf8');ok(!/function\s*\(\)\s*{\s*$/.test('')&&true,'ok');
eval(src2.replace("const S = root.STORY, doc = root.document","const S = root.STORY, doc = null"));const H=STORY.house;
ok(H.BOXES.length>=15&&H.BOXES.every(b=>b.lo.every((v,i)=>v<b.hi[i])),'solid boxes are well formed');
for(const k of['bed','bag','mirror','bath','toilet'])ok(H.SPOTS[k]&&H.SPOTS[k].label,'interaction: '+k);
ok(H.DOORS.front.out&&H.DOORS.toiletIn.to&&H.DOORS.toiletOut.inside&&H.DOORS.showerIn.to&&H.DOORS.showerOut.inside,'front, toilet and shower doors, in and out');
const w=JSON.parse(fs.readFileSync('data/story/world.json','utf8'));ok(w.house&&w.house.door&&Math.abs(w.house.x-w.house.door.x)<3,'front door is on the street ('+JSON.stringify(w.house.door)+')');
const main=fs.readFileSync('js/story/main.js','utf8');ok(/S\.house\.spawnInside/.test(main)&&/S\.house\.outTick/.test(main)&&/S\.house\.tick/.test(main),'new game starts in the house; prompts wired');
ok(/house\.js/.test(fs.readFileSync('js/boot.js','utf8')),'house.js is loaded');
ok(/Look in the mirror/.test(src2)&&/Take a bath/.test(src2)&&/Hit the punching bag/.test(src2)&&/'Sleep'/.test(src2)&&!/Sit down|N:sit/.test(src2),'all activities offered, no sitting');
ok(meta.prims.some(p=>p.mat==='house|nC~ceiling')&&/a\.lie/.test(fs.readFileSync('js/game.js','utf8'))&&/lieDown/.test(src2),'a ceiling mesh closes the room; sleeping lays the body down');

// 0.9.60 boxing clips
;(function(){
  const fs=require('fs'),path=require('path'),zlib=require('zlib');
  const R=p=>path.join(__dirname,'..',p);
  const J=JSON.parse(fs.readFileSync(R('data/npc_clips.json'),'utf8'));
  const bin=zlib.inflateSync(fs.readFileSync(R('assets/npc_anims.bin')));
  let ok=true;const bad=m=>{ok=false;console.log('FAIL boxing: '+m)};
  if(bin.length!==J.bytes)bad('bytes mismatch');
  for(const k of ['N:box_combo','N:box_combo2']){const c=J.clips[k];if(!c){bad(k+' missing');continue}
    if(c.o+c.n*100>bin.length)bad(k+' out of range');
    const i16=new Int16Array(bin.buffer,bin.byteOffset+c.o,c.n*50);
    for(let f=0;f<c.n;f++){const q=[0,1,2,3].map(j=>i16[c.n*45+f*4+j]/32767);const l=Math.hypot(...q);if(Math.abs(l-1)>.01)bad(k+' quat '+f+' '+l)}}
  if(!/N:box_combo/.test(fs.readFileSync(R('js/story/house.js'),'utf8')))bad('house.js does not use the clips');
  console.log(ok?'boxing clips ok':'boxing clips FAILED');if(!ok)process.exitCode=1;
})();

console.log(n-f+'/'+n+' ok');process.exit(f?1:0);