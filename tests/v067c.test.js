// 0.9.67c: the arrival cinematic after character creation; the close horse camera and real hoof beats. Run from the repo root.
const fs=require('fs'),path=require('path');let n=0,f=0;const ok=(c,m)=>{n++;if(c)console.log('ok  ',m);else{f++;console.log('FAIL',m)}};
const rd=p=>fs.readFileSync(p,'utf8');
global.window=undefined;globalThis.STORY={on(){},emit(){}};
const AR=require(path.resolve('js/story/arrival.js'));
ok(AR.SHOTS.length>=4&&AR.SHOTS[0].title===true,'the arrival has several authored shots and opens on the YEAR 845 shot');
ok(AR.SHOTS.every(s=>s.dur>=5&&s.a&&s.b&&s.anchor&&s.a.p.length===3),'every shot has a start, an end and a place to load the town');
ok(AR.SHOTS.every((s,i,a)=>i===0||s.hour>=a[i-1].hour),'the light climbs from first light, never backwards');
const p0=AR.pose(AR.SHOTS[0],0,0),p1=AR.pose(AR.SHOTS[0],1,0);
ok(p1.pos[1]>p0.pos[1]+10&&p1.fov<p0.fov,'the first shot cranes up the Wall and tightens');
const hs=AR.homeShot(-179.5,-185,-176,-186,0);
ok(hs.last&&Math.hypot(hs.b.p[0]+176,hs.b.p[2]+186)<Math.hypot(hs.a.p[0]+176,hs.a.p[2]+186)-8,'the last shot pushes in toward your own door');
ok(hs.b.p[1]<hs.a.p[1]&&hs.b.f<hs.a.f,'it settles to eye level and tightens at the door');
const ar=rd('js/story/arrival.js'),mi=rd('js/story/main.js'),bt=rd('js/boot.js');
ok(/YEAR/.test(ar)&&/845/.test(ar)&&/WALL MARIA/.test(ar)&&/シガンシナ区/.test(ar),'the title card carries YEAR 845, the district and its name in Japanese');
ok(/pointerdown/.test(ar)&&/run\.dead/.test(ar),'a tap skips it');
ok(/UI\.fadeTo\(false/.test(ar)&&/UI\.fadeTo\(true/.test(ar),'the story fade is lifted for the film and handed back black for the room');
ok(/S\.arrival\.play\(openingHost/.test(mi)&&mi.indexOf('S.arrival.play')<mi.indexOf('S.house.spawnInside',mi.indexOf('S.arrival.play'))&&!/prologue_open/.test(mi),'the arrival film plays, then the room opens; the outdoor narration is gone');
ok(!/flyover/.test(bt),'boot.js asks for no file that is not in the release');ok(/arrival\.js/.test(bt),'the script is loaded');
ok(/stopMusic/.test(ar)&&/AU\.music\('title'\)/.test(ar)&&/stampHit/.test(ar)&&/AU\.bell/.test(ar),'the title score, bell and the stamp hit are cued');
ok(!/AU\.crowd\(/.test(ar)&&!/AU\.thud\(/.test(ar),'no panic or Titan sounds are used in a peaceful scene');
/* horses: camera and sound */
const hz=rd('js/story/horse.js'),au=rd('js/story/audio.js');
const m=hz.match(/cam\(\.6 \+ arc \+ clamp\(h\.v \/ 7, 0, 1\) \* \.2, -\.04/);
ok(!!m,'the riding camera is the close over-the-shoulder one');
ok(/_pre = \[root\.__camK, root\.__camH\]/.test(hz)&&/root\.__camK = pr\[0\]/.test(hz),'the on-foot lens is remembered and restored after dismounting');
const GB=eval('('+hz.match(/const GAIT_BEATS = (\{[^;]*\});/)[1]+')');
ok(GB.walk.filter(b=>b[1]).length===4&&GB.gallop.filter(b=>b[1]).length===3,'walk is a four-beat gait, gallop a three-beat one with a gap');
ok(GB.gallop.every((b,i,a)=>i===0||b[0]>a[i-1][0]),'beats are in order inside a stride');
ok(/A\.hoof = safe/.test(au)&&/A\.tack = safe/.test(au)&&/'sine', 105/.test(au),'the hoof is a layered thud + knock + iron + scuff, with bridle tack');
/* the beat scheduler, run on its own */
const src=hz.match(/function hoofSound\(h, dt, g\) \{[\s\S]*?\n  \}\n/)[0], tsrc=hz.match(/const TOUCH = [^\n]*/)[0];
let hits=[];const S2={farm:null,audio:{hoofStep:(p,k)=>hits.push(p),tack(){}}},Hs2={_px:0,_pz:0},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),au2=(nm,a,b)=>{try{S2.audio[nm]&&S2.audio[nm](a,b)}catch(e){}};
const CL={fps:24,clips:{walk:{frames:25},gallop:{frames:24}}};
const run=new Function('S','Hs','clamp','au','GAIT_BEATS','CL',tsrc+'\n'+src+'\nreturn hoofSound')(S2,Hs2,clamp,au2,GB,CL);
const mk=c=>({x:3,z:0,seed:.5,rider:'player',an:{cur:c,t:0,f:1}});
const hh=mk('walk');for(let i=0;i<101;i++){hh.an.t+=.01;run(hh,.01,'walk')}
ok(hits.length>=3&&hits.length<=5,'a walking horse strikes four times a stride, read from the clip phase (got '+hits.length+')');
hits=[];const g2=mk('gallop');for(let i=0;i<97;i++){g2.an.t+=.01;run(g2,.01,'gallop')}
ok(hits.length>=3&&hits.length<=5,'a gallop strikes four times a stride, locked to the legs (got '+hits.length+')');
hits=[];const g3=mk('gallop');for(let i=0;i<194;i++){g3.an.t+=.01;run(g3,.005,'gallop')}
ok(hits.length>=7&&hits.length<=9,'twice the playback speed gives twice the beats (got '+hits.length+')');
console.log(f?('FAILED '+f+' of '+n):('all '+n+' checks passed'));process.exit(f?1:0);
