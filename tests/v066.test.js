// 0.9.66: bag swing, story people leave, new townswomen, farm outfit NPC-only, Marco/Mina removed
const fs=require('fs');let n=0,f=0;const ok=(c,m)=>{n++;if(c)console.log('ok  ',m);else{f++;console.log('FAIL',m)}};
const h=fs.readFileSync('js/story/house.js','utf8'),m=fs.readFileSync('js/story/main.js','utf8'),t=fs.readFileSync('js/story/teen.js','utf8'),c=fs.readFileSync('js/story/crowd.js','utf8'),au=fs.readFileSync('js/story/audio.js','utf8');
const models=JSON.parse(fs.readFileSync('data/npc_models.json','utf8'));
ok(/bag\.th < -\.15/.test(h)&&/SIDE = \[/.test(h)&&/audio\.punch/.test(h),'bag swings both ways, differently per strike, with a punch sound');
ok(/A\.punch = safe/.test(au),'punch sound exists');
ok(/function sendAway/.test(m)&&/lastStoryNpc/.test(m),'story people walk away after a talk');
ok(!!models.npc_witch&&!!models.npc_maid&&!models.npc_marco&&!models.npc_mina,'witch + maid present, Marco/Mina gone from the pack');
ok(/npc_witch/.test(c)&&/npc_maid/.test(c)&&!/npc_marco|npc_mina/.test(c),'crowd uses the new women and not the removed soldiers');
ok(/npc: true/.test(t)&&/\(all \|\| !x\.o\.npc\)/.test(t),'the farm outfit is NPC-only (not listed in the creator)');
const buf=fs.readFileSync('assets/npc.pack'),hl=buf.readUInt32LE(0),hd=JSON.parse(buf.slice(4,4+hl).toString());
ok(!Object.keys(hd).some(k=>/^npc_(marco|mina)\./.test(k))&&Object.keys(hd).some(k=>k==='npc_maid.bin')&&Object.keys(hd).some(k=>k==='npc_witch.bin'),'pack index matches');
console.log('v066 test: '+(n-f)+' passed, '+f+' failed');process.exit(f?1:0);
