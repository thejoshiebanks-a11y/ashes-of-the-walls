/* 0.9.53: real in-town menu backdrops, softer building/character lighting, transparent conversation, richer item art */
const fs = require('fs'); let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const gm = fs.readFileSync('js/story/gmenu.js', 'utf8'), css = fs.readFileSync('css/story.css', 'utf8'), eng = fs.readFileSync('js/engine.js', 'utf8'), uk = fs.readFileSync('js/story/uikit.js', 'utf8'), boot = fs.readFileSync('js/boot.js', 'utf8');
for (const t of ['map', 'missions', 'inventory', 'character', 'relationships', 'system']) { const f = 'assets/ui/env_' + t + '.jpg'; ok(fs.existsSync(f) && fs.statSync(f).size > 30000, f); }
ok(/assets\/ui\/env_' \+ tab/.test(gm) && /function setEnv/.test(gm), 'menu loads a per-section environment');
ok(/VERSION = '0\.9\.\d+'/.test(boot), 'version');
ok(/weathering \+ micro relief/.test(eng) && /float spc=pow\(ndh/.test(eng) && !/float gl_=/.test(eng), 'engine finish uses a legal GLSL name');
ok(/0\.9\.53 conversation, second pass/.test(css) && /\.sv-dlg \.sv-plate \.sv-seal/.test(css), 'conversation pass');
for (const k of ['bread', 'tea', 'flower', 'trinket', 'book', 'whetstone', 'outfit', 'coin']) ok(new RegExp('\\b' + k + ': \'<defs>').test(uk), 'art ' + k);
if (bad) process.exit(1); console.log('env_053 ok');
