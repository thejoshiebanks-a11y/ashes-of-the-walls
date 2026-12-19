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
ok(/0\.9\.69/.test(b),'version');
console.log(f?'FAILED '+f:'v069 ok');process.exit(f?1:0)
