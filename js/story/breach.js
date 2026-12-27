/* The Fall of Shiganshina: the Colossal Titan breaks the gate, the Titans pour in, the district runs for the canal and the last boat leaves.
   One module, eight phases (see PHASES below). Everything here is layered ON the existing systems: the crowd roster is borrowed for the refugees (S.crowd, crowd_nav),
   the Colossal is the opening's colossal2 with its own C2 clips, the Titans are the AoTWA models driven by the T: clips, the boat is one of the canal's real boats
   (boats.js crew, captain included), the mission is a normal quest. A temporary developer entry (Game Settings) jumps straight here without touching the campaign or any save. */
(function (root) {
  'use strict';
  const S = root.STORY, doc = root.document, B = S.breach = { dev: false, running: false };
  const TAU = Math.PI * 2, rnd = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sleep = ms => new Promise(r => setTimeout(r, ms));
  const au = (n, ...a) => { try { const f = S.audio && S.audio[n]; if (f) f.apply(S.audio, a); } catch (e) { } };
  const ui = (n, ...a) => { try { const f = S.ui && S.ui[n]; if (f) return f.apply(S.ui, a); } catch (e) { } };
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  /* ---------------- fixed places (measured in the engine) ---------------- */
  const K = {
    gateX: 0, wallZ0: 0.1, wallZ1: 13.2, colZ: 27.4, colH: 62, plaza: [0, -34],
    dockS: 288.2, dockLat: -3.2, bank: [96.7, -59.8], dockDir: -1,                 // the berth: the straight reach of the canal at x~95, the gate-side bank, bow pointing east (away from the gate)
    deck: 1.0
  };
  let host = null, snap = null, T = 0, loopOn = false, cv = null, g = null, CW = 0, CH = 0, raf = 0, lastT = 0, fxL = null;
  const chunks = [], civs = [], titans = [], H = { project: (x, y, z) => host.project(x, y, z) };
  let col = null, hole = 0, grade = { dark: 0, heat: 0, ember: 0 }, ph = 0, hookT = 0, boat = null, quest = null, ending = false;
  const G = () => host.G;
  const world = () => root.__world;

  /* ======================================================== overlay: smoke, fire, lightning, debris, light ======================================================== */
  function ovOpen() {
    if (cv) return; cv = doc.createElement('canvas'); cv.id = 'sv-breach-fx'; cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:3'; doc.body.appendChild(cv); g = cv.getContext('2d');
    fxL = { puffs: S.fx.puffs(H), bolts: S.fx.bolts(H), shocks: S.fx.shocks(H), flashes: S.fx.flashes(), rays: S.fx.rays(H) };
    resize(); root.addEventListener('resize', resize); T = 0; lastT = performance.now(); loopOn = true; raf = root.requestAnimationFrame(loop);
  }
  function ovClose() { loopOn = false; if (raf) root.cancelAnimationFrame(raf); root.removeEventListener('resize', resize); if (cv && cv.parentNode) cv.parentNode.removeChild(cv); cv = g = fxL = null; chunks.length = 0; }
  function resize() { if (!cv) return; const k = Math.min(1, 900 / Math.max(root.innerWidth, 1)); CW = Math.max(320, Math.round(root.innerWidth * k)); CH = Math.round(root.innerHeight * k); cv.width = CW; cv.height = CH; }
  const scr = (x, y, z) => { const p = host.project(x, y, z); if (!p || p.cw <= 0.05) return null; return { x: (p.cx / p.cw * 0.5 + 0.5) * CW, y: (0.5 - p.cy / p.cw * 0.5) * CH, w: p.cw }; };
  function loop(now) {
    if (!loopOn) return; raf = root.requestAnimationFrame(loop); const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now; T += dt;
    try { tick(dt); } catch (e) { if (!B._err) { B._err = 1; console.error('[breach] tick', e); } }
    fxL.puffs.update(dt); fxL.bolts.update(T); fxL.shocks.update(T); fxL.flashes.update(T); fxL.rays.update(T); stepChunks(dt);
    g.clearRect(0, 0, CW, CH);
    if (grade.dark > 0.01) { g.fillStyle = 'rgba(8,10,22,' + (grade.dark * 0.5).toFixed(3) + ')'; g.fillRect(0, 0, CW, CH); }
    fxL.rays.draw(g, CW, CH); fxL.puffs.draw(g, CW, CH, occ); drawChunks(); fxL.bolts.draw(g, CW, CH); fxL.shocks.draw(g, CW, CH);
    if (grade.heat > 0.01) { g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(CW / 2, CH * 0.42, CH * 0.1, CW / 2, CH * 0.5, CH * 0.95); gr.addColorStop(0, 'rgba(255,120,40,' + (grade.heat * 0.16).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(120,20,0,' + (grade.heat * 0.2).toFixed(3) + ')'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH); g.globalCompositeOperation = 'source-over';
      const hz = Math.sin(T * 6) * 0.5 + 0.5; g.fillStyle = 'rgba(255,200,140,' + (grade.heat * 0.025 * hz).toFixed(4) + ')'; for (let i = 0; i < 6; i++) g.fillRect(0, CH * (0.15 + i * 0.12) + Math.sin(T * 3 + i) * 5, CW, 3); }
    fxL.flashes.draw(g, CW, CH);
  }
  /* the overlay has no depth: smoke that is behind the wall (seen from inside the district) is hidden below the wall top */
  const occ = p => { const E = root.__E, c = E && E.camPos; if (!c || c[2] > 1) return 1; return p[2] > 13.5 ? clamp((p[1] - 44) / 7, 0, 1) : 1; };
  /* falling stone, brick and dust: real 3D pieces (gravity, bounce, rest) drawn as tumbling quads */
  function chunk(p, v, s) { if (chunks.length > 190) chunks.shift(); const tone = 0.55 + rnd() * 0.45; chunks.push({ p: p.slice(), v: v.slice(), r: rnd() * TAU, sp: (rnd() - 0.5) * 9, s, c: [Math.round(112 * tone), Math.round(88 * tone), Math.round(68 * tone)], t: 0, rest: false, life: 9 + rnd() * 5 }); }
  function stepChunks(dt) {
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i]; c.t += dt; if (c.t > c.life) { chunks.splice(i, 1); continue; } if (c.rest) continue;
      c.v[1] -= 24 * dt; c.p[0] += c.v[0] * dt; c.p[1] += c.v[1] * dt; c.p[2] += c.v[2] * dt; c.r += c.sp * dt; const gy = (world().gh(c.p[0], c.p[2]) || 0) + c.s * 0.3;
      if (c.p[1] < gy) { c.p[1] = gy; if (Math.abs(c.v[1]) > 2.5) { c.v[1] *= -0.32; c.v[0] *= 0.6; c.v[2] *= 0.6; c.sp *= 0.5; if (rnd() < 0.5 && fxL) fxL.puffs.add({ kind: 'dust', p: c.p.slice(), v: [0, 1.2, 0], r: c.s * 1.4, gr: 1.8, l: 1.6, a: 0.45 }); } else { c.rest = true; c.sp = 0; } }
    }
  }
  function drawChunks() {
    for (const c of chunks) {
      const a = scr(c.p[0], c.p[1], c.p[2]), b = scr(c.p[0], c.p[1] + c.s, c.p[2]); if (!a || !b) continue; const pr = clamp(Math.abs(b.y - a.y), 1.3, CH * 0.09); if (a.x < -30 || a.x > CW + 30 || a.y < -30 || a.y > CH + 30) continue;
      g.save(); g.translate(a.x, a.y); g.rotate(c.r); g.fillStyle = 'rgb(' + c.c[0] + ',' + c.c[1] + ',' + c.c[2] + ')'; g.fillRect(-pr * 0.8, -pr * 0.5, pr * 1.6, pr); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(-pr * 0.8, 0, pr * 1.6, pr * 0.5); g.fillStyle = 'rgba(255,230,190,0.2)'; g.fillRect(-pr * 0.8, -pr * 0.5, pr * 1.6, pr * 0.16); g.restore();
    }
  }
  const smoke = (c, n, o) => fxL && fxL.puffs.burst('smoke', c, n, o), dust = (c, n, o) => fxL && fxL.puffs.burst('dust', c, n, o), fire = (c, n, o) => fxL && fxL.puffs.burst('fire', c, n, o), steam = (c, n, o) => fxL && fxL.puffs.burst('steam', c, n, o), embers = (c, n, o) => fxL && fxL.puffs.burst('ember', c, n, o);
  const flash = (peak, dur, col) => fxL && fxL.flashes.add({ peak: peak || 1, dur: dur || 0.6, col: col || [255, 244, 214] });
  const bolt = (x, z, h, w) => fxL && fxL.bolts.strike({ a: [x + (rnd() - 0.5) * 60, 330, z + 60 + (rnd() - 0.5) * 30], b: [x, h || 0, z], t0: T, dur: 0.55, w: w || 3, forks: 5 });

  /* ======================================================== the gate: engine hole + debris ======================================================== */
  function setHole(u) { const E = root.__E; if (!E) return; hole = u; if (u <= 0) { E.hole = null; return; } const hw = 1.8 + 4.7 * u, hh = 2.6 + 13.4 * u; E.hole = [K.gateX - hw, 0.5, -4.2, K.gateX + hw, hh, 17.2]; }
  async function breakGate(strength) {
    const t0 = T, n = 16;
    for (let i = 1; i <= n; i++) {
      const u = Math.pow(i / n, 0.6) * strength; setHole(Math.max(u, hole)); const hw = 1.8 + 4.7 * u, hh = 2.6 + 13.4 * u;
      for (let k = 0; k < 4; k++) chunk([K.gateX + (rnd() - 0.5) * hw * 2, 0.8 + rnd() * hh, -3.2 + rnd() * 2], [(rnd() - 0.5) * 16, 3 + rnd() * 11, -(5 + rnd() * 16)], 0.25 + rnd() * 0.55);
      dust([K.gateX, 5, -2], 2, { speed: 8, up: 3, r: 2.6, gr: 3, l: 3, a: 0.4, spread: [hw * 2, hh, 3], fz: 1.4 });
      au('stoneCrack', 1); if (i % 3 === 0) au('debris', 1); await sleep(70);
    }
    void t0;
  }

  /* ======================================================== phase helpers: camera, player ======================================================== */
  const cam = (p, t, f) => host.cineOn(p, t, f || 1.15);
  const camOff = () => host.cineOff();
  function player(x, z, yaw) { const q = G().snap(x, z); G().teleport(q.x, q.z, yaw, 0.12); }
  function lockOn(on) { document.body.classList.toggle('sv-letterbox', !!on); ui('letterbox', !!on); }
  const fsm = s => { try { S.fsm.set(s); host.applyFsm(); } catch (e) { } };
  function say(text, ms) { ui('toast', text, ms || 3200); }

  /* ======================================================== the Colossal ======================================================== */
  const c2len = { in: 51, jt_roar: 87, atk02: 31, atk01: 61, idle: 81 };
  function colClip(name, sec) { if (!col) return; col.forceClip = null; col.idle = 'C2:' + name; col.clipT = Math.min(sec, (c2len[name] - 1) / 30 - 0.001); col.roarW = 0; }
  async function spawnColossal() {
    await host.ensureModels(['colossal2']); const A = S.actors; if (!root.__actors.has('colossal2')) return;
    const sc = A.scaleFor(A.bodyH('colossal2'), K.colH), gy = G().gh(K.gateX, K.colZ);
    col = root.__actors.add({ key: 'colossal2', kind: 'titan', x: K.gateX, z: K.colZ, yaw: Math.PI, scale: sc, idle: 'C2:idle', clipT: 0.4, vg: gy - 50 }); col.noCollide = true; col._gy = gy;
    col.hidden = false;
  }
  function killColossal() { if (col) { try { root.__actors.remove(col.id); } catch (e) { } col = null; } }
  async function playColossal(name, from, to, secs) { const t0 = T; for (; ;) { const u = clamp((T - t0) / secs, 0, 1); colClip(name, lerp(from, to, u)); if (u >= 1) break; await sleep(16); } }
  const colHead = () => [K.gateX, K.colH * 0.9, K.colZ - 3];

  /* ======================================================== the Titans ======================================================== */
  /* the Titan cast: the seven AoTWA models (every one correctly rigged on the same Bip001 skeleton as the arena Titan, driven by the same T: clips),
     two to a model, each pair differing in height, build, skin tone and gait. Heights are real metres against the 1.7 m civilians: 5 to 15 m class as in the anime. */
  const CAST = [
    { k: 'titan_smile', h: 9.0, g: 'run', w: 1.0, c: [1, 1, 1] }, { k: 'titan_skinny', h: 12.0, g: 'norm', w: 1.0, c: [1.04, 0.98, 0.94] },
    { k: 'titan_fat', h: 8.0, g: 'norm', w: 1.08, c: [1.0, 0.96, 0.92] }, { k: 'titan_muscular', h: 13.0, g: 'norm', w: 1.0, c: [0.94, 0.9, 0.9] },
    { k: 'titan_bighead', h: 5.5, g: 'run', w: 1.0, c: [1.06, 1.02, 0.96] }, { k: 'titan_bighead', h: 10.0, g: 'walk', w: 0.96, c: [0.98, 1, 1.02] },
    { k: 'titan_beard', h: 15.0, g: 'norm', w: 0.96, c: [0.92, 0.9, 0.88] }, { k: 'titan_skinny', h: 7.0, g: 'run', w: 0.94, c: [0.9, 0.95, 1.0] },
    { k: 'titan_smile', h: 11.0, g: 'norm', w: 1.06, c: [0.96, 0.92, 0.9] }, { k: 'titan_fat', h: 6.0, g: 'walk', w: 1.14, c: [1.08, 1.04, 0.98] },
    { k: 'titan_muscular', h: 9.5, g: 'run', w: 0.96, c: [1.02, 0.96, 0.9] }, { k: 'titan_bighead', h: 8.0, g: 'norm', w: 1.1, c: [0.9, 0.92, 0.96] },
    { k: 'titan_smile', h: 12.5, g: 'norm', w: 0.92, c: [1.04, 0.98, 0.94] }, { k: 'titan_beard', h: 6.5, g: 'walk', w: 1.1, c: [1.0, 1.0, 0.94] }];
  const TKEYS = Array.from(new Set(CAST.map(c => c.k)));
  function mkTitan(i, x, z, o) {
    o = o || {}; const c = o.cast || CAST[i % CAST.length], key = c.k, h = o.h || c.h, A = S.actors;
    if (!root.__actors.has(key)) return null; const sc = A.scaleFor(A.bodyH(key), h);
    const a = root.__actors.add({ key, kind: 'titan', x, z, yaw: Math.PI, scale: sc, idle: 'T:Zombie Idle', vg: G().gh(x, z) }); if (!a) return null; a.noCollide = true; a.fade = 0.2;
    a.wide = c.w; const tint = c.c; a.tintFn = () => [tint[0], tint[1], tint[2], 2];
    const gait = o.boss ? 'run' : c.g;
    const t = { a, key, h, s: sc, gait, x, z, yaw: Math.PI, spd: 0, v: (gait === 'run' ? 8.4 + rnd() * 1.4 : gait === 'walk' ? 3.6 + rnd() * 0.6 : 5.4 + rnd() * 1.2), mode: 'enter', gate: o.gate != null ? o.gate : (rnd() - 0.5) * 7, target: null, eat: 0, step: rnd(), path: null, pi: 0, rp: 0, wp: null, born: T, clip: '', rate: 1, boss: !!o.boss, idle: 0 };
    t.id = titans.length; t.rc = 0; t.spread = 0; titans.push(t); return t;
  }
  const runRate = (t, v) => clamp(v / (2.8 * t.h), 0.28, 1.0), walkRate = (t, v) => clamp(v / (0.8 * t.h), 0.3, 1.0);
  function tClip(t, name, rate, scrub) {
    const a = t.a; if (scrub != null) { a.forceClip = null; a.idle = 'T:' + name; a.clipT = scrub; t.clip = ''; return; }
    a.clipT = null; if (t.clip !== name || Math.abs(t.rate - rate) > 0.04) { a.forceClip = ['T:' + name, rate]; t.clip = name; t.rate = rate; a.fade = 0.25; }
  }
  const tlen = { 'Zombie Biting': 71, 'Zombie Attack': 80, 'Zombie Idle': 128, 'Zombie Reaction Hit': 61, 'Zombie Headbutt': 79 };
  const nearestCiv = (x, z, maxD, wantDoom) => { let b = null, bd = maxD; for (const c of civs) { if (c.mode === 'eaten' || c.mode === 'caught' || c.mode === 'aboard' || c.mode === 'hop') continue; if (wantDoom && c.fate !== 'doom') continue; const d = Math.hypot(c.n.x - x, c.n.z - z); if (d < bd && !c.taken) { bd = d; b = c; } } return b; };
  const ROAM = [[-60, -20], [-110, -50], [-30, -95], [40, -110], [-70, -130], [20, -20], [-120, -100], [60, -140], [-20, -140], [-150, -20], [0, -70], [-85, -75]];
  const Nav = () => S.nav;
  function pathTo(x, z, gx, gz) { try { const N = Nav(); if (!N) return null; const p = N.path(x, z, gx, gz); return p && p.length ? p : null; } catch (e) { return null; } }
  function follow(o, dt, spd, rad) {                                 // walk the stored path; returns true on arrival
    const p = o.path; if (!p || o.pi >= p.length) return true; const w = p[o.pi], dx = w[0] - o.x, dz = w[1] - o.z, d = Math.hypot(dx, dz);
    if (d < (rad || 0.8)) { o.pi++; return o.pi >= p.length; } const k = Math.min(1, spd * dt / d); o.x += dx * k; o.z += dz * k; return false;
  }
  function turnTo(o, yaw, rate, dt) { o.yaw += clamp(angDiff(o.yaw, yaw), -rate * dt, rate * dt); }
  function stomp(t, dt, moving) {
    t.step -= dt * moving * 1.6 / Math.max(0.5, t.h * 0.12); if (t.step > 0) return; t.step = 1; const me = G().pos(), d = Math.hypot(t.x - me.x, t.z - me.z); if (d > 90) return;
    au('thud', clamp(t.h / 10 * (1 - d / 95), 0.05, 1)); if (d < 28) { dust([t.x, G().gh(t.x, t.z) + 0.2, t.z], 2, { speed: 3, up: 1.4, r: 1.6 + t.h * 0.12, gr: 2, l: 2, a: 0.35, spread: [1, 0.3, 1] }); if (d < 14 && t.h > 6) ui('shake', 120); }
  }
  function tStep(t, dt) {
    const a = t.a, G_ = G(), me = G_.pos(); let moving = 0;
    if (t.mode === 'enter') {                                              // through the broken gate, straight and fast
      const tx = lerp(K.gateX, t.gate, 0.9), tz = -9 - rnd() * 0; const dx = (t.gx != null ? t.gx : tx) - t.x, dz = tz - t.z; const d = Math.hypot(dx, dz);
      if (d < 3 || t.z < -8) { t.mode = 'roam'; t.path = null; t.rp = 0; t.spread = 3 + (t.id % 5) * 1.2; t.wp = ROAM[(t.id * 5) % ROAM.length].slice(); } else { turnTo(t, Math.atan2(dx, dz), 3, dt); t.x += Math.sin(t.yaw) * t.v * dt; t.z += Math.cos(t.yaw) * t.v * dt; moving = 1; tClip(t, 'Running', runRate(t, t.v)); }
    } else if (t.mode === 'hunt' || t.mode === 'roam') {
      t.rp -= dt; if (t.rp <= 0) {                                         // re-plan: the nearest doomed civilian, else the nearest anyone, else a street far from the quay
        t.rp = 2.2 + rnd() * 1.6; t.spread -= t.rp; let tg = t.spread > 0 ? null : (nearestCiv(t.x, t.z, 70, true) || nearestCiv(t.x, t.z, 12, false));
        if (tg) { t.target = tg; t.wp = null; t.path = pathTo(t.x, t.z, tg.n.x, tg.n.z); t.pi = 0; t.mode = 'hunt'; }
        else { t.target = null; if (!t.wp || Math.hypot(t.wp[0] - t.x, t.wp[1] - t.z) < 8) { const pick = ROAM[(t.id * 5 + (t.rc++) * 3 + 1) % ROAM.length], q = Nav() && Nav().nearest ? Nav().nearest(pick[0], pick[1], 20) : pick; t.wp = q ? [q.x != null ? q.x : q[0], q.z != null ? q.z : q[1]] : pick; t.path = pathTo(t.x, t.z, t.wp[0], t.wp[1]); t.pi = 0; if (!t.path) { t.rp = 6; } } t.mode = 'roam'; }
      }
      if (t.target && (t.target.mode === 'eaten' || t.target.mode === 'aboard')) { t.target = null; t.rp = 0; }
      const spd = t.mode === 'hunt' ? t.v : t.v * 0.55, h0 = t.x, h1 = t.z;
      if (t.target) { const dd = Math.hypot(t.target.n.x - t.x, t.target.n.z - t.z); if (dd < 0.34 * t.h + 0.6) { t.mode = 'eat'; t.eat = 0; t.target.mode = 'caught'; t.target.taken = t; } else if (t.path && t.pi < t.path.length) { const p = t.path[t.pi]; turnTo(t, Math.atan2(p[0] - t.x, p[1] - t.z), 2.6, dt); const dd2 = Math.hypot(p[0] - t.x, p[1] - t.z); if (dd2 < 1.2 + t.h * 0.1) t.pi++; else { t.x += Math.sin(t.yaw) * spd * dt; t.z += Math.cos(t.yaw) * spd * dt; } } else { turnTo(t, Math.atan2(t.target.n.x - t.x, t.target.n.z - t.z), 2.6, dt); t.x += Math.sin(t.yaw) * spd * dt; t.z += Math.cos(t.yaw) * spd * dt; } }
      else if (!t.path && t.wp) { turnTo(t, Math.atan2(t.wp[0] - t.x, t.wp[1] - t.z), 1.8, dt); t.x += Math.sin(t.yaw) * spd * dt; t.z += Math.cos(t.yaw) * spd * dt; }
      else if (t.path && t.pi < t.path.length) { const p = t.path[t.pi]; turnTo(t, Math.atan2(p[0] - t.x, p[1] - t.z), 1.8, dt); if (Math.hypot(p[0] - t.x, p[1] - t.z) < 1.2 + t.h * 0.1) t.pi++; else { t.x += Math.sin(t.yaw) * spd * dt; t.z += Math.cos(t.yaw) * spd * dt; } }
      moving = Math.hypot(t.x - h0, t.z - h1) / Math.max(dt, 1e-4); if (t.mode !== 'eat') tClip(t, moving > 4.6 ? 'Running' : 'Zombie Walk', moving > 4.6 ? runRate(t, moving) : walkRate(t, moving));
    } else if (t.mode === 'eat') {                                          // the grab and the bite: no gore, the person is simply gone at the top of the bite
      t.eat += dt; const tg = t.target; if (tg) turnTo(t, Math.atan2(tg.n.x - t.x, tg.n.z - t.z), 5, dt); tClip(t, 'Picking Up', 1, Math.min(t.eat * 2.6, 9.4));
      if (tg && t.eat > 1.9 && tg.mode === 'caught') { tg.mode = 'eaten'; if (tg.a) tg.a.hidden = true; au('screech', 0.5); }
      if (t.eat > 3.5) { t.mode = 'hunt'; t.rp = 0; t.target = null; }
    } else if (t.mode === 'stare') {                                        // the last Titan: it has seen the boat
      turnTo(t, Math.atan2(boat.x - t.x, boat.z - t.z), 2.5, dt); tClip(t, 'Zombie Idle', 1);
    } else if (t.mode === 'boat') {
      const gx = t.gx, gz = t.gz; const dx = gx - t.x, dz = gz - t.z, d = Math.hypot(dx, dz); turnTo(t, Math.atan2(dx, dz), 2.6, dt);
      const want = t.hold ? 0 : t.v; if (d > 4 && want > 0) { t.x += Math.sin(t.yaw) * want * dt; t.z += Math.cos(t.yaw) * want * dt; moving = 1; tClip(t, 'Running', clamp(want / (1.15 * t.h), 0.6, 1.3)); } else tClip(t, 'Zombie Idle', 1);
    }
    // keep apart (a Titan never walks through another) and out of the player
    for (const o of titans) { if (o === t) continue; const dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz), m = 0.17 * (t.h + o.h); if (d < m && d > 0.01) { const k = (m - d) * 0.5 * Math.min(1, dt * 6); t.x += dx / d * k; t.z += dz / d * k; } }
    { const dx = t.x - me.x, dz = t.z - me.z, d = Math.hypot(dx, dz), m = 0.2 * t.h + 0.6; if (d < m && d > 0.01 && t.mode !== 'enter') { const k = (m - d) * Math.min(1, dt * 5); t.x += dx / d * k; t.z += dz / d * k; } }
    a.x = t.x; a.z = t.z; a.yaw = t.yaw; a.vg = G_.gh(t.x, t.z); stomp(t, dt, moving ? 1 : 0);
  }

  /* ======================================================== the civilians ======================================================== */
  function adopt() {                                                    // borrow people from the district: the visible ones first, the rest are walked into the square
    const C = S.crowd, R = C && C._t && C._t.R; if (!R) return; const me = G().pos(); const pool = R.filter(n => !n.inside && !n.own && !n.carrying).map(n => ({ n, d: Math.hypot(n.x - me.x, n.z - me.z) })).sort((a, b) => a.d - b.d);
    const want = 26; let k = 0;
    for (const { n } of pool) {
      if (k >= want) break; if (!n.actor) {                               // far away: bring them to a spot of the square
        const ang = rnd() * TAU, r = 6 + rnd() * 34, q = Nav() ? Nav().nearest(me.x + Math.cos(ang) * r, Math.min(-8, me.z - 4 + Math.sin(ang) * r * 0.7), 14) : null; if (!q) continue; n.x = q.x != null ? q.x : q[0]; n.z = q.z != null ? q.z : q[1];
      }
      n.own = true; n.q && (n.q.length = 0); n.path = null; n.state = 'breach'; n.clip = 'N:idle'; n.rate = 1; n.once = false;
      const fate = k % 3 === 0 ? 'doom' : 'live'; civs.push({ n, a: n.actor, mode: 'idle', fate, t: 0, path: null, pi: 0, spd: (fate === 'live' ? 3.5 : 3.0) * (0.85 + rnd() * 0.3), delay: 0, react: ['stare', 'turn', 'run', 'freeze', 'panic'][(k * 7 + (rnd() * 5 | 0)) % 5], seat: -1, aboard: false }); k++;
    }
  }
  function release() { for (const c of civs) { c.n.own = false; c.n.state = 'idle'; c.n.clip = 'N:idle'; if (c.mode === 'eaten') { c.n.inside = true; } } civs.length = 0; }
  const setClip = (c, clip, rate, once, ct) => { const n = c.n; n.clip = clip; n.rate = rate || 1; n.once = !!once; n.ct = ct || 0; };
  function civStep(c, dt) {
    const n = c.n, a = n.actor; c.a = a; c.t += dt; const me = G().pos();
    if (c.mode === 'idle') { if (c.t > 0.01 && (c.alarm != null)) { if (T >= c.alarm) { c.mode = 'react'; c.t = 0; c.rt = 0.4 + rnd() * 1.6; setClip(c, c.react === 'freeze' || c.react === 'stare' ? 'N:startle' : 'N:flinch', 1, true, 0); } } }
    else if (c.mode === 'react') {
      n.ct = c.t; if (c.react === 'stare') { turnTo(n, Math.atan2(K.gateX - n.x, 20 - n.z), 3, dt); } else if (c.react === 'turn') turnTo(n, Math.atan2(n.x - K.gateX, n.z - 10), 6, dt);
      if (c.t > c.rt + (c.react === 'freeze' ? 1.8 : c.react === 'stare' ? 1.2 : 0)) { c.mode = 'flee'; c.t = 0; c.path = pathTo(n.x, n.z, K.bank[0] + (rnd() - 0.5) * 3, K.bank[1] + (rnd() - 0.5) * 3); c.pi = 0; c.re = 4; }
    } else if (c.mode === 'flee') {
      c.re -= dt; const pan = c.react === 'panic' && c.t < 1.0; setClip(c, c.spd > 3.3 ? 'N:kin_run' : 'N:sprint', 1, false);
      if (!c.path) { c.path = pathTo(n.x, n.z, K.bank[0], K.bank[1]); c.pi = 0; if (!c.path) c.path = [[K.bank[0], K.bank[1]]]; }
      let tx, tz; const w = c.path[Math.min(c.pi, c.path.length - 1)]; tx = w[0]; tz = w[1];
      if (pan) { tx = n.x + Math.sin(n.yaw + 1.2) * 6; tz = n.z + Math.cos(n.yaw + 1.2) * 6; }
      // step away from any Titan that is close
      let ax = 0, az = 0; for (const t of titans) { const dx = n.x - t.x, dz = n.z - t.z, d = Math.hypot(dx, dz); if (d < 0.9 * t.h && d > 0.01) { ax += dx / d * (1 - d / (0.9 * t.h)); az += dz / d * (1 - d / (0.9 * t.h)); } }
      let dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz) || 1; dx = dx / d + ax * 1.4; dz = dz / d + az * 1.4; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      turnTo(n, Math.atan2(dx, dz), 9, dt); const sp = c.spd * (pan ? 0.8 : 1), nx = n.x + Math.sin(n.yaw) * sp * dt, nz = n.z + Math.cos(n.yaw) * sp * dt;
      const N = Nav(); if (!N || N.free(nx, nz)) { n.x = nx; n.z = nz; } else { const s = N.slide ? N.slide(n.x, n.z, nx, nz) : null; if (s) { n.x = s[0] != null ? s[0] : s.x; n.z = s[1] != null ? s[1] : s.z; } }
      if (Math.hypot(tx - n.x, tz - n.z) < 1.4) { c.pi++; if (c.pi >= c.path.length) { c.mode = 'wait'; c.t = 0; } }
      if (c.re <= 0) { c.re = 3.5; c.path = pathTo(n.x, n.z, K.bank[0] + (rnd() - 0.5) * 3, K.bank[1] + (rnd() - 0.5) * 3); c.pi = 0; }
    } else if (c.mode === 'wait') { setClip(c, 'N:idle', 1, false); if (boat && boat.docked && c.fate === 'live') { c.mode = 'hop'; c.t = 0; c.h0 = [n.x, n.z]; c.seat = boat.seats++; } else if (c.t > 60) { c.t = 0; } turnTo(n, Math.atan2(boat ? boat.x - n.x : 0, boat ? boat.z - n.z : 1), 4, dt); }
    else if (c.mode === 'hop') {
      const u = clamp(c.t / 1.0, 0, 1), sp = boat.spots[c.seat % boat.spots.length], p = boat.place(sp.x, sp.y, sp.z); n.x = lerp(c.h0[0], p.x, u); n.z = lerp(c.h0[1], p.z, u); if (a) { a.gy = lerp(G().gh(c.h0[0], c.h0[1]), p.y, u) + Math.sin(u * Math.PI) * 0.9; a.carried = true; a.noCollide = true; }
      setClip(c, 'N:jog', 1, false); turnTo(n, Math.atan2(p.x - n.x, p.z - n.z), 8, dt); if (u >= 1) { c.mode = 'aboard'; c.aboard = true; boat.crowd++; setClip(c, c.seat % 3 === 0 ? 'N:sit' : (c.seat % 3 === 1 ? 'N:kin_idle' : 'N:relaxed'), 1, false); }
    } else if (c.mode === 'aboard') {
      const sp = boat.spots[c.seat % boat.spots.length], p = boat.place(sp.x, sp.y, sp.z); n.x = p.x; n.z = p.z; n.yaw = boat.yaw + sp.yaw; const act = n.actor; if (act) { act.gy = p.y; act.carried = true; act.noCollide = true; }
    } else if (c.mode === 'caught') { setClip(c, 'N:flinch', 1, true, c.t * 0.6); }
    else if (c.mode === 'eaten') { if (a) a.hidden = true; n.inside = true; }
    if (a && c.mode !== 'eaten') { a.x = n.x; a.z = n.z; a.yaw = n.yaw; }
    void me;
  }

  /* ======================================================== the boat ======================================================== */
  function boatSetup() {
    const E = root.__E, J = E.J, cp = J.canalPath, cum = cp.cum, L = cum[cum.length - 1];
    let bi = -1; for (let i = 0; i < J.boats.length; i++) { if (J.boats[i].g[0] !== 'boat_row') { bi = i; break; } } if (bi < 0) return null;
    const b = J.boats[bi]; b.lat = K.dockLat; b.speed = 1e-5 * K.dockDir; b.s0 = K.dockS - b.speed * E.time;
    const o = { b, bi, L, s: K.dockS, v: 0, docked: true, departed: false, x: 0, y: 0, z: 0, yaw: 0, seats: 0, crowd: 0, R: null,
      spots: [], place: null, xf: null };
    const zs = [-7.5, -5.4, -3.3, -1.2, 0.9, 3, 5.1, 7.2, 9.3, -8.5]; zs.forEach((z, i) => o.spots.push({ x: (i % 2 ? 1 : -1) * (1.0 + (i % 3) * 0.55), y: K.deck, z, yaw: (i % 2 ? -1 : 1) * 1.57 }));
    o.place = (lx, ly, lz) => { const xf = o.xf; if (!xf) return { x: o.x, y: o.y + ly, z: o.z }; const R = xf.R; return { x: xf.px + R[0][0] * lx + R[0][1] * ly + R[0][2] * lz, y: xf.py + R[1][0] * lx + R[1][1] * ly + R[1][2] * lz, z: xf.pz + R[2][0] * lx + R[2][1] * ly + R[2][2] * lz }; };
    return o;
  }
  function boatUpdate(dt) {
    if (!boat) return; const E = root.__E, xs = E.boatXf; const xq = xs && xs.find(q => q.big && q.i === boat.b.i); if (xq) { boat.xf = xq; boat.x = boat.xf.px; boat.y = boat.xf.py; boat.z = boat.xf.pz; boat.yaw = boat.xf.yaw; }
    if (boat.departed) { boat.v = Math.min(boat.vmax, boat.v + dt * 1.5); boat.s += boat.v * K.dockDir * dt; boat.b.s0 = boat.s - boat.b.speed * E.time; }
    else boat.b.s0 = boat.s - boat.b.speed * E.time;
  }

  /* ======================================================== the player on the boat ======================================================== */
  let ride = null;
  function rideStep() {
    if (!ride || !boat) return; const p = boat.place(ride.x, ride.y, ride.z); root.ODM.tst.setH([p.x, p.y + root.__actors.HH, p.z]);
  }

  /* ======================================================== per frame ======================================================== */
  function tick(dt) {
    for (const t of titans) tStep(t, dt);
    for (const c of civs) civStep(c, dt);
    boatUpdate(dt); rideStep();
    if (ph >= 4 && (T - hookT) > 0.25) { hookT = T; objectives(); }
    // the fire and smoke of a district under attack
    if (ph >= 3 && fxL && fxL.puffs.ps.length < 260 && rnd() < dt * 5) { const x = (rnd() - 0.5) * 80, z = -10 - rnd() * 60; smoke([x, 6 + rnd() * 10, z], 1, { speed: 1.5, up: 4, r: 4, gr: 3, l: 7, a: 0.38, spread: [20, 2, 20] }); }
    if (ph >= 3 && hole > 0.5 && rnd() < dt * 6) { fire([(rnd() - 0.5) * 11, 0.7, -3 + rnd() * 6], 1, { speed: 0.6, up: 2.6, r: 1.6, gr: 1.4, l: 2.4, a: 0.55, spread: [6, 0.5, 3] }); if (rnd() < 0.4) embers([(rnd() - 0.5) * 11, 1, rnd() * 6], 1, { speed: 2, up: 6, r: 0.25, gr: 0, l: 3, a: 0.9, spread: [4, 1, 3] }); }
  }
  /* ---- the mission (the normal quest UI) ---- */
  function objectives() {
    if (!quest) return; const Q = S.quests, me = G().pos();
    if (ph >= 4 && ph < 7 && Q.status('breach_escape') === 'active') {
      if (Math.hypot(me.x - K.bank[0], me.z - K.bank[1]) < 14) Q.objDone('breach_escape', 'quay');
    }
  }

  /* ======================================================== the sequence ======================================================== */
  async function prepare(o) {
    const me0 = G().pos(); host.setHourForBreach && host.setHourForBreach();
    const keys = ['colossal2'].concat(TKEYS); await host.ensureModels(keys);
    if (S.crowd && !S.crowd.on) { try { await S.crowd.start(); } catch (e) { } }
    if (o.dev || o.place) { player(K.plaza[0], K.plaza[1], 0); await sleep(300); }
    S.state.day = 3; try { S.state.clock.hour = Math.max(S.state.clock.hour || 0, 17.3); root.ODM.hour = S.state.clock.hour; } catch (e) { }
    // the squad of civilians in the square: wait a moment for the crowd to draw them
    for (let i = 0; i < 12; i++) { await sleep(250); }
    adopt(); void me0;
    try { S.quests.start('breach_escape'); S.state.trackId = 'breach_escape'; } catch (e) { }
    quest = true; boat = boatSetup();
  }
  async function phase1() {                                              // the strike, the burst: the player keeps control
    ph = 1; grade.dark = 0; au('rumble', 1); au('wind', 0.2); say('The sky is wrong…', 2600); const me = G().pos();
    for (let i = 0; i < 20; i++) { grade.dark = i / 20; await sleep(60); }
    au('thunder', 0.7); bolt(-16, 16, 30, 2); await sleep(1100); au('lightning'); bolt(18, 20, 40, 3); fxL.flashes.add({ peak: 0.5, dur: 0.5 }); ui('shake', 600);
    for (const c of civs) c.alarm = T + 99; await sleep(1200);
    // the transformation: three strikes at one point, light, and the shock
    au('plasmaCharge', 1); au('riser', 1); fxL.rays.set([K.gateX, 30, 22], T, 2.2, 1.4); await sleep(900);
    for (let i = 0; i < 3; i++) { bolt(K.gateX + (rnd() - 0.5) * 8, 24 + rnd() * 6, 22, 4.5); flash(0.55 + i * 0.2, 0.45); au('lightning'); await sleep(260); }
    flash(1, 1.4); au('boom', 1.5); au('thunder', 1); ui('shake', 1600); ui('flash', 900);
    fxL.shocks.add({ c: [K.gateX, 2, 24], v: 150, life: 2.2 }); fxL.shocks.add({ c: [K.gateX, 2, 24], v: 90, life: 2.8 });
    fire([K.gateX, 50, 26], 14, { speed: 18, up: 16, r: 7, gr: 6, l: 3, a: 0.75, spread: [30, 14, 8] }); steam([K.gateX, 52, 26], 14, { speed: 16, up: 10, r: 9, gr: 6, l: 6, a: 0.45, spread: [44, 10, 8] });
    smoke([K.gateX, 50, 24], 10, { speed: 8, up: 10, r: 9, gr: 5, l: 12, a: 0.4, spread: [50, 8, 10] }); embers([K.gateX, 40, 25], 30, { speed: 30, up: 36, r: 0.5, gr: 0, l: 5, a: 1, spread: [10, 20, 10] });
    grade.heat = 1; const alarmAt = T; for (const c of civs) { const d = Math.hypot(c.n.x - K.gateX, c.n.z - 10); c.alarm = alarmAt + clamp(d / 90, 0, 1.1) * 1.4 + rnd() * 0.6; }
    try { S.crowd.alert(me.x, me.z, 'alarm', 900); } catch (e) { }
    au('crowd', 5); await sleep(2200);
  }
  async function phase2() {                                              // the slow-motion reveal
    ph = 2; fsm('cutscene'); lockOn(true); await spawnColossal(); const t0 = T;
    cam([-14, 3.2, -44], [0, 55, 22], 1.12); fxL.rays.set([K.gateX, 50, 24], T, 4, 1.0);
    // the rise (C2:in), at about a quarter of speed
    const dur = 6.4; while (T - t0 < dur) { const u = (T - t0) / dur; col.vg = G().gh(K.gateX, K.colZ) - 50 * Math.pow(1 - clamp(u * 1.08, 0, 1), 2.2); colClip('idle', 0.4 + u * 0.5); cam([lerp(-14, -7, u), lerp(3.2, 5, u), lerp(-44, -40, u)], [0, lerp(55, 57, u), 22], lerp(1.12, 1.0, u)); if (rnd() < 0.1) steam([K.gateX + (rnd() > 0.5 ? 1 : -1) * (24 + rnd() * 14), 48 + rnd() * 10, 24], 1, { speed: 3, up: 4, r: 7, gr: 4, l: 5, a: 0.35, spread: [6, 4, 4] }); grade.heat = 0.85; await sleep(16); }
    au('titanRoar', 1); ui('shake', 2400); const t1 = T, rd = 4.4; while (T - t1 < rd) { const u = (T - t1) / rd; colClip('jt_roar', u * 86 / 30); cam([-7 + u * 2, 5.2, -40], [0, 57 + u * 1.5, 22], 1.0 - u * 0.06); if (rnd() < 0.25) fire([K.gateX + (rnd() > 0.5 ? 1 : -1) * (20 + rnd() * 12), 48 + rnd() * 12, 24], 1, { speed: 6, up: 8, r: 7, gr: 5, l: 2.4, a: 0.5, spread: [14, 8, 8] }); await sleep(16); }
    camOff(); lockOn(false); fsm('play'); say('RUN. The Colossal Titan is at the gate.', 3500);
  }
  async function phase3() {                                              // the kick
    ph = 3; await sleep(2600); fsm('cutscene'); lockOn(true); const t0 = T;
    cam([-30, 7, -24], [0, 9, 6], 1.1); const dur = 3.6, hit = 0.52; let hitDone = false, started = false;
    while (T - t0 < dur) {
      const u = (T - t0) / dur; colClip('atk02', u * 30 / 30); cam([lerp(-30, -22, u), lerp(7, 4, u), lerp(-24, -18, u)], [0, lerp(9, 8, u), 6], lerp(1.1, 0.95, u));
      if (!started && u > hit - 0.2) { started = true; au('rumble', 1.5); ui('shake', 700); }
      if (!hitDone && u >= hit) { hitDone = true; au('boom', 2); au('stoneCrack', 2); ui('shake', 1700); flash(0.5, 0.35, [255, 220, 180]); fxL.shocks.add({ c: [K.gateX, 1, 4], v: 70, life: 1.3 }); breakGate(1); dust([K.gateX, 6, 2], 12, { speed: 16, up: 6, r: 5, gr: 5, l: 5, a: 0.5, spread: [14, 10, 8], fz: 1.8 }); }
      await sleep(16);
    }
    await sleep(500); const t2 = T; col.vg = col._gy; while (T - t2 < 2.6) { colClip('idle', 0.9 + ((T - t2) % 2.6) * 0.2); await sleep(30); }
    // the Colossal evaporates in a wall of steam (canon), and is gone
    steam([K.gateX, 40, 26], 20, { speed: 22, up: 18, r: 12, gr: 8, l: 8, a: 0.55, spread: [40, 40, 16] }); au('steam', 1); au('gust', 1); await sleep(900); if (col) col.hidden = true; killColossal();
    cam([-26, 7, -22], [0, 8, 8], 1.0); await sleep(1500); camOff(); lockOn(false); fsm('play');
  }
  async function phase4() {                                              // the Titans pour in: two abreast, pair after pair, then they scatter
    ph = 4; const n = CAST.length; say('Titans are in the district!', 3200);
    try { S.quests.objDone('breach_escape', 'flee'); } catch (e) { }
    for (let i = 0; i < n && !ending; i++) {
      const side = i % 2 ? 1 : -1, pr = i >> 1, lane = side * (2.4 + rnd() * 1.6), z0 = 36 + rnd() * 3 + (i % 2) * 1.5;
      const t = mkTitan(i, lane + (rnd() - 0.5) * 1.2, z0, { gate: lane }); if (t) { t.gx = lane; tClip(t, 'Running', runRate(t, t.v)); au('titanRoar', 0.5 + rnd() * 0.4); }
      if (i % 2) { if (pr === 0) ui('shake', 600); await sleep(2300 + rnd() * 1200); } else await sleep(250 + rnd() * 350);
    }
  }
  async function phase5() { }                                           // (the civilians' flight is running since phase 1: nothing more to start)
  async function phase6() {
    ph = 6; boat.docked = true; say('Get to the canal. The last boat is waiting at the quay.', 4200);
    for (let i = 0; i < 400 && !ending; i++) {
      await sleep(250); const me = G().pos(), d = Math.hypot(me.x - K.bank[0], me.z - K.bank[1]);
      if (d < 7) break;
    }
  }
  async function phase7() {
    ph = 7; const me0 = G().pos(), lx = boat.spots[0]; void lx;
    // a Titan has seen the boat
    const big = mkTitan(0, K.bank[0] - 90, K.bank[1] + 30, { h: 10.4, boss: true }); if (big) { big.mode = 'boat'; big.gx = K.bank[0] - 22; big.gz = K.bank[1] + 4; big.v = 5.6; big.hold = false; au('titanRoar', 1); say('A Titan has seen the boat!', 3000); }
    // the player steps aboard
    fsm('cutscene'); const from = G().pos(), sideSign = 1, sp = { x: 0.0, y: K.deck, z: -1.0 }; void sideSign; const t0 = T;
    const target = () => boat.place(sp.x, sp.y, sp.z); for (; ;) { const u = clamp((T - t0) / 1.2, 0, 1), p = target(); root.ODM.tst.setH([lerp(from.x, p.x, u), lerp(from.y, p.y + root.__actors.HH, u) + Math.sin(u * Math.PI) * 0.9, lerp(from.z, p.z, u)]); if (u >= 1) break; await sleep(16); }
    ride = { x: sp.x, y: sp.y, z: sp.z }; fsm('play'); try { S.quests.objDone('breach_escape', 'board'); } catch (e) { }
    say('Hold on. The captain is waiting for the others.', 3000);
    const w0 = T; while (T - w0 < 22 && civs.filter(c => c.fate === 'live' && c.mode !== 'aboard' && c.mode !== 'eaten').length > 0 && boat.crowd < 6) await sleep(250);
    // the Titan gets close; the captain casts off
    if (big) { big.gx = K.bank[0] - 12; big.gz = K.bank[1] + 2; } await sleep(1200);
    fsm('cutscene'); lockOn(true); boat.docked = false; boat.departed = true; boat.vmax = 6.2; au('bell', 1); au('splash', 1); say('Cast off!', 2000);
    const t1 = T; let ended = false;
    while (!ended) {
      const u = T - t1; if (big) { big.hold = false; big.gx = lerp(K.bank[0], boat.x, 0.9) + 9; big.gz = K.bank[1] + 6 + Math.sin(T * 0.6) * 3; big.v = 5.2; big.mode = 'boat'; }
      const p = boat.place(0, 8, -22), tgt = big ? [big.x, big.h * 0.65, big.z] : boat.place(0, 3, -60);
      cam([p.x, p.y, p.z], Array.isArray(tgt) ? tgt : [tgt.x, tgt.y, tgt.z], 0.95); if (u > 26 || boat.s < 200) ended = true; await sleep(16);
    }
  }
  async function phase8() {
    ph = 8; try { S.quests.objDone('breach_escape', 'escape'); } catch (e) { } ui('fadeTo', 1, 1400); await sleep(1500); camOff(); lockOn(false); ride = null;
    ui('endCard', { title: 'Mission complete', lines: ['You made it onto the last boat.', 'Behind you, Shiganshina burns.', B.dev ? '(Developer jump: your campaign and saves were not touched.)' : 'Your journey continues.'] },
      B.dev ? [{ text: 'Replay the break-in', run: async () => { await B.abort(true); ui('hideAll'); B.devSkip(); } }, { text: 'Return to title', run: async () => { await B.abort(true); host.showTitle(); } }]
        : [{ text: 'Continue', run: async () => { await B.abort(false); ui('hideAll'); fsm('play'); } }, { text: 'Return to title', run: async () => { await B.abort(false); host.showTitle(); } }]);
    ui('fadeTo', 0, 600);
  }

  /* ======================================================== entry points ======================================================== */
  B.start = async function (o) {
    o = o || {}; if (B.running) return; host = S.breachHost; if (!host) return; B.running = true; ending = false; B._err = 0;
    try { ovOpen(); await prepare(o); await phase1(); await phase2(); await phase3(); await phase4(); await phase5(); await phase6(); await phase7(); await phase8(); }
    catch (e) { console.error('[breach]', e); await B.abort(B.dev); fsm('play'); }
  };
  B.abort = async function (restore) {
    ending = true; try { camOff(); lockOn(false); } catch (e) { }
    for (const t of titans) { try { root.__actors.remove(t.a.id); } catch (e) { } } titans.length = 0; killColossal(); release(); try { setHole(0); } catch (e) { }
    if (boat) { boat.b.lat = 0; boat.b.speed = 1.3; boat = null; } ride = null; grade.dark = grade.heat = 0; ovClose(); B.running = false; ph = 0;
    if (restore && snap) {
      for (const k of Object.keys(S.state)) delete S.state[k]; Object.assign(S.state, JSON.parse(JSON.stringify(snap.state))); try { G().teleport(snap.pos.x, snap.pos.z, snap.yaw, 0.1); } catch (e) { }
      try { S.emit('clock', S.state.clock.hour); } catch (e) { } snap = null;
    }
    B.dev = false;
  };
  B.devSkip = async function () {                                        // TEMPORARY: Game Settings > Development. Jumps Day 1-3 to the break-in; the campaign and every save stay untouched.
    host = S.breachHost; if (B.running || !host) return; if (host.mode() !== 'story') { say('Start or continue a game first.', 2600); return; }
    B.dev = true; snap = { state: JSON.parse(JSON.stringify(S.state)), pos: G().pos(), yaw: root.__st ? root.__st.wyaw : 0 };
    try { for (const id of Object.keys(S.state.quests || {})) { if (id === 'breach_escape') delete S.state.quests[id]; } } catch (e) { }
    await B.start({ dev: true });
  };
  B._dbg = () => ({ titans, civs, boat, ph, chunks, K, col, get hole() { return hole; }, T });
  S.ready && S.ready('breach');
})(typeof window !== 'undefined' ? window : globalThis);
