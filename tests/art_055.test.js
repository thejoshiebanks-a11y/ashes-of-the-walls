/* 0.9.55: supplied art - backgrounds, photographic item icons + tilt view, frame kit, texture layer, new items */
const fs = require('fs'); let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const gm = fs.readFileSync('js/story/gmenu.js', 'utf8'), uk = fs.readFileSync('js/story/uikit.js', 'utf8'), eng = fs.readFileSync('js/engine.js', 'utf8'), it = fs.readFileSync('js/story/items.js', 'utf8'), rel = fs.readFileSync('js/story/relations.js', 'utf8');
const ids = ['bread', 'tea', 'flower', 'trinket', 'book', 'whetstone', 'cloak', 'jacket', 'shirt', 'odmgear', 'blade', 'meat', 'tonic_red', 'tonic_green', 'tonic_blue', 'bandage', 'key', 'map', 'badge'];
for (const i of ids) { ok(fs.existsSync('assets/ui/items/' + i + '.webp'), 'icon ' + i); ok(new RegExp('\\b' + i + ': \\{ name').test(it), 'catalog ' + i); }
for (const f of ['emblem', 'frame', 'slot']) ok(fs.existsSync('assets/ui/kit/' + f + '.webp'), 'kit ' + f); ok(fs.existsSync('assets/ui/kit/leather.jpg'), 'leather');
for (const t of ['map', 'missions', 'inventory', 'character', 'relationships', 'system']) ok(fs.statSync('assets/ui/env_' + t + '.jpg').size > 80000, 'env ' + t);
for (const f of ['assets/tex/dt_grass.jpg', 'assets/tex/dt_dirt.jpg', 'assets/tex/dt_cobble.jpg', 'assets/tex/ph_detail.webp', 'assets/stone_albedo.jpg', 'assets/stone_normal.jpg']) ok(fs.existsSync(f), f);
ok(/function tiltArt/.test(gm) && /Drag to turn/.test(gm), 'tilt view');
ok(/frame\.webp/.test(gm) && /slot\.webp/.test(gm) && /emblem\.webp/.test(uk), 'frame kit used');
ok(/u_hasPh/.test(eng) && /assets\/tex\/ph_detail\.webp/.test(eng) && /loadStoneTex\(base\)/.test(eng), 'engine texture layer');
ok(/meat/.test(rel) && /bandage/.test(rel), 'new gift goods have lines');
for (const k of ['meat', 'bandage', 'tonic_red']) ok(new RegExp(k + ': \\{[^}]*use:').test(it), 'usable ' + k);
if (bad) process.exit(1); console.log('art_055 ok');
