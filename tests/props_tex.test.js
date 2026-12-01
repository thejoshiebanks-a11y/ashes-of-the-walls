// Props are real wood / iron / stone textures (not flat palette colours). Run: node tests/props_tex.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..'), D = R + '/assets/props/';
const meta = JSON.parse(fs.readFileSync(D + 'props.meta.json')), info = JSON.parse(fs.readFileSync(D + 'props.info.json'));
let n = 0; const t = (name, f) => { try { f(); n++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n     ' + e.message); process.exit(1); } };
t('every texture file exists and every primitive points at one', () => {
  assert.strictEqual(info.tex, 11);
  for (let i = 0; i < info.tex; i++) assert(fs.statSync(D + 'props.t' + i + '.webp').size > 1000, 'texture ' + i);
  for (const p of meta.prims) assert(p.tex >= 0 && p.tex < info.tex, p.mat); });
t('table, bench, chair, stool, workbench, crates, barrels carry grain textures (6-8), not the flat palette sheet (5)', () => {
  for (const nm of ['Table_Large', 'Bench', 'Chair_1', 'Stool', 'Workbench', 'Crate_Wooden', 'Barrel', 'Stall_Empty']) {
    const ps = meta.prims.filter(p => p.mat.split('|')[0] === nm); assert(ps.length, nm);
    const w = ps.filter(p => p.tex >= 6 && p.tex <= 8).reduce((a, p) => a + p.n, 0), flat = ps.filter(p => p.tex === 5).reduce((a, p) => a + p.n, 0);
    assert(w > 0 && flat === 0, nm + ' wood ' + w + ' flat ' + flat); } });
t('the grinding wheel is stone (tex 10) and iron-only material uses the iron tile (9)', () => {
  assert(meta.prims.some(p => p.mat === 'Whetstone|2' && p.tex === 10)); assert(meta.prims.some(p => p.mat.startsWith('Crate_Metal|1') && p.tex === 9)); });
t('material names keep the "<Prop>|" prefix the game uses to draw one prop at a time, and are unique', () => {
  const s = new Set(); for (const p of meta.prims) { assert(/^[A-Za-z_0-9]+\|\d+(~\d)?$/.test(p.mat), p.mat); assert(!s.has(p.mat)); s.add(p.mat); }
  for (const k in info.props) assert(meta.prims.some(p => p.mat.startsWith(k + '|')), k); });
t('wood is world-space tiled (UVs run past 0-1) so boards repeat without stretching', () => {
  const zlib = require('zlib'), raw = zlib.inflateSync(fs.readFileSync(D + 'props.bin')); const p = meta.prims.find(q => q.mat.startsWith('Table_Large|0~2'));
  let mx = 0; for (let i = 0; i < p.n * 2; i++) mx = Math.max(mx, raw.readFloatLE(p.o[2] + i * 4)); assert(mx > 1.5, 'max uv ' + mx); });
t('the female skull has its eye openings cut (no skin showing through the eye white)', () => {
  const s = fs.readFileSync(R + '/tools/teen/build_female.py', 'utf8'); assert(/def open_eyes/.test(s) && /hb = open_eyes\(hb\)/.test(s)); });
console.log(n + ' checks passed');
