// Footstep sensor (one sound per real foot landing, any frame rate), speech phrasing and subtitle pacing.
const fs=require('fs'),path=require('path'),R=path.resolve(__dirname,'..');
global.window=undefined; globalThis.STORY={}; const S=STORY; let fails=0; const ok=(c,m)=>{ if(!c){fails++;console.error('FAIL',m)} else console.log('ok  ',m)};
let heard=[]; S.audio={foot:(run,w,v)=>heard.push([run,w,v])}; S.actors={player:{x:0,z:0}};
let clock=0; globalThis.performance={now:()=>clock*1000};
const ST=require(R+'/js/story/steps.js');
const mkM=()=>({W:[new Float32Array(16),new Float32Array(16),new Float32Array(16)],id:n=>({'Bip001 L Foot':0,'Bip001 R Foot':1,'Bip001 Head':2}[n]??-1)});
const ID=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function run(fps,secs,hz,speed,isPlayer){                      // a runner: each foot is lifted and lands once per stride cycle (hz cycles/s, feet half a cycle apart)
  heard=[]; ST.count=0; ST.playerGround=true; const a={isPlayer,x:0,z:0,gy:0,speed:1,onPose:null}, M=mkM(); let t=0,steps=0;
  ST.onStep=()=>steps++; clock=0;
  for(let f=0;f<fps*secs;f++){ t=f/fps; clock=t; a.x+=speed/fps; const yl=.08+.16*Math.max(0,Math.sin(2*Math.PI*hz*t)), yr=.08+.16*Math.max(0,Math.sin(2*Math.PI*hz*t+Math.PI));
    M.W[0][13]=yl; M.W[1][13]=yr; M.W[2][13]=1.5; ST.sense(a,M,ID); }
  return isPlayer?steps:heard.length;
}
for(const fps of [30,60,120]){ const n=run(fps,4,2.5,6,true); ok(Math.abs(n-20)<=2,'player running 2.5 cycles/s at '+fps+' fps: '+n+' steps in 4 s (2 per cycle = 20)'); }
const w=run(60,4,1.0,1.4,true); ok(Math.abs(w-8)<=1,'walking: '+w+' steps in 4 s (8)');
const air=(()=>{ST.playerGround=false;let s=0;ST.onStep=()=>s++;const a={isPlayer:true,x:0,z:0,gy:0,speed:1},M=mkM();for(let f=0;f<240;f++){clock=f/60;a.x+=.1;M.W[0][13]=.08+.16*Math.max(0,Math.sin(2*Math.PI*2.5*clock));M.W[1][13]=.08+.16*Math.max(0,Math.sin(2*Math.PI*2.5*clock+Math.PI));M.W[2][13]=1.5;ST.sense(a,M,ID)}return s})(); ok(air===0,'no footsteps while airborne');
S.actors.player={x:2,z:0}; const near=run(60,4,1.2,1.4,false); ok(near>=6&&near<=11,'a person walking 2 m away is heard: '+near); S.actors.player={x:40,z:0}; ok(run(60,3,1.2,1.4,false)===0,'nobody is heard from 40 m away');
S.actors.player={x:2,z:0}; ok(run(60,3,.01,0,false)===0,'standing still makes no sound');
// voice phrasing
globalThis.localStorage={getItem:()=>null,setItem(){}}; globalThis.speechSynthesis={getVoices:()=>[{name:'Kyoko (Enhanced)',lang:'ja-JP'},{name:'Kyoko',lang:'ja-JP'}],speak:u=>{u.onstart&&setTimeout(u.onstart,5);setTimeout(()=>u.onend&&u.onend(),20)},cancel(){},addEventListener(){}}; globalThis.SpeechSynthesisUtterance=function(t){this.text=t};
S.fmt=t=>t; S.audio.duck=()=>{}; const V=require(R+'/js/story/voice.js');
const c=V.chunks('こんにちは、エレン。どこへ行くの？ 急げ！ えっと…そうだな。'); ok(c.length>=4&&c.some(x=>x.q)&&c.some(x=>x.x)&&c.some(x=>x.el),'a line is phrased: '+c.map(x=>x.t).join(' | ')); ok(c.every(x=>x.t.length<=30),'no phrase is long enough to stutter'); ok(c.at(-1).last,'last phrase flagged');
let got=null; const spoken=[]; speechSynthesis.speak=u=>{spoken.push(u.text);setTimeout(()=>u.onstart&&u.onstart(),5);setTimeout(()=>u.onend&&u.onend(),25)};
V.speak('eren','待て。行くぞ！','',x=>got=x); 

// 0.9.46: recorded samples, quiet levels, listening idle, prop drop, camera guard (source-level checks on the shipped files)
const srcOf=f=>fs.readFileSync(R+'/'+f,'utf8');
ok(fs.statSync(R+'/assets/audio/sfx.mp3').size>20000&&fs.statSync(R+'/assets/audio/ari.mp3').size>5000,'recorded step/breath bank and the arigatou clip are shipped');
ok(/\(run \? \.2 : \.11\)/.test(srcOf('js/story/audio.js'))&&/g\.gain\.value = \.07/.test(srcOf('js/story/audio.js')),'recorded steps and breath are mixed quietly');
ok(/t\.listen \? /.test(srcOf('js/story/crowd.js'))&&/C\.setTalk/.test(srcOf('js/story/crowd.js')),'a person stands and listens while you answer');
ok(/function putDown/.test(srcOf('js/story/crowd.js'))&&/n\.q\[0\]\.drop = 1/.test(srcOf('js/story/crowd.js'))&&/if \(t\.drop\) pickUp/.test(srcOf('js/story/crowd.js')),'carried things are put down before talking and picked up after');
ok(/clearOfBodies/.test(srcOf('js/story/main.js'))&&/speakOn/.test(srcOf('js/game.js')),'the talk camera avoids bodies; a speaking head nods');
(async()=>{ await new Promise(r=>setTimeout(r,400)); ok(got&&got.dur>.5&&got.dur<6,'subtitle is told when speech starts, with its length: '+(got&&got.dur)); ok(spoken.join('|')==='待て|行くぞ','phrases are spoken in order, once each: '+spoken.join('|'));
 console.log(fails?fails+' FAILED':'all passed'); process.exit(fails?1:0)})();
