const fs=require('fs'),assert=require('assert');
const rd=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const t=(n,f)=>{try{f();console.log('ok',n)}catch(e){console.log('FAIL',n,e.message);process.exitCode=1}};
t('horse turning model',()=>{const s=rd('js/story/horse.js');assert(/turnMax/.test(s));assert(/h\.vd/.test(s));assert(/\.34/.test(s))});
t('voice unlock retries',()=>{const s=rd('js/story/voice.js');assert(/_real/.test(s));assert(!/once:\s*true/.test(s))});
t('arrival retry',()=>{assert(/_real/.test(rd('js/story/arrival.js')))});
t('carry pose',()=>{const s=rd('js/game.js');assert(/const CARRY=/.test(s));assert(/carryW/.test(s))});
t('farm world props',()=>{const s=rd('js/story/farmwork.js');assert(/Stall_Cart_Empty/.test(s));assert(/carryW/.test(s))});
t('version',()=>assert(/0\.9\.76/.test(rd('js/boot.js'))));
