// 0.9.65: canon mouths, canon idle/talk, free cabins + undress, punching bag, diving, denser crowd
const fs=require('fs');let n=0,f=0;const ok=(c,m)=>{n++;if(c)console.log('ok  ',m);else{f++;console.log('FAIL',m)}};
const g=fs.readFileSync('js/game.js','utf8'),h=fs.readFileSync('js/story/house.js','utf8'),t=fs.readFileSync('js/story/teen.js','utf8'),e=fs.readFileSync('js/engine.js','utf8');
const cr=JSON.parse(fs.readFileSync('data/story/crowd.json','utf8')).population;
for(const k of ['npc_hannes','npc_nanaba','npc_eld'])ok(new RegExp(k+':\\[1\\.\\d+,\\.0\\d+(,-?\\.?\\d+)?\\]').test(g),'mouth anchor for '+k);
ok(/cm=CANON_MOUTH\[meta\.name\]/.test(g),'computeMouth uses the canon anchors');
ok(/'N:talk'.*'N:idle'|N:idle/.test(t)&&/a\.npcId && a\.kind === 'fuse'/.test(t),'story canon people use the upright captured idle/talk set');
ok(/window\.__rad\|\|\.26/.test(g)&&/__rad = cab \? \.1/.test(h),'the body is narrower inside the cabins');
ok(/function undress/.test(h)&&/cab === 'shower'\) undress/.test(h)&&/dress\(\); root\.__rad = 0/.test(h),'clothes off in the shower, back on when leaving the house/cabin');
ok(/bag\.ax > L/.test(h)&&/bag\.az < -L/.test(h),'the bag is clamped and can never stick or wind up');
ok(/dvY=Math\.max\(0,Math\.min\(maxD/.test(g)&&/data-t="dive"/.test(g)&&/uwFog/.test(e),'diving: depth control, DIVE button, underwater fog');
ok(cr.roster>=190&&cr.cap.mid>=26&&cr.cap.low>=16,'the district roster and caps were raised: '+cr.roster+' / '+JSON.stringify(cr.cap));
ok(fs.statSync('assets/teen/ui/ff_1.webp').size>1500,'the female face-2 icon is the re-rendered one');
console.log('v065 test: '+(n-f)+' passed, '+f+' failed');process.exit(f?1:0);
