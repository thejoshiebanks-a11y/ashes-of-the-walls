// 0.9.73: outfits, beards, stable, day choice, menu changes (static checks on shipped files)
const fs = require('fs'), assert = require('assert'); const R = __dirname + '/..'; let n = 0;
const t = (name, f) => { try { f(); n++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + e.message); process.exitCode = 1; } };
const rd = p => fs.readFileSync(R + '/' + p, 'utf8'), meta = k => JSON.parse(rd('assets/' + k + '/' + k + '.meta.json'));
t('version and boot list', () => { assert(/'0\.9\.7[3-9]'/.test(rd('js/boot.js'))); for (const f of ['js/story/stable.js', 'js/story/growth.js']) { assert(rd('js/boot.js').includes(f)); assert(fs.existsSync(R + '/' + f)); } });
t('every male pack has the three new outfits and 6 faces x 11 beard prims; the old suit is gone', () => {
  for (const k of ['boy', 'dragon', 'beauty', 'lad', 'nin', 'blen']) { const names = meta(k).prims.map(p => p.mat);
    for (const o of ['Outfit_Peasant_Tops', 'Outfit_Peasant_Bottoms', 'Outfit_Peasant_Boots', 'Outfit_Merchant_Tops', 'Outfit_Yeoman_Tops']) assert(names.includes(o), k + ' lacks ' + o);
    assert(!names.includes('Outfit_Peasant_Body') && !names.includes('Outfit_Peasant_Legs'), k + ' still has the old suit');
    for (let f = 0; f < 6; f++) for (const s of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) assert(names.includes('Beard_' + f + '_' + s), k + ' lacks Beard_' + f + '_' + s); } });
t('girl pack has the village dress and the green gown', () => { const names = meta('girl').prims.map(p => p.mat); for (const o of ['Outfit_Villager_Tops', 'Outfit_Villager_Bottoms', 'Outfit_Duchess_Tops', 'Outfit_Duchess_Bottoms']) assert(names.includes(o), o); });
t('outfit thumbnails exist', () => { for (const i of [1, 10, 11, 12, 13]) assert(fs.existsSync(R + '/assets/teen/ui/outfit_' + i + '.webp'), 'outfit_' + i); });
t('horses are bought: prices are large and mounting needs ownership', () => { const h = rd('js/story/horse.js'); assert(/6500/.test(h) && /1800/.test(h)); assert(/h\.owned/.test(h)); });
t('missions ask the player instead of skipping the day', () => { const q = rd('data/story/quests.json'); assert(!/"op":\s*"day"/.test(q) && /"op":\s*"dayprompt"/.test(q)); assert(/S\.advanceDay/.test(rd('js/story/core.js'))); });
t('bloodline is not shown in the character panel', () => { const m = rd('js/story/menu.js'); assert(!/Bloodline/.test(m)); });
t('credits name the outfit author', () => { assert(/Red_Ilya/.test(rd('data/story/credits.json')) && /Red_Ilya/.test(rd('CREDITS.md'))); });
console.log(n + ' checks passed');
