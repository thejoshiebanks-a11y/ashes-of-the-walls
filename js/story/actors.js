/* Ashes of the Walls — story actors: loads converted models and places the cast, the player and the Colossal. */
(function (root) {
  'use strict';
  const S = root.STORY, A = S.actors = {};
  const BEARD = /beard|moustache|mustache/i;
  let info = null, pack = null, loading = null; A.npcs = {}; A.player = null; A.anchor = null; A.colossal = null;

  /* ---- pure helpers (unit-tested) ---- */
  A.scaleFor = (bodyHeight, meters) => meters / Math.max(0.1, bodyHeight);
  A.wearMul = w => [1, 0.9, 0.78][w || 0] || 1;
  A.applyWear = (col, w) => { if (!col) return col; const m = A.wearMul(w), g = (col[0] + col[1] + col[2]) / 3; return col.map(c => (c * 0.85 + g * 0.15) * m); };   // wear dulls and darkens
  A.playerLook = p => {
    const L = p.look || {}, w = p.wear || 0, D = S.destiny;
    return { skin: D.SKIN[L.skin || 0] || D.SKIN[1], hair: D.HAIR[L.hair || 0] || D.HAIR[2], top: A.applyWear(D.TOP[L.top || 0], w), bottom: A.applyWear(D.BOTTOM[L.bottom || 0], w), shoes: D.SHOES[L.shoes || 0] };
  };
  A.playerParams = p => {                              // all visual numbers for a created character
    const L = p.look || {}, h = 1.3 * (0.92 + (L.height == null ? 0.5 : L.height) * 0.16), width = 0.92 + (L.build == null ? 0.5 : L.build) * 0.18;
    const hw = 0.94 + (L.headW == null ? 0.5 : L.headW) * 0.12, hh = 0.94 + (L.headH == null ? 0.5 : L.headH) * 0.12;
    return { meters: h, width, head: 1.1 * (hw + hh) / 2, look: A.playerLook(p) };
  };

  /* ---- model loading ---- */
  async function init() {
    if (info) return;
    const v = '?v=' + (root.__APP_VERSION || '');
    info = await (await fetch('data/npc_models.json' + v)).json();
    const buf = await (await fetch('assets/npc.pack' + v)).arrayBuffer(), hl = new DataView(buf).getUint32(0, true);
    const hdr = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), base = 4 + hl; pack = {};
    for (const k in hdr) pack[k] = new Uint8Array(buf, base + hdr[k][0], hdr[k][1]);
  }
  A.ensure = async function (keys, onProgress) {
    if (keys.includes('teen')) { await S.teen.load(); keys = keys.filter(k => k !== 'teen'); }   // the creator's anime bases: 'boy' always, plus S.teen.want
    if (!keys.length) return;
    if (!loading) loading = init().catch(e => { loading = null; throw e; }); await loading;
    let n = 0; root.__MODELS = root.__MODELS || {};
    for (const key of keys) {
      if (root.__actors.has(key)) { n++; continue; }
      const d = info[key]; if (!d) { console.warn('[actors] unknown model', key); continue; }
      root.__MODELS[key] = { meta: d.meta, bin: pack[key + '.bin'], tex: Array.from({ length: d.ntex }, (_, i) => pack[key + '.t' + i]) };
      await root.__actors.loadModel(key); if (onProgress) onProgress(++n / keys.length);
    }
  };
  const bodyH = key => (key === 'teen' || (S.teen.BASES || []).some(b => b.key === key)) ? S.teen.bodyHeight(key === 'teen' ? 'boy' : key) : info && info[key] ? info[key].info.bodyHeight : 1.7;

  /* ---- spawning ---- */
  A.clearNpcs = () => { for (const id in A.npcs) root.__actors.remove(A.npcs[id].id); A.npcs = {}; if (A.anchor) { root.__actors.remove(A.anchor.id); A.anchor = null; } };
  A.clearAll = () => { if (S.crowd && S.crowd.stop) S.crowd.stop(); root.__actors.clear(false); A.npcs = {}; A.player = null; A.anchor = null; A.colossal = null; };
  /* a townsperson built from the character creator's anime bodies (the old realistic civilians are gone): g 'f'|'m', age 'child'|'adult'|'elder', seed picks face/hair/outfit, meters = their height in town units */
  const AGE = { child: { w: .93, h: 1.05 }, adult: { w: 1.04, h: .95 }, elder: { w: .98, h: .95 } };
  A.creatorBody = function (o) {
    const key = o.g === 'f' ? 'girl' : 'boy', C = S.crowd, T = S.teen, ag = AGE[o.age] || AGE.adult;
    const a = root.__actors.add({ key, kind: 'rig', x: o.x || 0, z: o.z || 0, yaw: o.yaw || 0, scale: 1, npcId: o.id, walk: o.walk });
    try { if (T && T.apply && C && C.creatorLook && root.__actors.has(key)) { T.apply(a, C.creatorLook({ g: o.g, age: o.age || 'adult', look: (o.seed | 0) >>> 0, occ: o.occ || '', h: o.meters }, key), 0); a.headScale = (a.headScale || 1) * ag.h; a.wide = (a.wide || 1) * ag.w; a.live = true; } } catch (e) { console.warn('[story] look failed', e); }
    a.scale = A.scaleFor(bodyH(key), o.meters); return a;
  };
  A.spawnNpc = function (id, x, z, yaw) {
    const d = S.data.npcs[id]; if (!d) return null;
    if (d.kind === 'creator' || (d.fallback === 'creator' && !root.__actors.has(d.model))) { const a = A.creatorBody({ id, g: d.g, age: d.age, seed: d.seed, meters: d.cheight || d.height, x, z, yaw, walk: Math.min(1.1, 1.35 * 0.42 * (d.cheight || d.height)) }); if (a) A.npcs[id] = a; return a; }
    if (!root.__actors.has(d.model)) return null;
    const a = root.__actors.add({ key: d.model, kind: d.kind, x, z, yaw: yaw || 0, scale: A.scaleFor(bodyH(d.model), d.height), look: d.look, headScale: d.head || 1, wide: d.width || 1, idle: d.idle, npcId: id, walk: d.walk || Math.min(1.1, 1.35 * 0.42 * d.height),
      skipRe: d.kind === 'fuse' ? null : undefined });
    A.npcs[id] = a; return a;
  };
  A.anchorParams = function (pl) {
    const D = S.destiny, an = pl.anchor, adult = an.rel === 'parent', key = an.gender === 'm' ? 'boy' : an.gender === 'f' ? 'girl' : (an.look % 2 ? 'boy' : 'girl');
    const look = D.look(an.look || 1), h = adult ? 1.66 + (look.height - 1) * 0.5 : 1.28 + (look.height - 1) * 0.6;
    return { key, meters: h * 0.4333, look, adult };   // real-world height shrunk to the town's people scale: the teen is 0.65 m and stands for a 1.5 m teenager
  };
  A.spawnAnchor = function (pl, x, z, yaw) {
    const P = A.anchorParams(pl), an = pl.anchor; const a = A.creatorBody({ id: 'anchor', g: P.key === 'girl' ? 'f' : 'm', age: P.adult ? 'adult' : 'child', seed: (an.look || 1) * 2654435761, meters: P.meters, x, z, yaw }); if (!a) return null;
    A.anchor = a; return a;
  };
  A.spawnPlayer = function (pl, x, z, yaw, isPlayer) {
    const key = pl.body || 'fuse_woman';
    if (key === 'teen') {                                  // the character foundation (js/story/teen.js); look.base picks one of the anime bases
      const mk = S.teen.keyFor(pl.look), k2 = root.__actors.has(mk) ? mk : 'boy'; if (!root.__actors.has(k2)) return null;
      if (A.player) root.__actors.remove(A.player.id);
      const a = root.__actors.add({ key: k2, kind: 'rig', x: x || 0, z: z || 0, yaw: yaw || 0, scale: 1, isPlayer: !!isPlayer }); S.teen.apply(a, pl.look, pl.wear); A.player = a; a.onPose = S.steps && S.steps.sense; return a;
    }
    if (!root.__actors.has(key)) return null;
    const P = A.playerParams(pl); if (S.teen && S.teen.loco) S.teen.loco.setCamera(false);
    if (A.player) root.__actors.remove(A.player.id);
    const a = root.__actors.add({ key, kind: 'fuse', x: x || 0, z: z || 0, yaw: yaw || 0, scale: A.scaleFor(bodyH(key), P.meters), look: P.look, headScale: P.head, wide: P.width, skipRe: BEARD, isPlayer: !!isPlayer });
    a.tintFn = null; A.player = a; a.onPose = S.steps && S.steps.sense; return a;
  };
  A.updatePlayer = function (pl) {                      // live creator preview
    if (!A.player) return; const key = pl.body || 'fuse_woman';
    if (key === 'teen') { const mk = S.teen.keyFor(pl.look); if (!root.__actors.has(mk)) { S.teen.load([mk]).then(() => { if (root.__actors.has(mk)) A.updatePlayer(pl); }).catch(() => { }); return A.player; } if (A.player.key === mk) { S.teen.apply(A.player, pl.look, pl.wear); return A.player; } const { x, z, yaw, isPlayer } = A.player; return A.spawnPlayer(pl, x, z, yaw, isPlayer); }
    const P = A.playerParams(pl);
    if (A.player.key !== key) { const { x, z, yaw, isPlayer } = A.player; return A.spawnPlayer(pl, x, z, yaw, isPlayer); }
    Object.assign(A.player, { scale: A.scaleFor(bodyH(key), P.meters), look: P.look, headScale: P.head, wide: P.width }); A.player.tintFn = null;
  };
  A.spawnColossal = function (x, z, yaw, meters) {
    if (!root.__actors.has('colossal')) return null;
    const sc = A.scaleFor(bodyH('colossal'), meters || 60), ymin = info && info.colossal ? info.colossal.info.bodyYmin : 0;
    A.colossal = root.__actors.add({ key: 'colossal', static: true, kind: 'titan', x, y: -ymin * sc, z, yaw, scale: sc }); return A.colossal;
  };
  A.bodyH = bodyH; A.ymin = key => info && info[key] ? info[key].info.bodyYmin : 0;
  A.removeColossal = () => { if (A.colossal) { root.__actors.remove(A.colossal.id); A.colossal = null; } };
  A.talking = (id, on) => { const a = id === 'anchor' ? A.anchor : A.npcs[id]; if (a) a.talking = !!on; };
  A.faceTowards = (px, pz, range) => {                  // idle NPCs turn to look at a nearby player
    for (const id in A.npcs) { const a = A.npcs[id]; a.lookAt = !(a.speed > .2) && Math.hypot(a.x - px, a.z - pz) < (range || 9) ? [px, pz] : null; }   /* a person who is walking off does not turn back to stare at you */
    if (A.anchor) A.anchor.lookAt = Math.hypot(A.anchor.x - px, A.anchor.z - pz) < (range || 9) ? [px, pz] : null;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
