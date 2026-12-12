/* Ashes of the Walls — animals.
   Chickens and rats on the farm, a guard dog at its gate, pigeons in the squares that scatter when you come near, an eagle and a flock of birds circling high over the town.
   Models: assets/animals/ (skinned Sketchfab models with their own animation, see data/story/credits.json — most are CC-BY-NC).
   The engine draws people from its own humanoid rig, so animals are posed here: each frame the clip's joint rotations are blended and turned into skinning matrices (a.skinS), which the actor draw in game.js hands to the shader.
   The move/behaviour maths is plain and exported on S.animals for the tests. */
(function (root) {
  'use strict';
  const S = root.STORY, AN = S.animals = {};
  const WS = .4333;
  /* species: scale = real body length (m) / the clip's measured length (rest-pose units) · WS; yaw0 turns the model's own front onto +z (chicken, dog and eagle face +x in their files, pigeon, rat and flock face +z); walk speed in m/s */
  const SP = {
    chicken: { ox: -0.112, oz: 0.013, len: .42, ref: .24, yaw0: -Math.PI / 2, speed: .55, walk: 'Walk', idle: ['IdlePecking'] },
    pigeon: { ox: 0.064, oz: -0.57, len: .34, ref: 1.0, yaw0: 0, speed: .45, walk: 'Walk', idle: ['Peck', 'IdleLoop', 'Cooing'], fly: 'FlyLoop', up: 'TakeOff', down: 'Land' },
    rat: { ox: -0.088, oz: 0.195, len: .24, ref: 1.15, yaw0: 0, speed: .7, walk: 'Trottle', run: 'Scamper', idle: ['Eat', 'Clean', 'Itch'] },
    doberman: { ox: -0.691, oz: -0.028, len: 1.05, ref: .87, yaw0: -Math.PI / 2, speed: 1.1, walk: 'WalkLoop', run: 'RunLoop', idle: ['Idle', 'Sniff', 'Restless'], bark: 'Barking' },
    eagle: { ox: -0.042, oz: -0.018, len: 1.9, ref: .59, yaw0: -Math.PI / 2, speed: 9, fly: 'GlideLoop', alt: ['FlyLoop', 'RideWind'] },
    birds: { ox: 0, oz: -0.177, len: 7, ref: 2.4, yaw0: 0, speed: 6, fly: 'Scene' },
    /* water life: they follow the canal (canalPath of the district) */
    koi: { len: .8, ref: 6.39, yaw0: Math.PI / 2, speed: .45, still: true, sink: .35, h: 2.9 },
    shark: { ox: 0.08, oz: 0.087, len: 2.4, ref: 2.7, yaw0: -Math.PI / 2, speed: 1.5, swim: 'Swim', sink: .45, h: 1.7 },
    crocodile: { ox: 0.107, oz: 0, len: 2.6, ref: .69, yaw0: -Math.PI / 2, speed: .45, swim: 'Running', rest: 'NormalBreath', sink: .62, h: .5 },
    anaconda: { ox: 0.27, oz: 0, len: 1.3, ref: .41, yaw0: -Math.PI / 2, speed: .5, swim: 'Sneaky', rest: 'Idle', sink: .5, h: .15 }
  };
  const WY = -3.5;                                                         // the canal's water surface (game.js WY)
  AN.SP = SP;
  /* where they live (world metres from a centre, kept to a small free rectangle; the ray cast in step() keeps them off walls) */
  AN.groups = function (w) {
    const F = (S.farm && S.farm.C) || { x: -97, z: -255.5 }, G = [];
    G.push({ id: 'farm_hens', sp: 'chicken', n: 4, cx: F.x - 10, cz: F.z - .8, rx: 6.5, rz: 2.6 });
    G.push({ id: 'farm_rats', sp: 'rat', n: 2, cx: F.x - 11, cz: F.z - 3.6, rx: 4.5, rz: .8, flee: 2.6 });
    G.push({ id: 'farm_dog', sp: 'doberman', n: 1, cx: F.x - 23.5, cz: F.z + 5, rx: 2.5, rz: 3, bark: 7 });
    G.push({ id: 'gate_doves', sp: 'pigeon', n: 4, cx: 0, cz: -38, rx: 4.5, rz: 4.5, flee: 4.5 });
    G.push({ id: 'old_doves', sp: 'pigeon', n: 4, cx: -72, cz: -86, rx: 4.5, rz: 4.5, flee: 4.5 });
    G.push({ id: 'sky_eagle', sp: 'eagle', n: 1, sky: { cx: -60, cz: -170, r: 85, y: 26, dir: 1 } });
    G.push({ id: 'sky_flock', sp: 'birds', n: 1, sky: { cx: 30, cz: -110, r: 60, y: 20, dir: -1 } });
    G.push({ id: 'canal_koi', sp: 'koi', n: 7, water: { x: 150, z: -77, range: 40, lat: 4.2, spd: 1 } });
    G.push({ id: 'canal_koi2', sp: 'koi', n: 5, water: { x: 40, z: -60, range: 30, lat: 4.2, spd: 1 } });
    G.push({ id: 'canal_croc', sp: 'crocodile', n: 1, water: { x: 175, z: -82, range: 22, lat: 3.2 } });
    G.push({ id: 'canal_snake', sp: 'anaconda', n: 1, water: { x: 118, z: -72, range: 25, lat: 3.2 } });
    G.push({ id: 'canal_shark', sp: 'shark', n: 1, water: { x: 150, z: -77, range: 70, lat: 3 } });
    return G;
  };
  /* ---- the canal as a line ---- */
  const CP = () => { const c = root.__E && root.__E.J && root.__E.J.canalPath; return c && c.pts && c.cum ? c : null; };
  AN.canalS = function (x, z) {                                            // arc length of the canal point nearest to (x,z)
    const c = CP(); if (!c) return 0; let best = 1e9, bs = 0;
    for (let i = 0; i < c.pts.length - 1; i++) { const a = c.pts[i], b = c.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; bs = c.cum[i] + (c.cum[i + 1] - c.cum[i]) * t; } }
    return bs;
  };
  AN.canalAt = function (s, lat) {                                         // position and unit tangent at arc length s, lat metres to the left
    const c = CP(), pts = c.pts, cum = c.cum; s = Math.max(0, Math.min(cum[cum.length - 1] - .01, s)); let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const a = pts[lo], b = pts[lo + 1], t = (s - cum[lo]) / ((cum[lo + 1] - cum[lo]) || 1), dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1, tx = dx / d, tz = dz / d;
    return { x: a[0] + dx * t - tz * (lat || 0), z: a[1] + dz * t + tx * (lat || 0), tx, tz };
  };
  /* ---- clip maths (pure) ---- */
  const lerp = (a, b, t) => a + (b - a) * t;
  AN.frame = function (D, clip, t, outR, outT) {                           // local rotations/translations of every joint at time t (looped), into outR (J*4) and outT (J*3)
    const c = D.meta.clips[clip], J = D.meta.J, sT = D.meta.ts / 32767, st = J * 7, n = c.n, base = c.o / 2;
    let p = ((t / c.dur) % 1 + 1) % 1 * (n - 1), i = Math.floor(p), f = p - i, j = Math.min(n - 1, i + 1), A = base + i * st, B = base + j * st, d = D.arr;
    for (let g = 0; g < J; g++) {
      const q = g * 4; let x0 = d[A + q], y0 = d[A + q + 1], z0 = d[A + q + 2], w0 = d[A + q + 3], x1 = d[B + q], y1 = d[B + q + 1], z1 = d[B + q + 2], w1 = d[B + q + 3];
      if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
      const x = lerp(x0, x1, f), y = lerp(y0, y1, f), z = lerp(z0, z1, f), w = lerp(w0, w1, f), l = 1 / (Math.hypot(x, y, z, w) || 1);
      outR[q] = x * l; outR[q + 1] = y * l; outR[q + 2] = z * l; outR[q + 3] = w * l;
      const o = g * 3, tb = J * 4; outT[o] = lerp(d[A + tb + o], d[B + tb + o], f) * sT; outT[o + 1] = lerp(d[A + tb + o + 1], d[B + tb + o + 1], f) * sT; outT[o + 2] = lerp(d[A + tb + o + 2], d[B + tb + o + 2], f) * sT;
    }
  };
  AN.skin = function (D, R, T, S) {                                        // joint rotations/translations -> skinning matrices S (J*16, column-major), W = parentW·local, S = W·IBM
    const J = D.meta.J, P = D.meta.parents, top = D.meta.top, W = D.W || (D.W = new Float32Array(J * 16)), I = D.ibm;
    for (let g = 0; g < J; g++) {
      const q = g * 4, x = R[q], y = R[q + 1], z = R[q + 2], w = R[q + 3], o = g * 3;
      const L = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, T[o], T[o + 1], T[o + 2], 1];
      const A = P[g] >= 0 ? W.subarray(P[g] * 16, P[g] * 16 + 16) : top, Wg = W.subarray(g * 16, g * 16 + 16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) Wg[c * 4 + r] = A[r] * L[c * 4] + A[4 + r] * L[c * 4 + 1] + A[8 + r] * L[c * 4 + 2] + A[12 + r] * L[c * 4 + 3];
      const Sg = S.subarray(g * 16, g * 16 + 16), B = I.subarray(g * 16, g * 16 + 16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) Sg[c * 4 + r] = Wg[r] * B[c * 4] + Wg[4 + r] * B[c * 4 + 1] + Wg[8 + r] * B[c * 4 + 2] + Wg[12 + r] * B[c * 4 + 3];
    }
  };
  /* ---- loading ---- */
  const grab = async (u, json) => { const r = await fetch(u + '?v=' + (root.__APP_VERSION || '')); if (!r.ok) throw new Error(u + ' ' + r.status); return json ? r.json() : r.arrayBuffer(); };
  const DATA = {}; let loading = null, ready = false, rng = Math.random;
  AN.data = DATA;
  async function inflate(buf) {                                            // zlib -> Uint8Array (DecompressionStream, the engine's own loader uses the same)
    const ds = new DecompressionStream('deflate'), w = ds.writable.getWriter(); w.write(buf); w.close();
    return new Uint8Array(await new Response(ds.readable).arrayBuffer());
  }
  AN.load = function (keys) {
    if (loading) return loading;
    return loading = (async () => {
      const P = 'assets/animals/'; root.__MODELS = root.__MODELS || {};
      for (const key of keys || Object.keys(SP)) {
        try {
          const still = !!SP[key].still;
          const [meta, inf, bin, am, ab] = await Promise.all([grab(P + key + '.meta.json', true), grab(P + key + '.info.json', true), grab(P + key + '.bin', false), still ? null : grab(P + key + '.anim.json', true), still ? null : grab(P + key + '.anim.bin', false)]);
          const tex = await Promise.all(Array.from({ length: inf.tex }, (_, i) => grab(P + key + '.t' + i + '.webp', false)));
          root.__MODELS[key] = { meta, bin: new Uint8Array(bin), tex: tex.map(t => new Uint8Array(t)) };
          await root.__actors.loadModel(key); if (!root.__actors.has(key)) throw new Error('not built');
          if (still) { DATA[key] = { static: true, meta: { J: 1, clips: {} } }; continue; }
          const raw = await inflate(ab), J = am.J, mb = new Uint8Array(await inflateModelBin(bin));
          DATA[key] = { meta: am, arr: new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength >> 1), ibm: new Float32Array(mb.buffer, mb.byteOffset + J * 64, J * 16) };
        } catch (e) { console.warn('[animals] ' + key, e); }
      }
      ready = true; return true;
    })().catch(e => { loading = null; throw e; });
  };
  async function inflateModelBin(buf) { try { return await inflate(buf); } catch (e) { return buf; } }
  /* ---- the animals ---- */
  const live = {}; let last = 0;
  const R2 = (a, b) => a + rng() * (b - a);
  function ground(x, z, y0) {
    const W = root.__world; if (!W) return y0 || 0;
    const h = W.cast([x, (y0 == null ? W.gh(x, z) : y0) + 2.5, z], [0, -1, 0], 6);
    return h && h.p ? h.p[1] : (y0 == null ? W.gh(x, z) : y0);
  }
  function blocked(x, y, z, tx, tz) {                                      // a horizontal ray at body height: a wall or fence in the way
    const W = root.__world; if (!W) return false; const dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz) || 1;
    const h = W.cast([x, y + .25, z], [dx / d, 0, dz / d], d + .35); return !!(h && h.p);
  }
  AN.blocked = blocked;
  function place(an) {
    const a = an.a, sp = an.sp, k = (sp.len / sp.ref) * WS, yw = an.yaw + (an.sway || 0), c = Math.cos(yw + sp.yaw0), s = Math.sin(yw + sp.yaw0), m = a.mat || (a.mat = new Float32Array(16));
    m.fill(0); m[0] = c * k; m[2] = -s * k; m[5] = k; m[8] = s * k; m[10] = c * k; m[15] = 1; m[12] = an.x - (m[0] * (sp.ox || 0) + m[8] * (sp.oz || 0)); m[13] = an.y - (an.foot || 0) * k + (an.air || 0); m[14] = an.z - (m[2] * (sp.ox || 0) + m[10] * (sp.oz || 0)); a.x = an.x; a.z = an.z; a.y = an.y;
  }
  function setClip(an, name, rate) {
    if (an.clip === name) { an.rate = rate || 1; return; }
    if (an.clip) { an.prev = an.clip; an.pt = an.t; an.fade = 0; }
    an.clip = name; an.t = 0; an.rate = rate || 1; const c = an.D.meta.clips[name]; if (c) an.foot = c.foot;
  }
  function animate(an, dt) {
    const D = an.D, J = D.meta.J; if (!an.R) { an.R = new Float32Array(J * 4); an.T = new Float32Array(J * 3); an.R2 = new Float32Array(J * 4); an.T2 = new Float32Array(J * 3); an.S = new Float32Array(J * 16); }
    an.t += dt * an.rate; AN.frame(D, an.clip, an.t, an.R, an.T);
    if (an.prev && an.fade < 1 && D.meta.clips[an.prev]) {
      an.fade = Math.min(1, an.fade + dt / .25); an.pt += dt; AN.frame(D, an.prev, an.pt, an.R2, an.T2); const f = an.fade;
      for (let i = 0; i < J * 4; i += 4) { let d = an.R[i] * an.R2[i] + an.R[i + 1] * an.R2[i + 1] + an.R[i + 2] * an.R2[i + 2] + an.R[i + 3] * an.R2[i + 3], sg = d < 0 ? -1 : 1, x = lerp(an.R2[i] * sg, an.R[i], f), y = lerp(an.R2[i + 1] * sg, an.R[i + 1], f), z = lerp(an.R2[i + 2] * sg, an.R[i + 2], f), w = lerp(an.R2[i + 3] * sg, an.R[i + 3], f), l = 1 / (Math.hypot(x, y, z, w) || 1); an.R[i] = x * l; an.R[i + 1] = y * l; an.R[i + 2] = z * l; an.R[i + 3] = w * l; }
      for (let i = 0; i < J * 3; i++) an.T[i] = lerp(an.T2[i], an.T[i], f);
      if (f >= 1) an.prev = null;
    }
    AN.skin(D, an.R, an.T, an.S); an.a.skinS = an.S;
  }
  const pick = arr => arr[Math.floor(rng() * arr.length)];
  function target(an, g) { an.tx = g.cx + R2(-g.rx, g.rx); an.tz = g.cz + R2(-g.rz, g.rz); }
  function turn(an, ty, dt, rate) { let d = ty - an.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); an.yaw += Math.max(-rate * dt, Math.min(rate * dt, d)); }
  function walkTo(an, dt, spd) {
    const dx = an.tx - an.x, dz = an.tz - an.z, d = Math.hypot(dx, dz); if (d < .25) return true;
    turn(an, Math.atan2(dx, dz), dt, 5); const st = Math.min(d, spd * WS * dt), nx = an.x + Math.sin(an.yaw) * st, nz = an.z + Math.cos(an.yaw) * st;
    if (blocked(an.x, an.y, an.z, nx, nz)) return true;
    an.x = nx; an.z = nz; an.y = ground(nx, nz, an.y); return false;
  }
  function think(an, g, dt, me) {                                          // ground animals
    const sp = an.sp, pd = me ? Math.hypot(me.x - an.x, me.z - an.z) : 1e9;
    if (an.mode === 'fly') {                                               // pigeons that were startled: up, away, round, down
      an.mt += dt; an.air = Math.min(an.air + dt * 3.2, 4.2) * (an.mt > 3.5 ? Math.max(0, 1 - (an.mt - 3.5) / 1.8) : 1); an.x += an.vx * dt; an.z += an.vz * dt; an.yaw = Math.atan2(an.vx, an.vz);
      if (an.mt > 5.2) { an.mode = 'idle'; an.air = 0; an.x = g.cx + R2(-g.rx, g.rx); an.z = g.cz + R2(-g.rz, g.rz); an.y = ground(an.x, an.z, an.y); setClip(an, sp.down, 1); an.until = 2.1; }
      else setClip(an, sp.fly, 1.4); return;
    }
    if (g.flee && pd < g.flee && an.mode !== 'run') {
      if (sp.fly) { an.mode = 'fly'; an.mt = 0; an.air = 0; const a0 = Math.atan2(an.x - me.x, an.z - me.z) + R2(-.6, .6); an.vx = Math.sin(a0) * 4.5; an.vz = Math.cos(a0) * 4.5; setClip(an, sp.up, 1.4); return; }
      an.mode = 'run'; an.runT = 1.6; const a0 = Math.atan2(an.x - me.x, an.z - me.z); an.tx = Math.max(g.cx - g.rx, Math.min(g.cx + g.rx, an.x + Math.sin(a0) * 3)); an.tz = Math.max(g.cz - g.rz, Math.min(g.cz + g.rz, an.z + Math.cos(a0) * 3));
    }
    if (an.mode === 'run') { an.runT -= dt; setClip(an, sp.run, 1.2); walkTo(an, dt, sp.speed * 3); if (an.runT <= 0) { an.mode = 'idle'; an.until = R2(1, 3); } return; }
    if (g.bark && pd < g.bark) {                                           // the dog faces you and barks
      turn(an, Math.atan2(me.x - an.x, me.z - an.z), dt, 3); setClip(an, sp.bark, 1); an.mode = 'bark'; return;
    }
    if (an.mode === 'bark') { an.mode = 'idle'; an.until = 0; }
    if (an.mode === 'walk') { setClip(an, sp.walk, 1); if (walkTo(an, dt, sp.speed)) { an.mode = 'idle'; an.until = R2(2, 6); setClip(an, pick(sp.idle), 1); } return; }
    an.until -= dt; if (an.until > 0) return;
    if (rng() < .55) { an.mode = 'walk'; target(an, g); setClip(an, sp.walk, 1); } else { an.until = R2(2.5, 6); setClip(an, pick(sp.idle), 1); }
  }
  function sky(an, g, dt) {                                                // circling high above the town
    const k = g.sky; an.ang = (an.ang || 0) + k.dir * (sp_speed(an) / k.r) * dt; const x = k.cx + Math.cos(an.ang) * k.r, z = k.cz + Math.sin(an.ang) * k.r;
    an.x = x; an.z = z; an.y = k.y + Math.sin(an.ang * 2.3) * 3; an.yaw = Math.atan2(-Math.sin(an.ang) * k.dir, Math.cos(an.ang) * k.dir); an.foot = 0;
    if (an.sp.alt && (an.sw = (an.sw || 0) + dt) > 14) { an.sw = 0; setClip(an, rng() < .6 ? an.sp.fly : pick(an.sp.alt), 1); }
  }
  const sp_speed = an => an.sp.speed;
  function swimThink(an, g, dt) {                                          // along the canal, back and forth over a stretch, drifting across it
    const sp = an.sp, w = g.water; if (an.pin) { place(an); return; } an.ph += dt; an.hold = (an.hold || 0) - dt;
    if (sp.rest && an.hold > 0) { setClip(an, sp.rest, 1); } else {
      if (sp.rest && rng() < dt * .06) { an.hold = R2(3, 8); }
      if (sp.swim) setClip(an, sp.swim, sp.swim === 'Running' ? .55 : 1);
      an.s += an.dir * sp.speed * WS * dt * (w.spd || 1); if (an.s > an.s0 + w.range) an.dir = -1; else if (an.s < an.s0 - w.range) an.dir = 1;
      an.lv += (R2(-1, 1) * .6 - an.lv * .5) * dt; an.lat += an.lv * dt * WS * 4; if (an.lat > w.lat) { an.lat = w.lat; an.lv = -Math.abs(an.lv); } else if (an.lat < -w.lat) { an.lat = -w.lat; an.lv = Math.abs(an.lv); }
    }
    const P = AN.canalAt(an.s, an.lat); an.x = P.x; an.z = P.z; an.yaw = Math.atan2(P.tx * an.dir + (-P.tz) * an.lv * .25, P.tz * an.dir + P.tx * an.lv * .25);
    const k = (sp.len / sp.ref) * WS; an.y = WY - sp.sink * sp.h * k + (sp.still ? Math.sin(an.ph * 1.3) * .015 : 0); if (sp.still) an.sway = Math.sin(an.ph * 5.5) * .22;
  }
  function spawn(g, i) {
    const D = DATA[g.sp]; if (!D) return null; const sp = SP[g.sp];
    const a = root.__actors.add({ key: g.sp, static: true, kind: 'prop', x: 0, z: 0, yaw: 0, scale: 1 }); a.late = true; a.mat = new Float32Array(16); a.noCollide = true;
    const an = { g, sp, a, D, x: 0, z: 0, y: 0, yaw: R2(0, 6.28), mode: 'idle', until: R2(0, 3), t: R2(0, 3), rate: 1, air: 0, foot: 0 };
    if (g.water) { if (!CP()) { root.__actors.remove(a.id); return null; } const w = g.water; an.s0 = AN.canalS(w.x, w.z); an.s = an.s0 + R2(-w.range, w.range); an.dir = rng() < .5 ? -1 : 1; an.lat = R2(-w.lat, w.lat); an.lv = 0; an.ph = R2(0, 6.28); an.mode = 'swim'; if (sp.swim) setClip(an, sp.swim, 1); }
    else if (g.sky) { an.ang = R2(0, 6.28); setClip(an, sp.fly, 1); }
    else { an.x = g.cx + R2(-g.rx, g.rx); an.z = g.cz + R2(-g.rz, g.rz); an.y = ground(an.x, an.z, g.gy); setClip(an, pick(sp.idle || [sp.walk]), 1); }
    place(an); return an;
  }
  AN.tick = function (me, dt) {
    if (!ready || !root.__actors) return; dt = Math.min(dt || .016, .1);
    for (const g of AN.G || (AN.G = AN.groups())) {
      const cx = g.sky ? g.sky.cx : g.water ? g.water.x : g.cx, cz = g.sky ? g.sky.cz : g.water ? g.water.z : g.cz, d = me ? Math.hypot(me.x - cx, me.z - cz) : 0, L = live[g.id];
      const near = g.sky ? 260 : g.water ? 150 : 120;
      if (!L && d < near) {                                                // wake the group when you are close
        if (!g.sky && !g.water) { const y0 = ground(cx, cz); g.gy = y0; } live[g.id] = [];
        for (let i = 0; i < g.n; i++) { const an = spawn(g, i); if (an) live[g.id].push(an); }
      } else if (L && d > near + 70) { for (const an of L) root.__actors.remove(an.a.id); delete live[g.id]; continue; }
      if (L) for (const an of L) { if (g.water) swimThink(an, g, dt); else if (g.sky) sky(an, g, dt); else think(an, g, dt, me); place(an); if (!an.sp.still) animate(an, dt); }
    }
  };
  AN.attach = function () { const L = root.__actors && root.__actors.list; if (!L) return; for (const id in live) for (const an of live[id]) if (L.indexOf(an.a) < 0) L.push(an.a); };
  AN.live = live; AN.ready = () => ready;
  AN.reset = () => { for (const id in live) delete live[id]; };
})(typeof window !== 'undefined' ? window : globalThis);
