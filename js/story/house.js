/* Ashes of the Walls — the player's house.
 *  The room is the uploaded bedroom model (assets/house, converted to the engine's static-model format, scale 0.65 of real size so it matches the
 *  1.3 m doors of the district). It is placed far outside the town at (OX,OY,OZ), reached through a fade from the front door, and made solid with
 *  a handful of axis-aligned boxes that game.js adds to its ray casts (so walking, the floor and the camera all collide with it).
 *  Everything in it can be used: bed (sleep / pass time), bed (lies down to sleep), punching bag (swings when hit), mirror (close-up), shower (bath), toilet,
 *  and three doors with floating green markers (front door, toilet cabin, shower cabin). */
(function (root) {
  'use strict';
  const S = root.STORY, doc = root.document, UI = () => S.ui;
  const H = S.house = {};
  const OX = 500, OY = 30, OZ = 500;                                    // the room's floor centre in world space (nothing else is there)
  const CFG = S.houseCfg = { ext: { x: -176.5, z: -186.5, yaw: 0, door: { x: -176.5, z: -186.5 } } };   // street side, replaced from world.json
  const W = (x, y, z) => [OX + x, OY + y, OZ + z];
  const bx = (nm, x0, x1, y0, y1, z0, z1) => ({ nm, lo: W(x0, y0, z0), hi: W(x1, y1, z1) });
  /* ---- solid boxes (room-local metres) ---- */
  const BOXES = [
    bx('floor', -3, 3, -.4, 0, -3, 3), bx('ceil', -3, 3, 1.5, 1.9, -3, 3),
    bx('wN', -3, 3, -.4, 1.9, -3, -1.84), bx('wS', -3, 3, -.4, 1.9, 1.87, 3), bx('wW', -3, -1.81, -.4, 1.9, -3, 3), bx('wE', 1.79, 3, -.4, 1.9, -3, 3),
    bx('bed', -1.82, -.25, 0, .7, .82, 1.64), bx('desk', -1.82, -1.42, 0, .6, -.5, .32), bx('stand', -1.8, -1.5, 0, .5, .68, 1.0),
    bx('bag', 1.0, 1.32, .12, 1.45, 1.46, 1.84), bx('crate', 1.5, 1.8, 0, .4, 1.28, 1.7),
    bx('cabL', -1.82, -.14, 0, 1.5, -1.06, -.98), bx('cabR', -.03, 1.0, 0, 1.5, -1.06, -.98), bx('cabMid', -.14, -.03, 0, 1.5, -1.84, -.98), bx('cabE', .98, 1.06, 0, 1.5, -1.84, -.98),
    bx('toilet', -1.82, -1.32, 0, .5, -1.8, -1.45), bx('sink', 1.12, 1.56, 0, .8, -1.84, -1.55)
  ];
  /* ---- places (room-local x,z; yaw = facing; r = reach) ---- */
  const SPOTS = {
    bed: { x: -1.0, z: .64, yaw: Math.PI, r: .75, label: 'Sleep' },
    bag: { x: .6, z: 1.56, yaw: Math.PI / 2, r: .6, label: 'Hit the punching bag' },
    mirror: { x: 1.34, z: -1.3, yaw: Math.PI, r: .6, label: 'Look in the mirror' },
    bath: { x: .2, z: -1.5, yaw: Math.PI, r: .5, label: 'Take a bath', in: 'shower' },
    toilet: { x: -1.3, z: -1.2, yaw: Math.PI, r: .5, label: 'Use the toilet', in: 'toilet' }
  };
  const DOORS = {                                   // marker position, where you appear, label
    front: { x: 1.62, z: .5, out: true, label: 'Leave the house' },
    toiletIn: { x: -.5, z: -.82, to: { x: -.62, z: -1.42, yaw: Math.PI }, label: 'Open the toilet door', cab: 'toilet' },
    toiletOut: { x: -.62, z: -1.2, to: { x: -.5, z: -.62, yaw: 0 }, label: 'Go out', cab: 'toilet', inside: true },
    showerIn: { x: .75, z: -.82, to: { x: .47, z: -1.42, yaw: Math.PI }, label: 'Open the shower door', cab: 'shower' },
    showerOut: { x: .47, z: -1.2, to: { x: .75, z: -.62, yaw: 0 }, label: 'Go out', cab: 'shower', inside: true }
  };
  {                                                                    // the room's inside, in world space: the camera is held in it (game.js camUpdate) so the lens can never pass through a wall and show the street
    const w = n => BOXES.find(b => b.nm === n);
    H.roomBox = { x0: w('wW').hi[0], x1: w('wE').lo[0], z0: w('wN').hi[2], z1: w('wS').lo[2] };
  }
  H.OX = OX; H.OY = OY; H.OZ = OZ; H.BOXES = BOXES; H.SPOTS = SPOTS; H.DOORS = DOORS;
  H.inside = false; H.busy = false; H._cab = v => { cab = v };
  let ready = false, loading = null, main = null, bagA = null, doorA = null, doorY = null, markers = null, cab = null, mirrorOn = false;
  let nT = 0;
  const bag = { th: 0, w: 0, ax: 0, az: 0, vx: 0, vz: 0, idle: 0, dx: 1, dz: 0, t: 0, pend: null };
  const grab = async (u, json) => { const r = await fetch(u + '?v=' + (root.__APP_VERSION || '')); if (!r.ok) throw new Error(u + ' ' + r.status); return json ? r.json() : r.arrayBuffer(); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const G = () => S.debug && S.debug.G;
  const hh = () => root.__actors.HH;

  H.load = function () {
    if (ready) return Promise.resolve(true); if (loading) return loading;
    return loading = (async () => {
      const P = 'assets/house/';
      const [meta, inf, bin] = await Promise.all([grab(P + 'house.meta.json', true), grab(P + 'house.info.json', true), grab(P + 'house.bin', false)]);
      const tex = await Promise.all(Array.from({ length: inf.tex }, (_, i) => grab(P + 'house.t' + i + '.webp', false)));
      root.__MODELS = root.__MODELS || {}; root.__MODELS.house = { meta, bin: new Uint8Array(bin), tex: tex.map(t => new Uint8Array(t)) };
      await root.__actors.loadModel('house'); if (!root.__actors.has('house')) throw new Error('house model could not be built');
      main = root.__actors.add({ key: 'house', static: true, kind: 'prop', x: OX, z: OZ, yaw: 0, scale: 1 });
      bagA = root.__actors.add({ key: 'house', static: true, kind: 'prop', x: OX, z: OZ, yaw: 0, scale: 1 });
      doorA = root.__actors.add({ key: 'house', static: true, kind: 'prop', x: CFG.ext.door.x, z: CFG.ext.door.z, yaw: 0, scale: 1 });
      for (const a of [main, bagA, doorA]) { a.late = true; a.mat = new Float32Array(16); a.hidden = true; a.y = OY; }
      main.skipRe = { test: m => m.indexOf('house|n7~') === 0 || m.indexOf('house|nD~') === 0 }; bagA.skipRe = { test: m => m.indexOf('house|n7~') !== 0 };
      doorA.skipRe = { test: m => m.indexOf('house|nD~') !== 0 }; doorA.hidden = false;
      setMat(main, 0, 0); setMat(bagA, 0, 0);
      ready = true; return true;
    })().catch(e => { loading = null; console.error('[house] load', e); throw e; });
  };
  const BAGP = [1.16, 1.51, 1.64];                                          // pivot of the bag (room-local)
  function setMat(a, ax, az) {                                              // T(O) · T(p) · Rx(ax) · Rz(az) · T(-p)
    const m = a.mat, cx = Math.cos(ax), sx = Math.sin(ax), cz = Math.cos(az), sz = Math.sin(az), p = BAGP;
    // explicit rows: x' = cz*x - sz*y ; y' = cx*sz*x + cx*cz*y - sx*z ; z' = sx*sz*x + sx*cz*y + cx*z
    m[0] = cz; m[1] = cx * sz; m[2] = sx * sz; m[3] = 0;
    m[4] = -sz; m[5] = cx * cz; m[6] = sx * cz; m[7] = 0;
    m[8] = 0; m[9] = -sx; m[10] = cx; m[11] = 0;
    m[12] = OX + p[0] - (m[0] * p[0] + m[4] * p[1] + m[8] * p[2]); m[13] = OY + p[1] - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2]); m[14] = OZ + p[2] - (m[2] * p[0] + m[6] * p[1] + m[10] * p[2]); m[15] = 1;
  }
  H.bag = bag;
  H.bagHit = function (dx, dz, power) {
    const l = Math.hypot(dx, dz) || 1, k = Math.min(power || 2.2, 3.4) * .62; bag.dx = dx / l; bag.dz = dz / l;
    bag.vx += -bag.dz * k; bag.vz += bag.dx * k;                                          // an impulse along the punch
    const m = Math.hypot(bag.vx, bag.vz); if (m > 2.1) { bag.vx *= 2.1 / m; bag.vz *= 2.1 / m }     // never faster than a swing of ~37 degrees: it cannot wind up or stick at its limit
    bag.idle = 0;
    try { root.STORY.audio.punch(power); } catch (e) { }
    try { S.emit('bag:hit', { power }) } catch (e) { }
  };
  function bagStep(dt) {                                                    // two independent damped pendulums (L ~ 0.95 m), sub-stepped so a slow frame cannot blow it up
    if (!bagA || bagA.hidden) return;
    dt = Math.min(dt || .016, .05); const n = Math.ceil(dt / .008), h = dt / n; bag.idle = (bag.idle || 0) + dt;
    const damp = bag.idle > 3.5 ? 2.6 : .5;                                  // left alone it always settles, never hangs at an angle
    for (let i = 0; i < n; i++) {
      bag.vx += (-9.8 / .95 * Math.sin(bag.ax) - damp * bag.vx) * h; bag.ax += bag.vx * h;
      bag.vz += (-9.8 / .95 * Math.sin(bag.az) - damp * bag.vz) * h; bag.az += bag.vz * h;
    }
    const L = .72; if (bag.ax > L) { bag.ax = L; if (bag.vx > 0) bag.vx = -bag.vx * .5 } if (bag.ax < -L) { bag.ax = -L; if (bag.vx < 0) bag.vx = -bag.vx * .5 }
    if (bag.az > L) { bag.az = L; if (bag.vz > 0) bag.vz = -bag.vz * .5 } if (bag.az < -L) { bag.az = -L; if (bag.vz < 0) bag.vz = -bag.vz * .5 }
    if (Math.abs(bag.ax) + Math.abs(bag.az) < 2e-3 && Math.abs(bag.vx) + Math.abs(bag.vz) < 4e-3) { bag.ax = bag.az = bag.vx = bag.vz = 0 }
    setMat(bagA, bag.ax, bag.az);
  }

  /* ---- entering / leaving ---- */
  const attach = () => { const L = root.__actors.list; for (const a of [main, bagA, doorA]) if (a && L.indexOf(a) < 0) L.push(a); };   // ACT.clearAll() empties the list on new game / load
  const setBoxes = on => root.__world.setBoxes(on ? BOXES : []);
  function put(x, z, yaw) {                                                 // room-local -> player
    const p = W(x, 0, z); root.ODM.tst.setH([p[0], p[1] + hh() + .03, p[2]]); if (yaw != null) root.__st.wyaw = yaw; root.__st.wpitch = .12; root.__camSnap = 1;   // the lens jumps with him: no frame of the street
    if (G() && G().clearKeys) G().clearKeys();
  }
  H.enter = async function (opt) {
    opt = opt || {}; if (H.busy) return; H.busy = true;
    try {
      await H.load(); await UI().fadeTo(true, opt.quick ? 250 : 520);
      H.prevNoOdm = root.__noOdm; root.__noOdm = true; setBoxes(true); attach(); main.hidden = false; bagA.hidden = false; H.inside = true; root.__interior = 1; root.__roomBox = H.roomBox; root.__ceilY = OY + 1.55; cab = null; cabCam(null); root.__rad = .17;
      if (S.crowd && S.crowd.fx && S.crowd.fx.loadClips) { try { await S.crowd.fx.loadClips(); } catch (e) { } }
      const sp = opt.at || { x: 1.45, z: .5, yaw: -Math.PI / 2 }; put(sp.x, sp.z, sp.yaw);
      root.__noTitan = true; ensureMarkers(); await sleep(260); await UI().fadeTo(false, opt.quick ? 250 : 650);
    } finally { H.busy = false; }
  };
  H.exit = async function () {
    if (H.busy) return; H.busy = true;
    try {
      await UI().fadeTo(true, 520); mirror(false); cabCam(null); unlie(); dress(); root.__rad = 0;
      setBoxes(false); main.hidden = true; bagA.hidden = true; H.inside = false; root.__interior = 0; root.__roomBox = null; cab = null; root.__noOdm = H.prevNoOdm; if (S.flag && S.flag('titans_active')) root.__noTitan = false;
      const e = CFG.ext; const g = G(); const s = g.snap(e.x, e.z); g.teleport(s.x, s.z, e.yaw, .1); root.__st.wyaw = e.yaw;
      if (markers) markers.style.display = 'none';
      await sleep(260); await UI().fadeTo(false, 650);
    } finally { H.busy = false; }
    try { S.emit('house:exit'); } catch (e) { }
    if (H.afterExit) { const f = H.afterExit; H.afterExit = null; try { await f(); } catch (e) { console.error(e); } }
  };
  H.spawnInside = async function () {                                       // new game: wake up next to the bed
    await H.load(); H.prevNoOdm = root.__noOdm; root.__noOdm = true; setBoxes(true); attach(); main.hidden = false; bagA.hidden = false; H.inside = true; root.__interior = 1; root.__roomBox = H.roomBox; root.__ceilY = OY + 1.55; cab = null; cabCam(null); unlie(); root.__rad = .17;
    ensureMarkers(); put(-1.0, .62, Math.PI * .5);
  };
  H.door = async function (d) {
    if (d.out) return H.exit();
    if (H.busy) return; H.busy = true;
    try { await UI().fadeTo(true, 380); cab = d.inside ? null : d.cab; put(d.to.x, d.to.z, d.to.yaw); cabCam(cab); root.__rad = cab ? .1 : .17; if (cab === 'shower') undress(); else dress(); await sleep(160); await UI().fadeTo(false, 450); } finally { H.busy = false; }
  };

  /* ---- activities ---- */
  const act = () => S.actors && S.actors.player;
  /* the shower: the clothes come off at the door (the boxers stay) and go back on when he walks out */
  let dressed = null;
  function undress() { const a = act(), pl = S.state && S.state.player; if (!a || !pl || !pl.look || dressed || !S.teen || !S.teen.apply) return; if (!pl.look.outfit) return; dressed = { outfit: pl.look.outfit }; try { S.teen.apply(a, Object.assign({}, pl.look, { outfit: 0 }), pl.wear); } catch (e) { dressed = null; } }
  function dress() { if (!dressed) return; dressed = null; const a = act(), pl = S.state && S.state.player; try { if (a && pl && pl.look) S.teen.apply(a, pl.look, pl.wear); } catch (e) { } }
  H.undress = undress; H.dress = dress; H.undressed = () => !!dressed;
  async function passTime(label, hours, msg) {
    if (H.busy) return; H.busy = true;
    try {
      await UI().fadeTo(true, 700);
      const h = ((root.ODM.hour || 8) + hours) % 24; root.ODM.hour = h; if (S.state && S.state.clock) S.state.clock.hour = h;
      try { S.state.stamina = 100; if (root.__st && root.__st.rest) root.__st.rest(); } catch (e) { }
      try { if (S.vit && S.vit.rest) S.vit.rest(label === 'sleep' ? 'sleep' : 'rest') } catch (e) { }
      await sleep(label === 'sleep' ? 1500 : 900); await UI().fadeTo(false, 900); if (msg) UI().toast(msg, 3200);
    } finally { H.busy = false; }
  }
  const hhmm = h => { const m = Math.round((h % 24) * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  /* sleeping: the player is laid on the mattress on his back (a.lie, see drawActors) with the relaxed capture, the clock runs to morning, he wakes beside the bed */
  const LIE = { x: -.5, z: 1.22, y: .69, d: [-1, 0], dy: -.27 };
  function lieDown() {
    const a = act(); if (!a) return; H.lying = true; const q = W(LIE.x, 0, LIE.z); H.lyingAt = [q[0], OY + LIE.y, q[2]];
    a.lie = { d: LIE.d, dy: LIE.dy }; a.forceClip = ['N:relaxed', 1]; a.clipT = null; root.ODM.tst.setH([H.lyingAt[0], H.lyingAt[1] + hh() + .03, H.lyingAt[2]]); if (G() && G().clearKeys) G().clearKeys();
    root.__st.wyaw = 0; root.__st.wpitch = -1.0;
  }
  function unlie() { const a = act(); H.lying = false; if (a && a.lie) { a.lie = null; a.forceClip = null; a.clipT = null; a.fade = .2 } }
  H.LIE = LIE; H.lieDown = lieDown; H.unlie = unlie;
  H.sleep = async function () {
    if (H.busy) return; H.busy = true;
    try {
      const h = root.ODM.hour || 8; let n = (6.5 - h + 24) % 24; if (n > 12 || n < 1.5) n = 3;       // sleep until morning; a nap by day
      await UI().fadeTo(true, 450); lieDown(); await sleep(200); await UI().fadeTo(false, 600); await sleep(1700);
      await UI().fadeTo(true, 900);
      const h2 = (h + n) % 24; root.ODM.hour = h2; if (S.state && S.state.clock) S.state.clock.hour = h2;
      try { S.state.stamina = 100; if (root.__st && root.__st.rest) root.__st.rest(); } catch (e) { }
      try { if (S.vit && S.vit.rest) S.vit.rest(n >= 5 ? 'sleep' : 'nap') } catch (e) { }
      await sleep(1300); unlie(); put(-1.0, .5, Math.PI * .5); await sleep(150);
      if (S.state && S.state.pendingDay) { H.busy = false; await UI().fadeTo(false, 200); S.advanceDay(); return; }          // sleeping after the day's work begins the next day (main.js 'day:change')
      await UI().fadeTo(false, 900); UI().toast('You slept until ' + hhmm(h2) + '.', 3200);
    } finally { H.busy = false; }
  };
  H.bath = () => passTime('bath', .4, 'You wash and feel fresh again.');
  H.toilet = () => passTime('toilet', .1, null);
  /* boxing combo: the player's own skeleton plays the supplied boxing capture (N:box_combo / N:box_combo2, baked from the uploaded boxing animation),
     scrubbed by time so that each strike lands on the bag exactly at the frame where the fist is fully extended */
  const COMBO = [
    { clip: 'N:box_combo', hits: [8, 17, 24, 29, 36, 45] },
    { clip: 'N:box_combo2', hits: [5, 14, 21, 26, 33, 42] }];
  const SIDE = [.35, -.4, .5, -.55, .25, 0];                                 // jab / hook / cross: each strike pushes the bag a different way
  H.punch = function () {
    const a = act(); if (!a || H.busy || bag.pend) return; const p = SPOTS.bag; put(p.x, p.z, p.yaw); H.punches = (H.punches || 0) + 1;
    const AN = root.__AN, set = COMBO[H.punches % 2], ok = AN && AN.meta.clips[set.clip];
    if (!ok) { a.forceClip = ['N:push', 2.2]; a.clipT = null; bag.pend = setTimeout(() => { bag.pend = null; H.bagHit(1, .1, 2.3); }, 330); setTimeout(() => { if (act() === a) { a.forceClip = null; a.clipT = null } }, 800); return; }
    const len = (AN.meta.clips[set.clip].n - 1) / 30, t0 = performance.now(), hit = set.hits.map(f => f / 30); let k = 0;
    a.forceClip = [set.clip, 1]; a.clipT = 0; a.clipBlend = 1; a.fade = .18; a.an && (a.an.f = 0);
    bag.pend = setInterval(() => {
      const t = (performance.now() - t0) / 1000;
      if (act() !== a || t >= len) {
        clearInterval(bag.pend); bag.pend = null;
        if (act() === a) { a.forceClip = null; a.clipT = null; a.clipBlend = 0; a.fade = .25 } return;
      }
      a.clipT = t;
      while (k < hit.length && t >= hit[k]) { H.bagHit(1, SIDE[k % SIDE.length], k === hit.length - 1 ? 3.4 : (k % 2 ? 2.3 : 1.9)); k++; }
    }, 16);
  };
  /* the two cabins are narrower than the orbit camera's reach, so inside them the camera is a fixed lens set just inside the door wall, looking over the character's shoulder at the cabin: it can never end up in the wall or in his body */
  let camCab = false;
  const CABS = { toilet: { x: -.74, z: -1.1 }, shower: { x: .47, z: -1.1 } };
  function cabCam(name) {
    const c = root.__cine; if (!c) return;
    if (!name) { if (camCab) { c.on = false; camCab = false; } return }
    const k = CABS[name], p = W(k.x, 1.12, k.z); camCab = true; c.on = true; c.pos = p; c.fov = .95; c.target = W(k.x, .35, k.z - .5); root.__st.wyaw = Math.PI;
  }
  function cabAim(me) { const c = root.__cine; if (!c || !camCab || mirrorOn) return; c.target = [c.pos[0] + (me.x - c.pos[0]) * .6, OY + .38, me.z - .05]; }
  function mirror(on) {
    mirrorOn = !!on; const c = root.__cine; if (!c) return; try { S.emit('mirror:view', !!on); } catch (e) { }
    if (on) { const f = W(1.34, .6, -.7), t = W(1.34, .5, -1.32); const p = W(1.34, .62, -1.78), tg = W(1.34, .54, -1.3); put(1.34, -1.3, Math.PI); c.on = true; c.pos = p; c.target = tg; c.fov = .72; if (!H._mf) { H._mf = doc.createElement('div'); H._mf.className = 'hz-mirror'; doc.body.appendChild(H._mf) } H._mf.style.display = 'block'; }
    else { c.on = false; if (H._mf) H._mf.style.display = 'none'; }
  }

  /* ---- door markers (GTA style): a glowing ring on the ground with a soft column of light, in proportion with the door, seen only when you are close to it ---- */
  /* markers are drawn IN the world by the engine (depth-tested translucent geometry, js/game.js __fxHook): a flat ring on the floor and a thin column of light.
     Walls and bodies hide them like any object, they cannot float, and the column fades away as you walk into it so it never covers the character */
  const MK = {};
  function ensureMarkers() {
    if (!markers) markers = { _els: MK, style: {} };
    markers.style.display = '';
    if (!root.__fxHook) root.__fxHook = drawMarkers;
  }
  function putMarker(key, x, y, z, r, ht, near, pd) { ensureMarkers(); MK[key] = { x, y, z, r, h: ht, near: !!near, pd: pd == null ? 9 : pd, t: performance.now() } }
  function hideMarker(k) { delete MK[k] }
  function drawMarkers(quad) {
    const now = performance.now(), N = 30, B = 9;
    for (const k in MK) {
      const m = MK[k]; if (now - m.t > 160) { delete MK[k]; continue }
      const T = now * .001, pul = .85 + .15 * Math.sin(T * 3.2), A = m.near ? 1 : .8, y = m.y + .035;
      const cx = m.x, cz = m.z, r = m.r;
      const P = (rr, i, yy) => { const t = i / N * Math.PI * 2; return [cx + Math.cos(t) * rr, yy, cz + Math.sin(t) * rr] };
      for (let i = 0; i < N; i++) {
        quad([cx, y, cz], P(r * .88, i, y), P(r * .88, i + 1, y), [cx, y, cz], [.45, 1, .65, .16 * A * pul], null, 'flat');          // soft floor glow
        quad(P(r * .84, i, y + .004), P(r, i, y + .004), P(r, i + 1, y + .004), P(r * .84, i + 1, y + .004), [.7, 1, .8, .92 * A], null, 'flat');   // the bright ring
        quad(P(r * .5, i, y + .002), P(r * .55, i, y + .002), P(r * .55, i + 1, y + .002), P(r * .5, i + 1, y + .002), [.6, 1, .75, .38 * A], null, 'flat');   // inner ring
      }
      const fade = Math.max(0, Math.min(1, (m.pd - .9) / 1.3));                                   // the column thins out as you step into it
      if (fade <= .02) continue; const cr = r * .86;
      for (let b = 0; b < B; b++) {
        const y0 = y + m.h * b / B, y1 = y + m.h * (b + 1) / B, al = .34 * fade * Math.pow(1 - b / B, 1.5) * (.8 + .2 * Math.sin(T * 2.4 + b * .7)) * A;
        for (let i = 0; i < N; i++) quad(P(cr, i, y0), P(cr, i + 1, y0), P(cr, i + 1, y1), P(cr, i, y1), [.5, 1, .7, al], null, 'flat');
      }
    }
  }
  function markerTick(me) {
    if (!markers) return;
    for (const k in DOORS) {
      const d = DOORS[k], vis = H.inside && !H.busy && !mirrorOn && (d.inside ? cab === d.cab : cab == null), dist = Math.hypot(me.x - (OX + d.x), me.z - (OZ + d.z));
      if (!vis || dist > 4.5) { hideMarker(k); continue }
      const p = W(d.x, 0, d.z); putMarker(k, p[0], p[1] + .01, p[2], d.out ? .3 : .24, .85, dist < 1.0, dist);
    }
  }

  /* ---- per-frame: returns the prompt to show (or null) ---- */
  H.tick = function (me, dt) {
    if (!H.inside) return null;
    if (nT++ % 30 === 0) attach();
    bagStep(dt); markerTick(me);
    if (H.lying && H.lyingAt) root.ODM.tst.setH([H.lyingAt[0], H.lyingAt[1] + hh() + .03, H.lyingAt[2]]);
    if (cab) cabAim(me);
    if (H.busy) return null;
    if (mirrorOn) return { label: 'Step back', run: () => mirror(false) };
    const lx = me.x - OX, lz = me.z - OZ;
    let best = null, bd = 9;
    for (const k in DOORS) { const d = DOORS[k]; if (d.inside ? cab !== d.cab : cab != null) continue; const q = Math.hypot(lx - d.x, lz - d.z); if (q < .62 && q < bd) { bd = q; best = { label: d.label, run: () => H.door(d) }; } }
    if (best) return best;
    const mk = (k, run) => { const s = SPOTS[k]; if (s.in ? cab !== s.in : cab != null) return; const q = Math.hypot(lx - s.x, lz - s.z); if (q < s.r && q < bd) { bd = q; best = { label: s.label, run }; } };
    mk('bed', () => H.sleep()); mk('bag', () => H.punch()); mk('mirror', () => mirror(true)); mk('bath', () => H.bath()); mk('toilet', () => H.toilet());
    return best;
  };
  function setDoor() {                                                       // the wooden door on the house next to your street
    const d = CFG.ext.door, m = doorA.mat, c = Math.cos(d.yaw), n = Math.sin(d.yaw);
    const e = CFG.ext, h = root.__world.cast([e.x, e.y != null ? e.y + 1.5 : 1.6, e.z], [0, -1, 0], 6); doorY = h ? h.p[1] : 0;   // ground in front of the door (not the eaves above it)
    m.fill(0); m[0] = c; m[2] = -n; m[5] = 1; m[8] = n; m[10] = c; m[12] = d.x; m[13] = doorY; m[14] = d.z; m[15] = 1; doorA.x = d.x; doorA.z = d.z; doorA.y = doorY; doorA.hidden = false;
  }
  let outN = 0;
  H.outTick = function (me) {                                                // outside: a marker over your front door, and the prompt when you are at it
    if (!ready || H.inside) { hideMarker('ext'); return null }
    if (outN++ % 30 === 0) attach(); if (doorY == null || outN === 1) setDoor();
    const d = CFG.ext.door, dist = Math.hypot(me.x - d.x, me.z - d.z);
    if (CFG.ext._out === undefined) CFG.ext._out = ((me.x - d.x) * Math.sin(d.yaw) + (me.z - d.z) * Math.cos(d.yaw)) >= 0 ? 1 : -1;       // the street side: where you were when it was first needed
    if (dist > 24 || H.busy) hideMarker('ext');
    else { const o = CFG.ext._out * .62; putMarker('ext', d.x + Math.sin(d.yaw) * o, doorY + .02, d.z + Math.cos(d.yaw) * o, .34, .95, dist < 1.9, dist) }
    return dist < 1.9 && !H.busy ? { label: 'Enter your house', run: () => H.enter() } : null;
  };
  /* where the exterior front door is: read from world.json (start.house) once data is loaded */
  H.configure = function (w) { if (w && w.house) { CFG.ext = w.house; } };
})(window);
