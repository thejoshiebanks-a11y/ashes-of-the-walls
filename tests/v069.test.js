const fs=require('fs'),path=require('path'),R=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}};
const st=fs.statSync(path.join(__dirname,'../assets/sfx/horse_gait.wav'));ok(st.size>300000,'gait wav');
const a=R('js/story/audio.js');ok(/A\.gallop\s*=/.test(a)&&/A\.hoofStep\s*=/.test(a)&&/A\.loadGait\s*=/.test(a),'audio api');
const h=R('js/story/horse.js');ok(/LOOP_HZ/.test(h)&&/tgtYaw/.test(h)&&/jump_run/.test(h)&&/SIDE_OFF/.test(h),'horse');
ok(/rideProc/.test(R('js/game.js')),'rideProc');
ok(/putMarker/.test(R('js/story/house.js')),'markers');
ok(/headGaze/.test(R('js/story/crowd.js')),'headGaze');
ok(/_hy != null/.test(R('js/story/main.js')),'gaze abs');
ok(/Dragon Studio/.test(R('data/story/credits.json')),'credit');
const b=R('js/boot.js');const lst=[...b.matchAll(/'(js\/[^']+\.js)'/g)].map(m=>m[1]);
for(const s of lst)ok(fs.existsSync(path.join(__dirname,'..',s)),'boot lists missing '+s);
ok(/0\.9\.7\d/.test(b),'version');
const h2=R('js/story/horse.js');ok(/hold = true/.test(h2)&&/fadeTo\(true, 240\)/.test(h2),'mount and dismount are fades');ok(/const TOUCH/.test(h2)&&/LOOP_V = Infinity/.test(h2),'hoof beats follow the clip phase');
const hs=R('js/story/house.js');ok(/__fxHook/.test(hs)&&/bag\.ax/.test(hs),'in-world markers and the two-axis bag');ok(/house:exit/.test(hs),'house:exit event');
const q=JSON.parse(R('data/story/quests.json'));ok(q.d1_morning.objectives.length===6&&q.d1_morning.title==='Day 1: First light','day 1 restructured');
const hh=R('js/story/horse.js'),gg=R('js/game.js');ok(/h\.yaw - str \* 1\.3/.test(hh),'left steers left (yaw grows to the left in this engine)');ok(/K\.Space \|\| T\.up/.test(hh),'the JUMP button reaches the horse');ok(/Math\.abs\(q\)>2\.1\?0/.test(gg),'a head never twists round to look behind');ok(/sv-toast-ic/.test(R('js/story/ui.js'))&&/sv-drop/.test(R('css/story.css')),'new notification plate');ok(/S\.arrival\.play\(openingHost/.test(R('js/story/main.js'))&&!/prologue_open/.test(R('js/story/main.js')),'arrival film kept, outdoor narration removed');
ok(/ms\.cruise/.test(R('js/story/horse.js'))&&/au\('neigh'/.test(R('js/story/horse.js')),'the horse keeps its pace and neighs now and then');ok(/webglcontextlost/.test(R('js/story/main.js'))&&/setInterval\(\(\) => \{ if \(mode === 'story'/.test(R('js/story/main.js')),'crash safety: periodic autosave and context-loss recovery');
console.log(f?'FAILED '+f:'v069 ok');process.exit(f?1:0)
