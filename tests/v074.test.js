// 0.9.74: camera safety, anchor first, navy outfit thumbs + locks, skirt/trouser skinning, stable keeper (hours, talk, rental, job ranks)
const fs = require('fs'), assert = require('assert'); const R = __dirname + '/..'; let n = 0;
const t = (name, f) => { try { f(); n++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + e.message); process.exitCode = 1; } };
const rd = p => fs.readFileSync(R + '/' + p, 'utf8');
t('version', () => assert(/'0\.9\.7[4-9]'/.test(rd('js/boot.js'))));
t('camera: safeShot, speaker fix, draw-cull net', () => { const m = rd('js/story/main.js'); assert(/function safeShot|const safeShot/.test(m)); assert(/isMe = l\.speaker\.id === 'player'/.test(m)); assert(/anchorFirst/.test(m)); assert(/_hy/.test(rd('js/game.js'))); });
t('anchor first: nobody else offers talk before the Anchor on day 1', () => { const c = rd('js/story/crowd.js'); assert(/anchorFirst/.test(c)); });
t('outfit thumbs are navy', () => { assert(/41,\s*42,\s*64/.test(rd('tools/teen/thumb_outfits.py'))); });
t('Dragon and Tunic unlock during missions', () => { const T = rd('js/story/teen.js'); assert(/dragon_unlocked/.test(T) && /tunic_unlocked/.test(T)); });
t('skinning tools weld seams, blur weights and share left/right', () => { const a = rd('tools/teen/add_outfits.py'); for (const k of ['blur_w', 'sym_lr', 'skirt_w2', 'cap_legs']) assert(a.includes(k), k); });
t('stable keeper: hours 7-19, talks through chat.js, moves', () => { const s = rd('js/story/stable.js'); assert(/open: 7, close: 19/.test(s)); assert(/S\.chat\.open/.test(s)); assert(/N:walk/.test(s) && /N:relaxed/.test(s)); assert(!/forceClip = \['N:idle', 1\]/.test(s)); });
t('stable work has four ranks with their own jobs and pay that rises', () => {
  const src = rd('js/story/stable.js'); const m = src.match(/St\.RANKS = (\[[\s\S]*?\]\s*\}\]);\s*\n/); assert(m, 'ranks'); const R4 = eval(m[1]); assert.strictEqual(R4.length, 4);
  let last = 0, prevXp = -1; for (const r of R4) { assert(r.xp > prevXp); prevXp = r.xp; assert(r.jobs.length >= 2); for (const j of r.jobs) { assert(j.steps.length >= 3 && j.pay > last * .9, j.id); } last = Math.max(...r.jobs.map(j => j.pay)); } });
t('rental: one cheap horse, time proportional to coins, it goes home', () => { const h = rd('js/story/horse.js'); assert(/RENT_ID = Object\.keys\(Hs\.PRICE\)\.sort/.test(h)); assert(/Hs\.RENT = \{ coins: 25, secs: 360/.test(h)); assert(/mode === 'home'/.test(h)); assert(/Hs\.endRental/.test(h)); });
console.log(n + ' checks passed');
