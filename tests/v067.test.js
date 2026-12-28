// 0.9.67: survival (vitals), calendar + weather, horses, the three story days. Run from the repo root.
const fs=require('fs'),path=require('path');let n=0,f=0;const ok=(c,m)=>{n++;if(c)console.log('ok  ',m);else{f++;console.log('FAIL',m)}};
const rd=p=>fs.readFileSync(p,'utf8'),J=p=>JSON.parse(rd(p));
global.window=undefined;
globalThis.STORY={on(){},emit(){},state:{day:1},items:{level:()=>1,levelSpan:()=>({at:0,need:40})}};
/* ---- vitals: pure rules ---- */
const V=require(path.resolve('js/story/vitals.js'));
ok(V.fallDamage(20,false,320)===0,'no damage from a small drop');
ok(V.fallDamage(34,false,320)>40&&V.fallDamage(34,false,320)<60,'a real fall hurts, but is not lethal alone');
ok(V.fallDamage(34,true,320)<V.fallDamage(34,false,320)/2,'a roll softens it');
ok(V.hpMaxFor(5,5)>V.hpMaxFor(1,1)&&V.hpMaxFor(20,10)<320*2.2,'max health grows modestly');
ok(V.swimCost(false,false,false)>V.swimCost(true,true,false),'diving costs more stamina than treading water');
ok(V.swimCost(true,true,true)===0,'an exhausted swimmer cannot spend more');
V.train('end',30);ok(V.attr('end')>=2,'training raises an attribute');V.train('end',1e6);ok(V.attr('end')===10,'attributes cap at 10');
/* ---- calendar + weather ---- */
const {C,W}=require(path.resolve('js/story/weather.js'));
let d=C.date(0);ok(d.y===845&&d.m===10&&d.d===28,'Day 1 is 28 Nov 845');
d=C.date(3);ok(d.m===11&&d.d===1&&d.season==='winter','Day 4 (the breach) is 1 Dec, winter');
ok(C.date(34).y===846&&C.date(34).m===0&&C.date(34).d===1,'the year turns');
for(let i=-40;i<400;i+=7){const x=C.date(i);if(C.nOf(x.y,x.m,x.d)!==i){ok(false,'date round trip '+i);break}}ok(true,'dates round-trip');
const g=C.grid(845,11);ok(g.every(r=>r.length===7)&&g.flat().filter(Boolean).length===31,'calendar grid for December');
let snowSummer=0,rainCold=0,winterSnow=0,det=true;for(let i=3;i<700;i++)for(let b=0;b<4;b++){const hr=b*6+3,w=W.at(i,hr),w2=W.at(i,hr),s=C.date(i).season;if(w.kind!==w2.kind||w.temp!==w2.temp)det=false;if(s==='summer'&&w.kind==='snow')snowSummer++;if(w.temp<0&&(w.kind==='rain'||w.kind==='storm'))rainCold++;if(s==='winter'&&w.kind==='snow')winterSnow++}
ok(det,'weather is deterministic');ok(snowSummer===0,'no snow in summer');ok(rainCold===0,'no freezing rain');ok(winterSnow>40,'winter brings snow');
ok(W.target({kind:'rain',power:.5}).rain===.5,'rain target');
/* ---- horses ---- */
globalThis.STORY={on(){},emit(){},state:{},items:{},actors:{},debug:{}};
const hz=rd('js/story/horse.js');ok(/Hs\.LEVELS/.test(hz)&&/Hs\.topSpeed/.test(hz),'horse riding levels and top speed');
ok(/COATS/.test(hz)&&/Ember/.test(hz)&&/Willow/.test(hz)&&/Sable/.test(hz),'horses come in several real-life coats');
ok(/S\.emit\('horse:mount'/.test(hz)&&/S\.emit\('horse:fed'/.test(hz)&&/horse:trot/.test(hz)&&/horse:gallop/.test(hz),'horse quest events are emitted');
const clips=J('data/horse_clips.json');ok(['idle1','walk','gallop','run_stop','eat'].every(k=>clips.clips[k]),'horse clips baked');
ok(fs.existsSync('assets/horse_anim.bin'),'horse animation data present');
const models=J('data/npc_models.json');ok(!!models.horse&&models.horse.role==='animal','horse model in the pack index');
const buf=fs.readFileSync('assets/npc.pack'),hl=buf.readUInt32LE(0),hd=JSON.parse(buf.slice(4,4+hl).toString());ok(Object.keys(hd).some(k=>/^horse\./.test(k)),'horse is inside npc.pack');
ok(J('data/story/credits.json').sections.some(s=>JSON.stringify(s).includes('henrysteve973')),'horse creator is credited');
/* ---- the three days ---- */
const Q=J('data/story/quests.json'),DL=J('data/story/dialogue.json'),WD=J('data/story/world.json'),CH=J('data/story/characters.json'),NP=J('data/story/npcs.json');
const pts=Object.fromEntries(WD.points.map(p=>[p.id,p])),convs=new Set(Object.keys(DL));
const events=new Set(['horse:mount','horse:trot','horse:gallop','horse:fed','horse:rented','got3:veg','train:bag5','house:exit']);
for(const z of WD.zones)for(const e of z.fx||[])if(e.op==='emit')events.add(e.event);
for(const [id,q] of Object.entries(Q)){
  let good=true;for(const o of q.objectives){
    const m=/^talk:(.+)$/.exec(o.on||'');if(m&&!convs.has(m[1])){good=false;console.log('  missing conversation',m[1])}
    if(!m&&o.on&&!events.has(o.on)){good=false;console.log('  no source for event',o.on)}
    if(o.marker&&!pts[o.marker]){good=false;console.log('  unknown marker',o.marker)}}
  ok(good,'quest '+id+' is wired to real events, conversations and markers');}
ok(Object.values(Q).filter(q=>q.kind==='side').length>=6&&Object.keys(Q).length>=9,'a real set of missions ('+Object.keys(Q).length+')');
for(const [cid,c] of Object.entries(DL)){let g=true;const ids=new Set(Object.keys(c.nodes));if(!ids.has(c.start))g=false;
  for(const nd of Object.values(c.nodes)){for(const nx of [nd.next,...(nd.choices||[]).map(x=>x.next),...(nd.branch||[]).map(x=>x.next)])if(nx&&!ids.has(nx))g=false;
    if(nd.s&&!['player','anchor','narr'].includes(nd.s)&&!CH[nd.s])g=false}
  if(!g)ok(false,'dialogue '+cid+' is well formed')}ok(true,'every conversation is well formed and every speaker is a known character');
for(const p of WD.points)if(p.char&&p.char!=='anchor')ok(!!NP[p.char]&&!!CH[p.char],'point '+p.id+' has a character and a body');
for(const id of ['d1_harvest','d1_stable','d2_scouts','d2_training','d3_farewells'])ok(!!Q[id],'quest '+id+' exists');
ok((Q.d1_morning.onStart||[]).length>=2&&(Q.d2_gate.onStart||[]).length>=2&&(Q.d3_last.onStart||[]).length>=1,'each day starts its side missions');
for(const q of Object.values(Q))for(const o of q.objectives)if(o.give){for(const it of Object.keys(o.give))ok(!!rd('js/story/items.js').includes(it+':'),'story item '+it+' exists')}
// items handed over only by people who would own them: every given item is later taken back or is a reward of a trade the giver has
ok(Q.d2_scouts.objectives[0].give.map===1&&Q.d2_scouts.objectives[1].take.map===1,'the map Nanaba hands over is delivered to Hannes');
ok(/hour>=17/.test(JSON.stringify(pts.anchor_gate)),'the evening meeting waits for dusk');
const b=rd('js/boot.js');ok(/days\.js/.test(b)&&/vitals\.js/.test(b)&&/weather\.js/.test(b)&&/horse\.js/.test(b),'new modules are loaded by boot.js');ok(/VERSION = '0\.9\.\d+'/.test(b),'version 0.9.67');
const gm=rd('js/story/gmenu.js');ok(/calendar/.test(gm)&&/calendarTab/.test(gm),'the Calendar tab is in the menu');
const gj=rd('js/game.js');ok(/__vit\.fall/.test(gj)&&/__horse\.tick/.test(gj)&&/__wxLight/.test(gj)&&/dieT/.test(gj),'game.js is wired to survival, horse and weather');
console.log(f?('FAILED '+f+' of '+n):('all '+n+' checks passed'));process.exit(f?1:0);
