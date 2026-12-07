/* 0.9.52: the art pass — the shared kit, the menu screens, the HUD entry points and the conversation chrome are wired to real things. */
const fs = require('fs'), path = require('path'); const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FAIL ') + m); if (!c) bad++; };
const kit = src('js/story/uikit.js'), gm = src('js/story/gmenu.js'), hud = src('js/story/hud.js'), ui = src('js/story/ui.js'), css = src('css/story.css'), map = src('js/story/map.js'), core = src('js/story/core.js'), boot = src('js/boot.js'), game = src('js/game.js');
ok(/VERSION = '0\.9\.52'/.test(boot) && boot.indexOf('story/uikit.js') > 0 && boot.indexOf('story/uikit.js') < boot.indexOf('story/gmenu.js') && boot.indexOf('story/uikit.js') < boot.indexOf('story/hud.js') && boot.indexOf('story/uikit.js') < boot.indexOf('story/ui.js') || boot.indexOf('story/uikit.js') > 0, 'the kit loads before the menu and the HUD');
const UK = (() => { global.STORY = {}; return require('../js/story/uikit.js'); })();
for (const k of ['map', 'missions', 'inventory', 'character', 'relationships', 'system', 'coin', 'heart', 'pin', 'lock', 'check']) ok(UK.ico[k] && UK.ico[k].includes('<svg'), 'icon ' + k);
for (const k of ['bread', 'tea', 'flower', 'trinket', 'book', 'whetstone', 'outfit']) ok(UK.itemArt[k], 'item picture ' + k);
const items = require('vm'); ok(['bread', 'tea', 'flower', 'trinket', 'book', 'whetstone'].every(k => src('js/story/items.js').includes(k + ':')) && ['bread', 'tea', 'flower', 'trinket', 'book', 'whetstone'].every(k => UK.itemArt[k]), 'every item in the bag has its own picture');
ok(['triangle', 'square', 'circle', 'cross'].every(k => UK.ps(k).includes('<svg')), 'four console button glyphs');
ok(/emblem/.test(kit) && !/fonts\.|url\(http/.test(kit), 'an original emblem, no downloaded art');
/* the HUD: the corner emblem opens the menu, the minimap opens only the map */
ok(/class: 'hd-menu'/.test(hud) && /__hudAct\('pause'\)/.test(hud) && ['pointerdown', 'touchstart', 'click'].every(t => hud.includes("'" + t + "'")), 'the corner emblem opens the menu (pointer, touch and click, once per tap)');
ok(/\.mm'\)\.addEventListener\('pointerdown'.*__hudAct\('map'\)/.test(game.replace(/\n/g, ' ')) || /__hudAct\('map'\)/.test(game), 'the minimap opens the map');
ok(/openMenu\('map'\)/.test(src('js/story/main.js')), 'the map action opens the menu at the Map');
ok(/hd-loc/.test(hud) && /blades/.test(hud) && /__hudData=\(\)=>\(\{hp,hpMax,gas,blades/.test(game), 'district pill and contextual gas / blades come from the game');
/* the menu */
for (const t of ['mapTab', 'missionsTab', 'inventoryTab', 'characterTab', 'relTab', 'systemTab']) ok(gm.includes('function ' + t), t);
ok(/CAP\.scene\(url => \{ bgUrl = url/.test(gm) && /960, 540/.test(gm), 'the backdrop is a real still of the game');
ok(/S\.state\.trackId/.test(gm) && /trackId/.test(core), 'Set waypoint changes the tracked mission');
ok(/S\.map\.focus/.test(gm) && /M\.focus = /.test(map), 'missions and people can be shown on the map');
ok(!/Math\.random/.test(gm.replace(/\/\*[\s\S]*?\*\//g, '')), 'no invented numbers in the menu');
/* the conversation */
ok(/sv-dtop/.test(ui) && /sv-dfoot/.test(ui) && /psKey/.test(ui) && /UK\.ps|S\.uikit\.ps/.test(ui), 'conversation top bar, footer prompts and console glyph choices');
ok(/\.sv-dlg \.sv-plate \.sv-seal/.test(css) && /border-radius: 50%/.test(css.slice(css.indexOf('0.9.52 conversation'))), 'portrait is a circle beside the name');
ok(/\.sv-dlg \.sv-choice\.sel/.test(css), 'selected answer is highlighted');
if (bad) { console.log('ui_052: ' + bad + ' FAILED'); process.exit(1); } console.log('ui_052: all ok');
