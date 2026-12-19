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
  H.OX = OX; H.OY = OY; H.OZ = OZ; H.BOXES = BOXES; H.SPOTS = SPOTS; H.DOORS = DOORS;
  H.inside = false; H.busy = false; H._cab = v => { cab = v };
  let ready = false, loading = null, main = null, bagA = null, doorA = null, doorY = null, markers = null, cab = null, mirrorOn = false;
  let nT = 0;
  const bag = { th: 0, w: 0, dx: 1, dz: 0, t: 0, pend: null };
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
    const l = Math.hypot(dx, dz) || 1; bag.dx = dx / l; bag.dz = dz / l; bag.w += (power || 2.2); if (bag.w > 5) bag.w = 5;
    try { root.STORY.audio.punch(power); } catch (e) { }
    try { S.emit('bag:hit', { power }) } catch (e) { }
  };
  function bagStep(dt) {                                                    // damped pendulum, L ~ 0.95 m
    if (!bagA || bagA.hidden) return;
    bag.w += (-9.8 / .95 * Math.sin(bag.th) - .55 * bag.w) * dt; bag.th += bag.w * dt;
    if (Math.abs(bag.th) < 1e-4 && Math.abs(bag.w) < 1e-3) { bag.th = 0; bag.w = 0 }
    if (bag.th < -.15) { bag.th = -.15; if (bag.w < 0) bag.w = -bag.w * .55 }                    // it swings away and back, but the back-swing stops short of the person who hit it
    const a = Math.max(-.7, Math.min(.7, bag.th)); setMat(bagA, -a * bag.dz, a * bag.dx);
  }

  /* ---- entering / leaving ---- */
  const attach = () => { const L = root.__actors.list; for (const a of [main, bagA, doorA]) if (a && L.indexOf(a) < 0) L.push(a); };   // ACT.clearAll() empties the list on new game / load
  const setBoxes = on => root.__world.setBoxes(on ? BOXES : []);
  function put(x, z, yaw) {                                                 // room-local -> player
    const p = W(x, 0, z); root.ODM.tst.setH([p[0], p[1] + hh() + .03, p[2]]); if (yaw != null) root.__st.wyaw = yaw; root.__st.wpitch = .12;
    if (G() && G().clearKeys) G().clearKeys();
  }
  H.enter = async function (opt) {
    opt = opt || {}; if (H.busy) return; H.busy = true;
    try {
      await H.load(); await UI().fadeTo(true, opt.quick ? 250 : 520);
      H.prevNoOdm = root.__noOdm; root.__noOdm = true; setBoxes(true); attach(); main.hidden = false; bagA.hidden = false; H.inside = true; root.__interior = 1; root.__ceilY = OY + 1.55; cab = null; cabCam(null); root.__rad = .17;
      if (S.crowd && S.crowd.fx && S.crowd.fx.loadClips) { try { await S.crowd.fx.loadClips(); } catch (e) { } }
      const sp = opt.at || { x: 1.45, z: .5, yaw: -Math.PI / 2 }; put(sp.x, sp.z, sp.yaw);
      root.__noTitan = true; ensureMarkers(); await sleep(260); await UI().fadeTo(false, opt.quick ? 250 : 650);
    } finally { H.busy = false; }
  };
  H.exit = async function () {
    if (H.busy) return; H.busy = true;
    try {
      await UI().fadeTo(true, 520); mirror(false); cabCam(null); unlie(); dress(); root.__rad = 0;
      setBoxes(false); main.hidden = true; bagA.hidden = true; H.inside = false; root.__interior = 0; cab = null; root.__noOdm = H.prevNoOdm; if (S.flag && S.flag('titans_active')) root.__noTitan = false;
      const e = CFG.ext; const g = G(); const s = g.snap(e.x, e.z); g.teleport(s.x, s.z, e.yaw, .1); root.__st.wyaw = e.yaw;
      if (markers) markers.style.display = 'none';
      await sleep(260); await UI().fadeTo(false, 650);
    } finally { H.busy = false; }
    if (H.afterExit) { const f = H.afterExit; H.afterExit = null; try { await f(); } catch (e) { console.error(e); } }
  };
  H.spawnInside = async function () {                                       // new game: wake up next to the bed
    await H.load(); H.prevNoOdm = root.__noOdm; root.__noOdm = true; setBoxes(true); attach(); main.hidden = false; bagA.hidden = false; H.inside = true; root.__interior = 1; root.__ceilY = OY + 1.55; cab = null; cabCam(null); unlie(); root.__rad = .17;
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
  H.undress = undress; H.dress = dress;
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
      await sleep(1300); unlie(); put(-1.0, .5, Math.PI * .5); await sleep(150); await UI().fadeTo(false, 900); UI().toast('You slept until ' + hhmm(h2) + '.', 3200);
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
    mirrorOn = !!on; const c = root.__cine; if (!c) return;
    if (on) { const f = W(1.34, .6, -.7), t = W(1.34, .5, -1.32); const p = W(1.34, .62, -1.78), tg = W(1.34, .54, -1.3); put(1.34, -1.3, Math.PI); c.on = true; c.pos = p; c.target = tg; c.fov = .72; if (!H._mf) { H._mf = doc.createElement('div'); H._mf.className = 'hz-mirror'; doc.body.appendChild(H._mf) } H._mf.style.display = 'block'; }
    else { c.on = false; if (H._mf) H._mf.style.display = 'none'; }
  }

  /* ---- door markers (GTA style): a glowing ring on the ground with a soft column of light, in proportion with the door, seen only when you are close to it ---- */
  const MK_HTML = '<u class="c"></u><u class="g"></u><u class="r"></u><u class="r2"></u><i class="s s1"></i><i class="s s2"></i><i class="s s3"></i>';
  function ensureMarkers() {
    if (markers) { markers.style.display = ''; return }
    if (!doc.getElementById('hz-style')) {
      const st = doc.createElement('style'); st.id = 'hz-style';
      st.textContent = '.hz-wrap{position:fixed;inset:0;pointer-events:none;z-index:33;overflow:hidden}.hz-m{position:absolute;left:0;top:0;width:0;height:0;--rx:20px;--ry:6px;--h:60px;opacity:.9;will-change:transform}' +
        '.hz-m u,.hz-m i{position:absolute;display:block}' +
        '.hz-m .c{left:calc(var(--rx)*-1);bottom:0;width:calc(var(--rx)*2);height:var(--h);background:repeating-linear-gradient(90deg,rgba(150,255,185,.0) 0,rgba(150,255,185,.16) 14%,rgba(150,255,185,.04) 30%,rgba(150,255,185,.0) 46%),linear-gradient(to top,rgba(120,255,170,.68),rgba(120,255,170,.3) 40%,rgba(120,255,170,0));-webkit-mask-image:linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent);mask-image:linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent);animation:hzf 2.6s linear infinite;background-size:100% 100%,100% 100%}' +
        '.hz-m .g{left:calc(var(--rx)*-1);top:calc(var(--ry)*-1);width:calc(var(--rx)*2);height:calc(var(--ry)*2);border-radius:50%;background:radial-gradient(ellipse at 50% 50%,rgba(130,255,180,.46),rgba(80,230,140,.2) 60%,rgba(80,230,140,0) 72%)}' +
        '.hz-m .r{left:calc(var(--rx)*-1);top:calc(var(--ry)*-1);width:calc(var(--rx)*2 - 4px);height:calc(var(--ry)*2 - 4px);border-radius:50%;border:2px solid rgba(190,255,215,.95);box-shadow:0 0 10px 1px rgba(110,255,165,.8),inset 0 0 10px rgba(110,255,165,.55)}' +
        '.hz-m .r2{left:calc(var(--rx)*-.62);top:calc(var(--ry)*-.62);width:calc(var(--rx)*1.24);height:calc(var(--ry)*1.24);border-radius:50%;border:1px solid rgba(190,255,215,.5)}' +
        '.hz-m .s{width:3px;height:3px;border-radius:50%;background:#d6ffe4;box-shadow:0 0 6px 2px rgba(120,255,170,.9);bottom:0;opacity:0}.hz-m .s1{left:calc(var(--rx)*-.5);animation:hzs 2.2s linear infinite}.hz-m .s2{left:calc(var(--rx)*.1);animation:hzs 2.9s .8s linear infinite}.hz-m .s3{left:calc(var(--rx)*.55);animation:hzs 2.5s 1.4s linear infinite}' +
        '.hz-m.n{opacity:1}.hz-m.n .r{border-color:#fff;box-shadow:0 0 14px 3px rgba(150,255,190,.95),inset 0 0 12px rgba(150,255,190,.7)}' +
        '@keyframes hzf{from{background-position:0 0,0 0}to{background-position:var(--rx) 0,0 0}}@keyframes hzs{0%{opacity:0;transform:translateY(0)}15%{opacity:.95}100%{opacity:0;transform:translateY(calc(var(--h)*-.95))}}';
      doc.head.appendChild(st);
    }
    markers = doc.createElement('div'); markers.className = 'hz-wrap'; doc.body.appendChild(markers);
    markers._els = {};
  }
  /* put a marker on the ground at world (x,y,z): ring radius r, column height ht, both measured in the world and projected, so it is always the size of the doorway it marks */
  function putMarker(key, x, y, z, r, ht, near) {
    ensureMarkers(); let e = markers._els[key]; if (!e) { e = markers._els[key] = doc.createElement('div'); e.className = 'hz-m'; e.innerHTML = MK_HTML; markers.appendChild(e) }
    const G_ = G(), c = G_.project(x, y, z); if (!c || c.cw <= 0) { e.style.display = 'none'; return }
    const nx = c.cx / c.cw, ny = c.cy / c.cw; if (Math.abs(nx) > 1.25 || Math.abs(ny) > 1.25) { e.style.display = 'none'; return }
    const a = G_.project(x + r, y, z), b = G_.project(x, y, z + r), t = G_.project(x, y + ht, z); if (!a || !b || !t || a.cw <= 0 || b.cw <= 0 || t.cw <= 0) { e.style.display = 'none'; return }
    const W_ = innerWidth, H_ = innerHeight, X = (nx * .5 + .5) * W_, Y = (1 - (ny * .5 + .5)) * H_, sx = q => (q.cx / q.cw * .5 + .5) * W_, sy = q => (1 - (q.cy / q.cw * .5 + .5)) * H_;
    const rx = Math.max(Math.abs(sx(a) - X), Math.abs(sx(b) - X), 3), ry = Math.max(Math.abs(sy(a) - Y), Math.abs(sy(b) - Y), 1.5), hp = Math.max(4, Y - sy(t));
    e.style.display = ''; e.className = 'hz-m' + (near ? ' n' : ''); e.style.setProperty('--rx', rx.toFixed(1) + 'px'); e.style.setProperty('--ry', ry.toFixed(1) + 'px'); e.style.setProperty('--h', Math.min(hp, H_ * .6).toFixed(1) + 'px'); e.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px)';
  }
  function hideMarker(k) { if (markers && markers._els[k]) markers._els[k].style.display = 'none' }
  function markerTick(me) {
    if (!markers) return;
    for (const k in DOORS) {
      const d = DOORS[k], vis = H.inside && !H.busy && !mirrorOn && (d.inside ? cab === d.cab : cab == null), dist = Math.hypot(me.x - (OX + d.x), me.z - (OZ + d.z));
      if (!vis || dist > 4.5) { hideMarker(k); continue }
      const p = W(d.x, 0, d.z); putMarker(k, p[0], p[1] + .01, p[2], d.out ? .3 : .24, .85, dist < 1.0);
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
    else { const o = CFG.ext._out * .62; putMarker('ext', d.x + Math.sin(d.yaw) * o, doorY + .02, d.z + Math.cos(d.yaw) * o, .34, .95, dist < 1.9) }
    return dist < 1.9 && !H.busy ? { label: 'Enter your house', run: () => H.enter() } : null;
  };
  /* where the exterior front door is: read from world.json (start.house) once data is loaded */
  H.configure = function (w) { if (w && w.house) { CFG.ext = w.house; } };
})(window);
