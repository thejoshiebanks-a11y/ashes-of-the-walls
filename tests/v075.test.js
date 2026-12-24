const fs = require('fs'), assert = require('assert'), R = __dirname + '/..'; const rd = f => fs.readFileSync(R + '/' + f, 'utf8'); let n = 0; const t = (m, f) => { f(); n++; };
t('version 0.9.75 and farmwork in boot list before stable', () => { const b = rd('js/boot.js'); assert(/VERSION = '0\.9\.75'/.test(b)); assert(b.indexOf('farmwork.js') > 0 && b.indexOf('farmwork.js') < b.indexOf('stable.js')); });
t('farm jobs: every rank job names a real physical job with par time', () => {
  globalThis.STORY = { on() { } }; delete require.cache[require.resolve(R + '/js/story/farmwork.js')]; const FW = require(R + '/js/story/farmwork.js');
  const src = rd('js/story/stable.js'), ids = [...src.matchAll(/fw: '(\w+)'/g)].map(m => m[1]); assert.strictEqual(ids.length, 8);
  for (const id of ids) { const j = FW.JOBS[id]; assert(j, id); assert(FW.total(j) >= 3); assert(FW.par(j) > 30); for (const l of j.legs) { assert(l.prop && l.a.length && l.b.length); } } });
t('keeper head: live head layer off, no camera glance', () => { assert(/actor\.live = false; actor\.lookCam = false/.test(rd('js/story/stable.js'))); });
t('call button clear of joystick, minimap, jump', () => { const s = rd('js/story/stable.js'); assert(/\.hz-call\{position:fixed;left:62%/.test(s)); });
t('portraits: studio + validation', () => { const g = rd('js/story/gmenu.js'); assert(/FACES\.studio/.test(g) && /FACES\.valid/.test(g)); });
t('opening narration speaks Japanese', () => { const a = rd('js/story/arrival.js'); assert(/S\.voice\.speak\('narr'/.test(a)); });
t('Hannes mouth x nudge', () => { assert(/npc_hannes:\[1\.683,\.05,-\.005\]/.test(rd('js/game.js'))); });
console.log(n + ' checks passed');
