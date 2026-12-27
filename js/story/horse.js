/* Ashes of the Walls — horses (v0.9.67).
   Model: the "Horse" glb (CC-BY, see data/story/credits.json), 100 bones, its own 20 baked clips (assets/horse_anim.bin + data/horse_clips.json, made by tools/horse_anim.py).
   The horse is not a humanoid, so it is not posed by the game's Bip001 animation system: this file samples its clips, blends them, builds the 100 skin matrices itself and hands them to the actor
   (a.skinS + a.mat, the engine's own "static actor with a ready skin" path). The rider is the ordinary player / soldier actor, put on the saddle with a procedural seated pose ('RIDE' in game.js).
   What is here:
   · four horses in the farm paddock and one under a Survey Corps scout (Jean) who patrols the Keep road; they graze, look around, snort, wander a little and keep out of your way when you run at them;
   · mount / dismount (one prompt, one arc over the saddle), walk → trot → gallop with acceleration, braking, turning with bank, a smooth stop (the run-stop clip), slopes and walls;
   · a chase camera that pulls back and rises with the speed, hoof beats that follow the gait, snorts and whinnies;
   · riding skill (5 levels: novice … master) that raises the top speed, bond with each horse, and care (feed a hungry horse produce from the farm, brush it after a hard ride);
   · stamina: the rider tires slowly on a gallop and the horse tires faster; a tired horse slows to a trot until it has rested.
   Pure rules (gaits, speeds, levels, clip choice) are exported on S.horse for the tests. */
(function (root) {
  'use strict';
  const S = root.STORY, Hs = S.horse = {}; const doc = root.document;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = a => { while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; return a; };
  const SC = .4333;                                                          // the town's people scale (a 1.7 m soldier is 0.74 here): a horse is built to the same scale

  /* ---------------- pure rules ---------------- */
  Hs.LEVELS = ['Novice', 'Rider', 'Skilled', 'Expert', 'Master'];
  Hs.NEED = [0, 60, 150, 300, 520];                                          // riding xp to reach each level
  Hs.levelFor = xp => { let l = 0; for (let i = 0; i < Hs.NEED.length; i++) if (xp >= Hs.NEED[i]) l = i; return l; };
  Hs.topSpeed = (lv, bond) => [5.4, 6.0, 6.5, 7.0, 7.4][clamp(lv | 0, 0, 4)] * (1 + .06 * clamp(bond || 0, 0, 1));   // gallop top speed (m/s); the player sprints at 4.9
  Hs.WALK = 2.4; Hs.TROT = 3.3;                                              // gait limits (m/s)
  Hs.gait = v => v < .15 ? 'stand' : v < Hs.WALK ? 'walk' : v < Hs.TROT ? 'trot' : 'gallop';
  const NAT = { walk: 1.15, gallop: 3.6 };                                   // the clips' own ground speed at this scale (m/s), so the legs do not skate
  Hs.clipFor = (v, turn, hasStop) => {                                       // [clip, rate] for a speed and a turn rate (rad/s, + = left)
    const g = Hs.gait(v), side = Math.abs(turn) > .34 ? (turn > 0 ? '_l' : '_r') : '';
    if (g === 'stand') return ['idle', 1];
    if (g === 'walk') return ['walk' + side, clamp(v / NAT.walk, .55, 2.1)];
    return ['gallop' + side, clamp(v / NAT.gallop, .85, 2.05)];
  };
  Hs.accel = (v, tv, brake, dt) => { const a = tv > v ? (v < Hs.WALK ? 2.2 : v < Hs.TROT ? 4.2 : 1.6) : (brake ? 9.5 : 3.0); return v + clamp(tv - v, -a * dt, a * dt); };
  Hs.turnRate = v => Hs.turnMax(v);
  /* a real horse cannot spin on the spot or carve at a gallop: its yaw rate is limited by speed (a walking horse swings round at about 45 deg/s, a canter at about 40, a flat gallop at about 27,
     which is a turning circle of ~15 m), it eases INTO and OUT OF a turn (angular acceleration), and its path slips a little wide of where the body points (drift) before the hooves bite */
  Hs.turnMax = v => v < .5 ? .6 : Math.min(.8, 4.2 / Math.max(v, 4.4));
  Hs.energyUse = (v, bond) => v > Hs.TROT ? .035 * (1 - .25 * (bond || 0)) : v > Hs.WALK ? .006 : 0;
  Hs.xpFor = (dist, v) => dist * (v > Hs.TROT ? .045 : v > Hs.WALK ? .028 : .012);

  /* ---------------- data ---------------- */
  let CL = null, ANIM = null, IBM = null, MODEL = null, ready = false, loading = null; const horses = []; Hs.horses = horses;
  const J = 100;
  const sv = () => { const s = S.state; if (!s.horse) s.horse = { xp: 0, bond: {}, fed: {}, deaths: 0, km: 0 }; const hs = s.horse; if (!hs.owned) hs.owned = {}; if (hs.active === undefined) hs.active = null; return hs; };
  Hs.sv = sv;
  Hs.level = () => Hs.levelFor(sv().xp);
  const inflate = async buf => new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  async function load() {
    if (ready) return; if (loading) return loading;
    loading = (async () => {
      await S.actors.ensure(['horse', 'jean']); const v = '?v=' + (root.__APP_VERSION || '');
      CL = await (await fetch('data/horse_clips.json' + v)).json(); const ab = await (await fetch('assets/horse_anim.bin' + v)).arrayBuffer(); ANIM = await inflate(ab);
      const m = root.__MODELS && root.__MODELS.horse; if (!m) throw new Error('horse model missing'); const mb = await inflate(m.bin.buffer.slice(m.bin.byteOffset, m.bin.byteOffset + m.bin.byteLength)); MODEL = m.meta;
      IBM = new Float32Array(mb, m.meta.ibmOff, J * 16); for (const k in CL.clips) { const c = CL.clips[k]; c.Q = new Int16Array(ANIM, c.qo, c.frames * J * 4); c.T = new Float32Array(ANIM, c.to, c.frames * c.tj.length * 3); c.tm = {}; c.tj.forEach((j, i) => c.tm[j] = i); }
      ready = true;
    })(); return loading;
  }

  /* ---------------- matrices (column-major) ---------------- */
  const mul = (o, oo, a, ao, b, bo) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[oo + c * 4 + r] = a[ao + r] * b[bo + c * 4] + a[ao + 4 + r] * b[bo + c * 4 + 1] + a[ao + 8 + r] * b[bo + c * 4 + 2] + a[ao + 12 + r] * b[bo + c * 4 + 3]; };
  const fromTQ = (o, oo, t, q) => { const x = q[0], y = q[1], z = q[2], w = q[3];
    o[oo] = 1 - 2 * (y * y + z * z); o[oo + 1] = 2 * (x * y + z * w); o[oo + 2] = 2 * (x * z - y * w); o[oo + 3] = 0;
    o[oo + 4] = 2 * (x * y - z * w); o[oo + 5] = 1 - 2 * (x * x + z * z); o[oo + 6] = 2 * (y * z + x * w); o[oo + 7] = 0;
    o[oo + 8] = 2 * (x * z + y * w); o[oo + 9] = 2 * (y * z - x * w); o[oo + 10] = 1 - 2 * (x * x + y * y); o[oo + 11] = 0; o[oo + 12] = t[0]; o[oo + 13] = t[1]; o[oo + 14] = t[2]; o[oo + 15] = 1; };

  /* ---------------- clip sampling + blending ---------------- */
  const tq = new Float32Array(J * 4), tt = new Float32Array(J * 3);
  function sample(name, time, loop, oq, ot) {                                // joint rotations (J*4) and translations (J*3) of a clip at a time
    const c = CL.clips[name] || CL.clips.idle1, n = c.frames, fps = CL.fps; let f = time * fps; if (loop) { f %= (n - 1); if (f < 0) f += n - 1 } else f = clamp(f, 0, n - 1);
    const i0 = Math.floor(f), i1 = Math.min(n - 1, loop && i0 + 1 >= n - 1 + 0 ? 0 : i0 + 1), u = f - i0, q = c.Q, nt = c.tj.length;
    for (let j = 0; j < J; j++) {
      const a = (i0 * J + j) * 4, b = (i1 * J + j) * 4; let x = q[a] / 32767, y = q[a + 1] / 32767, z = q[a + 2] / 32767, w = q[a + 3] / 32767; let X = q[b] / 32767, Y = q[b + 1] / 32767, Z = q[b + 2] / 32767, W = q[b + 3] / 32767;
      if (x * X + y * Y + z * Z + w * W < 0) { X = -X; Y = -Y; Z = -Z; W = -W } x += (X - x) * u; y += (Y - y) * u; z += (Z - z) * u; w += (W - w) * u; const l = 1 / (Math.hypot(x, y, z, w) || 1);
      oq[j * 4] = x * l; oq[j * 4 + 1] = y * l; oq[j * 4 + 2] = z * l; oq[j * 4 + 3] = w * l;
      const ti = c.tm[j]; if (ti === undefined) { ot[j * 3] = CL.restT[j][0]; ot[j * 3 + 1] = CL.restT[j][1]; ot[j * 3 + 2] = CL.restT[j][2] }
      else { const A = (i0 * nt + ti) * 3, B = (i1 * nt + ti) * 3, T = c.T; ot[j * 3] = T[A] + (T[B] - T[A]) * u; ot[j * 3 + 1] = T[A + 1] + (T[B + 1] - T[A + 1]) * u; ot[j * 3 + 2] = T[A + 2] + (T[B + 2] - T[A + 2]) * u }
    }
  }
  const L4 = new Float32Array(16);
  function pose(h) {                                                         // h.an = {cur, t, rate, prev, pt, f}; fills h.W (world joint matrices) and the actor's skin
    const A = h.an, q0 = h.q0, t0 = h.t0, q1 = h.q1, t1 = h.t1;
    sample(A.cur, A.t, A.loop, q0, t0);
    if (A.f < 1 && A.prev) { sample(A.prev, A.pt, true, q1, t1); const w = A.f * A.f * (3 - 2 * A.f); for (let j = 0; j < J; j++) { let x = q1[j * 4], y = q1[j * 4 + 1], z = q1[j * 4 + 2], ww = q1[j * 4 + 3], X = q0[j * 4], Y = q0[j * 4 + 1], Z = q0[j * 4 + 2], W = q0[j * 4 + 3]; if (x * X + y * Y + z * Z + ww * W < 0) { X = -X; Y = -Y; Z = -Z; W = -W } x += (X - x) * w; y += (Y - y) * w; z += (Z - z) * w; ww += (W - ww) * w; const l = 1 / (Math.hypot(x, y, z, ww) || 1); q0[j * 4] = x * l; q0[j * 4 + 1] = y * l; q0[j * 4 + 2] = z * l; q0[j * 4 + 3] = ww * l; for (let k = 0; k < 3; k++) t0[j * 3 + k] += (t1[j * 3 + k] - t0[j * 3 + k]) * w } }
    const P = MODEL.parents, Wm = h.W, S_ = h.skin;
    for (let j = 0; j < J; j++) { fromTQ(L4, 0, [t0[j * 3], t0[j * 3 + 1], t0[j * 3 + 2]], [q0[j * 4], q0[j * 4 + 1], q0[j * 4 + 2], q0[j * 4 + 3]]); if (P[j] < 0) Wm.set(L4, j * 16); else mul(Wm, j * 16, Wm, P[j] * 16, L4, 0); mul(S_, j * 16, Wm, j * 16, IBM, j * 16) }
  }
  function play(h, name, loop, rate, fd) {
    const A = h.an; if (A.cur === name && A.loop === loop) { A.rate = rate; return } A.prev = A.cur; A.pt = A.t; A.cur = name; A.t = 0; A.loop = loop; A.rate = rate; A.f = A.prev ? 0 : 1; A.fd = fd || .25;
  }
  function advance(h, dt) { const A = h.an; A.t += dt * A.rate; if (A.f < 1) A.f = Math.min(1, A.f + dt / A.fd); if (A.prev) A.pt += dt * (A.rate || 1); if (!A.loop) { const c = CL.clips[A.cur]; A.done = A.t >= (c.dur || 1) - .03 } else A.done = false; }

  /* ---------------- placement ---------------- */
  /* the model is Z-up and faces -Y in its own frame; the game wants Y-up facing +Z: x' = x, y' = z, z' = -y */
  function place(h) {
    const sy = Math.sin(h.yaw), cy = Math.cos(h.yaw), cp = Math.cos(h.pitch), sp = Math.sin(h.pitch), cr = Math.cos(h.roll), sr = Math.sin(h.roll);
    let fx = sy * cp, fy = sp, fz = cy * cp, ux = -sy * sp, uy = cp, uz = -cy * sp, rx = cy, ry = 0, rz = -sy;                // forward, up (pitched), right
    const nux = ux * cr + rx * sr, nuy = uy * cr + ry * sr, nuz = uz * cr + rz * sr, nrx = rx * cr - ux * sr, nry = ry * cr - uy * sr, nrz = rz * cr - uz * sr; ux = nux; uy = nuy; uz = nuz; rx = nrx; ry = nry; rz = nrz;
    const m = h.mat, s = SC; m[0] = rx * s; m[1] = ry * s; m[2] = rz * s; m[3] = 0; m[4] = -fx * s; m[5] = -fy * s; m[6] = -fz * s; m[7] = 0; m[8] = ux * s; m[9] = uy * s; m[10] = uz * s; m[11] = 0; m[12] = h.x; m[13] = h.y + h.bob; m[14] = h.z; m[15] = 1;
  }
  const mp = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
  /* a point fixed to a bone (given in model space at rest) in world space now */
  const SEAT = [-.047, -.2, 1.5];                                            // the saddle, in the model's rest frame (just behind the withers, on top of the back)
  let seatLocal = null;
  const boneWorld = (h, j, local) => { const w = h.W, o = j * 16; return [w[o] * local[0] + w[o + 4] * local[1] + w[o + 8] * local[2] + w[o + 12], w[o + 1] * local[0] + w[o + 5] * local[1] + w[o + 9] * local[2] + w[o + 13], w[o + 2] * local[0] + w[o + 6] * local[1] + w[o + 10] * local[2] + w[o + 14]]; };
  const SEAT_JOINT = 4;
  function seatPos(h) {
    if (!seatLocal) {                                                       // SEAT is given in the idle pose's model frame; bind it to joint 4 through that pose
      const rq = new Float32Array(J * 4), rt = new Float32Array(J * 3), Wm = new Float32Array(J * 16), L = new Float32Array(16), P = MODEL.parents; sample('idle1', 0, false, rq, rt);
      for (let j = 0; j <= SEAT_JOINT; j++) { fromTQ(L, 0, [rt[j * 3], rt[j * 3 + 1], rt[j * 3 + 2]], [rq[j * 4], rq[j * 4 + 1], rq[j * 4 + 2], rq[j * 4 + 3]]); if (P[j] < 0) Wm.set(L, j * 16); else mul(Wm, j * 16, Wm, P[j] * 16, L, 0) }
      const o = SEAT_JOINT * 16, dx = SEAT[0] - Wm[o + 12], dy = SEAT[1] - Wm[o + 13], dz = SEAT[2] - Wm[o + 14];      // local = R^T (p - t) (rigid)
      seatLocal = [Wm[o] * dx + Wm[o + 1] * dy + Wm[o + 2] * dz, Wm[o + 4] * dx + Wm[o + 5] * dy + Wm[o + 6] * dz, Wm[o + 8] * dx + Wm[o + 9] * dy + Wm[o + 10] * dz]
    }
    return mp(h.mat, ...boneWorld(h, SEAT_JOINT, seatLocal));
  }
  Hs.seatPos = seatPos; Hs._dbg = () => ({ ibm4: Array.from(IBM.slice(64, 80)), seatLocal });

  /* ---------------- horses ---------------- */
  const NAMES = ['Ember', 'Thistle', 'Marrow', 'Sable', 'Willow', 'Cinder'];
  /* terrain height, or the deck of a canal bridge when the horse is on one (the canal bed under a bridge is far below the deck, which is what sank the legs) */
  function groundAt(x, z) {
    const W = root.__world, g = W.gh(x, z);
    if (W.inCanal && W.inCanal(x, z)) { const c = W.cast([x, 7, z], [0, -1, 0], 20); if (c && c.nm === 'bridges' && c.p[1] > -1.2) return Math.max(g, c.p[1]); }
    return g;
  }
  /* real-life coats: body colour, mane/tail colour (null = the model's own piebald paint) */
  const COATS = {
    Ember:   { body: [.66, .34, .14], hair: [.55, .28, .12] },                  // chestnut, self-coloured mane
    Thistle: { body: [.74, .74, .76], hair: [.58, .58, .62] },                  // grey
    Marrow:  { body: [.50, .26, .13], hair: [.10, .09, .09] },                  // bay: black mane, tail and points
    Sable:   { body: [.10, .095, .095], hair: [.12, .11, .11] },                // black
    Willow:  { body: [.88, .68, .42], hair: [1.15, 1.08, .95] },                  // palomino: flaxen mane
    Cinder:  null                                                                 // the model's own paint (pinto)
  };
  /* the stable's horses are for sale, not for borrowing: a price you save for (coins are hard to come by), then the horse is yours, named, dressed and callable */
  Hs.PRICE = { h0: 1800, h1: 3200, h2: 2400, h3: 6500, h4: 4800 };
  Hs.COAT_COLORS = {}; for (const k in COATS) Hs.COAT_COLORS[k] = COATS[k] ? COATS[k].body : [.62, .52, .42];
  Hs.COAT_NAMES = Object.keys(COATS); Hs.COAT_LABEL = { Ember: 'Chestnut', Thistle: 'Grey', Marrow: 'Bay', Sable: 'Black', Willow: 'Palomino', Cinder: 'Piebald' };
  Hs.RECOAT_PRICE = 250; Hs.TACK_PRICE = 120;
  Hs.TACKS = [{ n: 'Natural leather', c: null }, { n: 'Black', c: [.16, .15, .15] }, { n: 'Walnut', c: [.34, .2, .11] }, { n: 'Tan', c: [.7, .5, .3] }, { n: 'Crimson', c: [.55, .12, .12] }, { n: 'Forest', c: [.14, .32, .18] }, { n: 'Navy', c: [.12, .17, .38] }, { n: 'Ash', c: [.55, .55, .58] }];
  const SKIN_ONLY = /^(Horse)$/, HAIR = /^Hair/, SADDLE = /^Saddle$/;
  function coatFn(name, tack) { const c = COATS[name], tk = tack != null && Hs.TACKS[tack] ? Hs.TACKS[tack].c : null; if (!c && !tk) return null; return m => c && SKIN_ONLY.test(m) ? [c.body[0], c.body[1], c.body[2], 3] : c && HAIR.test(m) ? [c.hair[0], c.hair[1], c.hair[2], 1] : tk && SADDLE.test(m) ? [tk[0], tk[1], tk[2], .6] : null }
  Hs.coatFn = coatFn;
  function make(o) {
    const h = { id: o.id, name: o.name, x: o.x, z: o.z, y: groundAt(o.x, o.z), yaw: o.yaw || 0, pitch: 0, roll: 0, bob: 0, v: 0, tv: 0, turn: 0, hs: 0, energy: 1, sweat: 0, mode: 'idle', modeT: 3 + Math.random() * 3, home: { x: o.x, z: o.z, r: o.r || 4 }, rider: null, npc: o.npc || null,
      an: { cur: null, t: 0, rate: 1, loop: true, prev: null, pt: 0, f: 1, fd: .25 }, q0: new Float32Array(J * 4), t0: new Float32Array(J * 3), q1: new Float32Array(J * 4), t1: new Float32Array(J * 3), W: new Float32Array(J * 16), skin: new Float32Array(J * 16), mat: new Float32Array(16), beat: 0, tgtYaw: o.yaw || 0, snortT: 6 + Math.random() * 10, ph: 0, seed: Math.random() };
    h.a = root.__actors.add({ key: 'horse', kind: 'rig', x: o.x, z: o.z, yaw: 0, scale: SC, static: true, skinS: h.skin, mat: h.mat, y: h.y, npcId: 'horse_' + o.id });
    h.a.tintFn = coatFn(o.name); h.a.static = true; h.a.skinS = h.skin; h.a.mat = h.mat; h.a.noShadow = true; play(h, 'idle1', true, 1, .01); pose(h); place(h); horses.push(h); return h;
  }
  Hs.nearest = (x, z, maxd) => { let b = null, bd = maxd || 1e9; for (const h of horses) { if (h.rider) continue; const d = Math.hypot(h.x - x, h.z - z); if (d < bd) { bd = d; b = h } } return b; };
  const bond = h => clamp(sv().bond[h.id] || 0, 0, 1);

  /* obstacles: three rays ahead at the horse's height */
  function blocked(h, dx, dz, d) {
    const W = root.__world; if (!W || !W.cast) return false; const L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L, rx = fz, rz = -fx, y = h.y + .3 + (h.bob || 0), wd = .2;
    for (const s of [0, -wd, wd]) { const o = [h.x + rx * s, y, h.z + rz * s], r = W.cast(o, [fx, 0, fz], d + .45); if (r && r.t < d + .35) return true } return false;
  }
  function canStep(h, nx, nz) {                                              // not into the water, not up or down a wall
    const g0 = h.y, g1 = groundAt(nx, nz); return g1 > -1.2 && Math.abs(g1 - g0) < .5 + h.v * .03;
  }

  /* ---------------- sounds ---------------- */
  const au = (n, a, b) => { try { const A = S.audio; if (A && A[n]) A[n](a, b) } catch (e) { } };
  /* real gait patterns: walk = four even beats; gallop = three-beat canter/gallop (hind, diagonal pair, lead fore) then the airborne gap. phase = strides. */
  const GAIT_BEATS = { walk: [[0, .7], [.25, .55], [.5, .75], [.75, .6]], gallop: [[0, .8], [.19, .62], [.37, 1], [.5, 0]] };
  Hs.GAIT_BEATS = GAIT_BEATS; const LOOP_V = Infinity, LOOP_HZ = 1.92;            // the recording is a gallop at 1.92 strides a second
  let dtLast = .016;
  /* hoof strikes are read from the animation itself: every beat is the moment a hoof of the playing clip touches down (measured from the clip's joints), so the sound can never drift from the legs */
  const TOUCH = { gallop: [[10 / 23, .6], [14 / 23, .72], [15 / 23, .95], [21 / 23, 1]], walk: [[0, .6], [4 / 24, .7], [12 / 24, .6], [16 / 24, .7]] };          // touchdown phases of L-hind, R-hind, L-fore, R-fore (gallop) and L-hind, L-fore, R-hind, R-fore (walk)
  function hoofSound(h, dt, g) {
    const A = h.an, c = A.cur || '', kind = /^gallop/.test(c) ? 'gallop' : /^walk/.test(c) ? 'walk' : null;
    if (!kind || g === 'stand' || A.f < .5) { h._hp = null; return }
    const cl = CL.clips[c]; if (!cl) return; const per = (cl.frames - 1) / CL.fps, ph = ((A.t % per) + per) % per / per, pv = h._hp; h._hp = ph; if (pv == null) return;
    const pat = TOUCH[kind], farm = S.farm && S.farm.C && Math.hypot(h.x - S.farm.C.x, h.z - S.farm.C.z) < 30, d = Math.hypot(h.x - Hs._px, h.z - Hs._pz);
    for (let i = 0; i < pat.length; i++) {
      const bt = pat[i][0], hit = pv <= ph ? (bt > pv && bt <= ph) : (bt > pv || bt <= ph); if (!hit) continue;
      if (d < 55) { const p = clamp(1 - d / 55, 0, 1) * (h.rider === 'player' ? 1 : .8) * pat[i][1] * (kind === 'gallop' ? 1 : .5); au('hoofStep', p, (farm ? .9 : 1.02) + .08 * (h.seed - .5));
        if (h.rider === 'player' && i === 3 && kind === 'gallop') au('tack', .6) }
    }
  }

  /* ---------------- behaviour: wild/idle horses, NPC rider ---------------- */
  function idleAI(h, dt, me) {
    h.modeT -= dt; const dm = me ? Math.hypot(me.x - h.x, me.z - h.z) : 99;
    if (h.npc) return npcAI(h, dt, me);
    if (h.mode === 'come' && me) {                                         // summoned: gallop up, slow down, stop beside the player
      h.comeT = (h.comeT || 0) + dt; h.tgtYaw = Math.atan2(me.x - h.x, me.z - h.z); h.tv = dm > 20 ? Hs.topSpeed(Hs.level(), bond(h)) * .92 : dm > 10 ? Hs.TROT + .4 : dm > 4.5 ? 2.0 : dm > 2.6 ? 1.0 : 0;
      h._stuck = h.v < .25 && dm > 3 ? (h._stuck || 0) + dt : 0;
      if (h._stuck > 2.5 || h.comeT > 45) { const a = Math.atan2(h.x - me.x, h.z - me.z); h.x = me.x + Math.sin(a) * 3.2; h.z = me.z + Math.cos(a) * 3.2; h.y = groundAt(h.x, h.z); h.v = 0; h._stuck = 0; h.comeT = 40; }
      if (dm <= 2.6 && h.v < .8) { h.mode = 'idle'; h.modeT = 4; h.tv = 0; h.tgtYaw = h.yaw; au('snort'); }
      return;
    }
    if (h.mode === 'home') {                                               // a rental that has run out walks back to its stall by itself
      const dx = h.home.x - h.x, dz = h.home.z - h.z, d = Math.hypot(dx, dz); h.homeT = (h.homeT || 0) + dt; h.tgtYaw = Math.atan2(dx, dz); h.tv = d > 25 ? Hs.TROT + .3 : d > 6 ? 2.0 : d > 1.6 ? 1.0 : 0;
      h._st = h.v < .25 && d > 3 ? (h._st || 0) + dt : 0;
      if (h._st > 3 || h.homeT > 60) { h.x = h.home.x; h.z = h.home.z; h.y = groundAt(h.x, h.z); h.v = 0; h._st = 0; h.homeT = 0; }
      if (d <= 1.6 && h.v < .8) { h.mode = 'idle'; h.modeT = 4; h.tv = 0; h.homeT = 0; au('snort'); }
      return;
    }
    h.snortT -= dt; if (h.snortT <= 0 && h.mode !== 'walk') { h.snortT = 14 + Math.random() * 20; if (dm < 40) au(Math.random() < .7 ? 'snort' : 'neigh') }
    if (me && dm < 2.6 && me.sp > 3 && h.mode !== 'shy') { h.mode = 'shy'; h.modeT = 2.2; h.tgtYaw = Math.atan2(h.x - me.x, h.z - me.z) + (Math.random() - .5) * .8; if (dm < 1.6) au('snort') }          // a runner is coming straight at it: it steps aside
    if (h.mode === 'shy') { h.tv = 1.9; if (h.modeT <= 0) { h.mode = 'idle'; h.modeT = 3 } }
    else if (h.mode === 'walk') { const dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz); h.tgtYaw = Math.atan2(dx, dz); h.tv = d > .5 ? 1.0 : 0; if (d < .5 || h.modeT <= 0) { h.mode = 'idle'; h.modeT = 4 + Math.random() * 6 } }
    else if (h.modeT <= 0) { const r = Math.random(); if (r < .45) { h.mode = 'graze'; h.modeT = 7 + Math.random() * 8 } else if (r < .72) { h.mode = 'idle'; h.modeT = 4 + Math.random() * 5; h.idleClip = ['idle1', 'idle2', 'idle3'][Math.floor(Math.random() * 3)] } else { const a = Math.random() * 6.28, rr = Math.random() * h.home.r; h.tx = h.home.x + Math.cos(a) * rr; h.tz = h.home.z + Math.sin(a) * rr; if (root.STORY.nav && S.nav.free && !S.nav.free(h.tx, h.tz)) { h.mode = 'idle'; h.modeT = 3 } else { h.mode = 'walk'; h.modeT = 12 } } }
    if (h.mode !== 'walk' && h.mode !== 'shy') h.tv = 0;
    if (me && dm < 6 && h.mode !== 'walk' && h.mode !== 'shy') { const want = Math.atan2(me.x - h.x, me.z - h.z); h.tgtYaw = want; if (h.mode === 'graze' && dm < 3.2) { h.mode = 'idle'; h.modeT = 4; h.idleClip = 'idle1' } }     // it looks up and turns its head to you
  }
  function npcAI(h, dt, me) {                                                // the scout's patrol: walk the road, stop and look about, turn back
    const n = h.npc; if (!n.path) return; const w = n.path[n.i % n.path.length];
    if (n.wait > 0) { n.wait -= dt; h.tv = 0; if (n.wait <= 0) h.mode = 'walk'; return }
    const dx = w[0] - h.x, dz = w[1] - h.z, d = Math.hypot(dx, dz); h.mode = 'walk'; h.tgtYaw = Math.atan2(dx, dz);
    const stuck = (h._stuck = (h.v < .2 && d > 2 ? (h._stuck || 0) + dt : 0)) > 4;
    if (d < 2.2 || stuck) { n.i++; n.wait = w[2] || 3 + Math.random() * 4; h.tv = 0; h.mode = 'idle'; return }
    h.tv = d > 12 && n.fast ? 3.4 : 1.7; if (me && Math.hypot(me.x - h.x, me.z - h.z) < 3) h.tv = Math.min(h.tv, .9);
  }

  /* ---------------- locomotion shared by every horse ---------------- */
  function move(h, dt, brake) {
    const dy = wrap(h.tgtYaw - h.yaw), wmax = Hs.turnMax(h.v), tv0 = Math.abs(dy) > 1.9 && h.v > 1.5 ? Math.min(h.tv, 1.4) : h.tv;       // a sharp reversal slows first
    const wd = wmax * clamp(dy / .9, -1, 1), w0 = h.w || 0, acc = Math.abs(wd) > Math.abs(w0) ? 1.9 : 2.8;                               // ease into the turn, ease out of it
    h.w = w0 + clamp(wd - w0, -acc * dt, acc * dt); let step = h.w * dt; if (Math.abs(step) > Math.abs(dy) && step * dy > 0) { step = dy; h.w = dy / dt * .5 }
    h.yaw = wrap(h.yaw + step); h.turn = h.w;
    const tv = tv0 * (1 - .22 * clamp(Math.abs(h.w) / Math.max(.3, wmax), 0, 1) * clamp(h.v / 4, 0, 1));                                   // it gathers itself in a tight turn
    const was = h.v; h.v = Hs.accel(h.v, tv, brake, dt); if (h.v < .05 && tv === 0) h.v = 0;
    if (h.vd === undefined || (h.v < 1 && Math.abs(wrap(h.yaw - h.vd)) > .5)) h.vd = h.yaw;
    const kd = h.v < 1 ? 14 : 7.2 - clamp(h.v / 9, 0, 1) * 4.0, slip = clamp(wrap(h.yaw - h.vd) * (1 - Math.min(1, dt * kd)), -.42, .42);   // the path trails the body: a gentle, bounded drift
    h.vd = wrap(h.yaw - slip); h.slip = slip; if (h.v > 2) h.v = Math.max(0, h.v - Math.abs(slip) * h.v * .35 * dt);
    if (h.v > .01) {
      const dx = Math.sin(h.vd) * h.v * dt, dz = Math.cos(h.vd) * h.v * dt, L = h.v * dt;
      if (blocked(h, dx, dz, L)) { h.v = Math.max(0, h.v - 12 * dt); if (h.v < .6) h.v = 0 } else if (canStep(h, h.x + dx, h.z + dz)) { h.x += dx; h.z += dz; h.dist = (h.dist || 0) + L } else h.v = Math.max(0, h.v - 10 * dt);
    }
    const g = groundAt(h.x, h.z); h.y += (g - h.y) * Math.min(1, dt * 14);
    const gf = groundAt(h.x + Math.sin(h.yaw) * .45, h.z + Math.cos(h.yaw) * .45), gb = groundAt(h.x - Math.sin(h.yaw) * .45, h.z - Math.cos(h.yaw) * .45); h.pitch += (clamp(Math.atan2(gf - gb, .9), -.35, .35) - h.pitch) * Math.min(1, dt * 6);
    const bank = clamp(-h.turn * h.v * .03, -.2, .2) + clamp(-(h.slip || 0) * h.v * .012, -.05, .05); h.roll += (bank - h.roll) * Math.min(1, dt * 5);
    h.bob = 0; return was;
  }
  function animate(h, dt, stopping) {
    const g = Hs.gait(h.v);
    if (h.stopT > 0) { h.stopT -= dt; if (h.stopT <= 0) h.stopT = 0 }
    if (g === 'stand' && h.v < .15) {
      if (h.mode === 'graze' && !h.rider) play(h, 'eat', true, 1, .5); else if (h.rider) play(h, 'idle2', true, .9, .35); else play(h, h.idleClip || 'idle1', true, 1, .45);
    } else if (h.jump) { play(h, 'jump_run', false, 2.04 / h.jump.dur, .12) }
    else { const [c, r] = Hs.clipFor(h.v, h.turn); play(h, c, true, r, .22) }
    if (stopping) { /* slowing from a gallop: keep the gait, it eases out with the speed */ }
    advance(h, dt); pose(h); place(h);
    h.a.x = h.x; h.a.z = h.z; h.a.y = h.y; h.a.yaw = h.yaw; hoofSound(h, dt, g);
  }

  /* ---------------- the rider (player or soldier) ---------------- */
  const mountState = { on: false, t: 0, h: null, dir: 1, from: null, phase: 0 };
  let me = null;                                                             // latest player info {x,z,sp}
  function setRide(a, h, k, side) {                                          // k: 0 on the ground … 1 seated; also the gait feed for the pose (game.js rideProc)
    a.ride = a.ride || { yaw: h.yaw, sp: 0, v: 0, lean: 0, turn: 0, pull: 0, k: 0, bob: 0, side: 1, gait: 0, acc: 0, jump: 0, jt: 0, _pv: h.v }; const R = a.ride, c = CL.clips[h.an.cur], dur = (c && c.dur) || 1;
    R.yaw = h.yaw; R.v = h.v; R.turn = h.turn; R.k = k; R.side = side || 1; R.sp = ((h.an.t / dur) % 1 + 1) % 1; R.lean = clamp(h.v / 7, 0, 1); R.pull = h.braking ? 1 : 0;
    R.gait = h.v > Hs.TROT ? 3 : h.v > Hs.WALK ? 2 : h.v > .2 ? 1 : 0; R.bob = [0, .3, .55, 1][R.gait];
    R.acc += (clamp((h.v - R._pv) / Math.max(.005, dtLast), -8, 8) - R.acc) * .12; R._pv = h.v;                // leans back as it speeds up, forward as it brakes
    R.jt = h.jump ? clamp(h.jump.t / h.jump.dur, 0, 1) : 0; R.jump = h.jump ? Math.sin(Math.PI * R.jt) : 0;
  }
  const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
  const SIDE_OFF = .34;                                                        // how far beside the saddle the rider stands (clear of the barrel)
  function seatRider(a, h, k, side, ms) {                                    // puts the actor's pelvis on the saddle (k = 1) or on the way up/down the horse's flank
    const s = seatPos(h); h.seat = s; a.fly = .0001;
    const sd = side || 1, e1 = sm(0, .4, k), e2 = sm(.4, .78, k), e3 = sm(.78, 1, k), off = SIDE_OFF * (1 - e2), ox = Math.cos(h.yaw) * sd * off, oz = -Math.sin(h.yaw) * sd * off;
    const gx = s[0] + ox, gz = s[2] + oz, base = groundAt(gx, gz) + .34, peak = s[1] + .15, y = base + (peak - base) * e1 + (s[1] - peak) * e3;
    let x = gx, z = gz, yaw = h.yaw;
    if (ms && ms.p0 && ms.dir > 0 && k < .4) { const w = sm(0, .28, k); x = ms.p0[0] + (gx - ms.p0[0]) * w; z = ms.p0[1] + (gz - ms.p0[1]) * w; const dy = wrap(h.yaw - ms.y0); yaw = ms.y0 + dy * sm(0, .3, k) }         // walk in from wherever you stood
    a._seat = [x, y, z];
    setRide(a, h, k, sd); a.yaw = yaw; a.x = h.x; a.z = h.z; a.gy = h.y;
    a.onPose = (act, M, mm) => { const pi = M.pelvis !== undefined ? M.pelvis : (M.pelvis = M.id('Bip001 Pelvis')); if (pi < 0 || !act._seat) return; const w = M.W[pi], px = mm[0] * w[12] + mm[4] * w[13] + mm[8] * w[14] + mm[12], py = mm[1] * w[12] + mm[5] * w[13] + mm[9] * w[14] + mm[13], pz = mm[2] * w[12] + mm[6] * w[13] + mm[10] * w[14] + mm[14], lift = (act.scale || 1) * .02; mm[12] += act._seat[0] - px; mm[13] += act._seat[1] + lift - py; mm[14] += act._seat[2] - pz };
  }
  function freeRider(a) { if (!a) return; a.ride = null; a.fly = 0; a._seat = null; a.onPose = null }

  /* ---------------- player mount / ride ---------------- */
  let camK = 1, camH = .3;
  const cam = (k, hh, dt) => { camK += (k - camK) * Math.min(1, dt * 2.2); camH += (hh - camH) * Math.min(1, dt * 2.2); root.__camK = camK; root.__camH = camH };
  Hs.mounted = () => mountState.on ? mountState.h : null;
  Hs.mount = h => {
    const G = S.debug && S.debug.G; if (!h || mountState.on || !G || !h.owned) return false; const p = G.pos(); const ms = mountState; ms.on = true; ms.h = h; ms.t = 0; ms.dir = 1; h.rider = 'player'; h.mode = 'ridden'; h.tv = 0;
    const dx = p.x - h.x, dz = p.z - h.z; ms.side = (Math.cos(h.yaw) * dx - Math.sin(h.yaw) * dz) >= 0 ? 1 : -1; root.__mounted = true; Hs._pre = [root.__camK, root.__camH]; camK = root.__camK === undefined ? 1 : root.__camK; camH = root.__camH === undefined ? .3 : root.__camH; Hs.player = S.actors.player; const rpl = S.actors.player; if (rpl) { rpl.ride = null }
    ms.hold = true; ms.leaving = false; const U = S.ui; const fin = () => { ms.t = 1; ms.dir = 1; ms.hold = false; const st0 = root.__st; if (st0) { st0.wyaw = h.yaw; st0.wpitch = .2 } camK = .6; camH = -.04; if (U && U.fadeTo) U.fadeTo(false, 420); if (!Hs._hint) { Hs._hint = 1; try { U.toast('Push up to ride: it keeps its pace, so just steer. Pull back to slow, X to stop.') } catch (e) { } } }; if (U && U.fadeTo) U.fadeTo(true, 260).then(fin); else fin();
    ms.p0 = [p.x, p.z]; ms.y0 = rpl ? rpl.yaw : h.yaw; ms.fullT = 0; ms.manual = 0; ms._wy = undefined; ms.jk = true; h.jump = null; h.wantOff = false; ms.tT = ms.gT = 0; ms.tE = ms.gE = 0; au('snort'); h.braking = false; S.emit('horse:mount', { id: h.id }); return true;
  };
  Hs.dismount = (force) => { const ms = mountState; if (!ms.on || !ms.h) return false; ms.h.wantOff = true; if (force) { ms.h.v = 0 } return true };
  function doDismount() {                                                    // a clean fade instead of an acrobatic climb: black, you stand beside the horse, back in
    const ms = mountState; if (ms.leaving) return; ms.leaving = true; const U = S.ui, fin = () => { ms.dir = -1; ms.t = 0; ms.fin = true };
    if (U && U.fadeTo) U.fadeTo(true, 240).then(fin); else fin();
  }
  Hs.prompt = function (m) {                                                 // the one action button
    if (!ready || !m) return null; const ms = mountState;
    if (ms.on) { if (ms.t < 1 && ms.dir > 0) return null; const h = ms.h; return { label: h.wantOff ? 'Slowing to dismount…' : 'Dismount  ·  ' + h.name, run: () => Hs.dismount() } }
    let h = Hs.nearest(m.x, m.z, 2.0); if (!h || h.npc) return null;
    if (!h.owned) { const o = horses.find(x => x.owned && !x.rider && Math.hypot(x.x - m.x, x.z - m.z) < 2.0); if (o) h = o; }
    if (!h.owned) return { label: h.name + '  ·  stable horse  ·  ' + (Hs.PRICE[h.id] || 0) + ' coins', run: () => { if (S.ui && S.ui.toast) S.ui.toast('This horse belongs to the stable. Speak to the stable keeper: rent the plainest horse by the hour, or buy one of your own.', 3600); au('snort'); } };
    const hungry = h.energy < .55 && foodItem(), sweaty = h.sweat > .5;
    if (hungry) return { label: 'Feed ' + h.name + '  ·  ' + foodName(hungry), run: () => feed(h, hungry) };
    if (sweaty) return { label: 'Brush ' + h.name, run: () => brush(h) };
    return { label: 'Mount ' + h.name + '  ·  ' + Hs.LEVELS[Hs.level()], run: () => Hs.mount(h) };
  };
  const FOODS = ['carrot', 'wheat', 'cabbage', 'potato'];
  const foodItem = () => { const I = S.items; if (!I || !I.count) return null; for (const f of FOODS) if (I.count(f) > 0) return f; return null };
  const foodName = f => ({ carrot: 'a carrot', wheat: 'wheat', cabbage: 'a cabbage', potato: 'a potato' })[f] || f;
  function feed(h, f) {
    const I = S.items; if (!I || !I.remove || !I.remove(f, 1)) return; h.energy = Math.min(1, h.energy + .45); const b = sv().bond; b[h.id] = clamp((b[h.id] || 0) + .08, 0, 1); au('snort'); if (S.ui && S.ui.toast) S.ui.toast(h.name + ' eats ' + foodName(f) + ' — bond ' + Math.round(b[h.id] * 100) + '%'); if (S.vit) S.vit.train('vig', 1); S.emit('horse:fed', { id: h.id });
  }
  function brush(h) { h.sweat = 0; const b = sv().bond; b[h.id] = clamp((b[h.id] || 0) + .06, 0, 1); au('snort'); if (S.ui && S.ui.toast) S.ui.toast(h.name + ' stands calm and well-groomed — bond ' + Math.round(b[h.id] * 100) + '%') }

  function playerTick(dt, I) {                                               // I: {K, sv, T, yaw}
    const ms = mountState, h = ms.h, G = S.debug.G, a = S.actors.player; if (!a) return;
    const K = I.K || {}, T = I.T || {}, sk = I.sv || [0, 0], fwd = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - sk[1], side = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + sk[0];
    if (ms.hold) { animate(h, dt, false); h.tv = 0; move(h, dt, true); return }                       // black screen while you swing up: the horse just stands
    if (!ms.fin) ms.t = 1;                                                    // seated from the moment the screen comes back
    else ms.t += dt * ms.dir / 1.3;                         // climbing on takes 1.5 s, getting down 1.3 s: up the flank, over the saddle, down into it
    if (ms.dir > 0 && ms.t >= 1) ms.t = 1; if (ms.dir < 0 && ms.t <= 0) { /* feet on the ground */
      const sd = ms.side || 1, ox = Math.cos(h.yaw) * sd * SIDE_OFF, oz = -Math.sin(h.yaw) * sd * SIDE_OFF; root.ODM.tst.setH([h.x + ox, groundAt(h.x + ox, h.z + oz) + (root.__actors.HH || 1.6) + .05, h.z + oz]); h.rider = null; h.mode = 'idle'; h.modeT = 3; h.wantOff = false; freeRider(a); ms.on = false; ms.fin = false; ms.leaving = false; if (S.ui && S.ui.fadeTo) S.ui.fadeTo(false, 420); ms.h = null; root.__mounted = false; if (S.hud) S.hud.setRiding && S.hud.setRiding(false); if (S.vit) S.vit.rt.riding = false; Hs._relCam = true; return }
    const k = clamp(ms.t, 0, 1), ease = k * k * (3 - 2 * k);
    /* controls, like riding: push up to set off and keep pushing to step the pace up (walk, canter, gallop). The horse KEEPS its pace when your thumb lets go, so you only steer.
       Pull back to slow a step at a time (hold it) or all the way down to stop; X / brake stops at once. Left and right steer, relative to the horse. */
    const thr = clamp(fwd, -1, 1), go = Math.max(0, thr), sprint = K.ShiftLeft || K.ShiftRight || T.gas, brk = K.KeyX || T.brake || h.wantOff;
    const sd = Math.abs(side) < .18 ? 0 : Math.sign(side) * (Math.min(1, Math.abs(side)) - .18) / .82, str = sd;          // a small dead zone: a thumb drifting sideways does not turn the horse
    const top = Hs.topSpeed(Hs.level(), bond(h)), tired = h.energy < .12, maxLv = tired ? 2 : 3; ms.cruise = ms.cruise || 0;
    ms.fullT = go > .9 && !brk ? (ms.fullT || 0) + dt : Math.max(0, (ms.fullT || 0) - dt * 2);
    if (ms.dir > 0 && ease >= .98) {
      if (brk) { ms.cruise = 0; ms.pullT = 0 }
      else {
        if (go > .12) { const lvIn = (sprint || ms.fullT > .55) ? 3 : go < .55 ? 1 : 2; ms.cruise = Math.max(ms.cruise, Math.min(lvIn, maxLv)) }
        if (thr < -.3) { ms.pullT = (ms.pullT || 0) + dt; if (thr < -.8 || ms.pullT > .5) { ms.cruise = thr < -.8 ? 0 : Math.max(0, ms.cruise - 1); ms.pullT = 0 } } else ms.pullT = 0;
        if (ms.cruise > maxLv) ms.cruise = maxLv;
        if (ms.cruise > 0 && h.v < .35 && !h.jump) { ms.stuckT = (ms.stuckT || 0) + dt; if (ms.stuckT > .8) { ms.cruise = 0; ms.stuckT = 0 } } else ms.stuckT = 0;       // a wall in the way: it stops instead of pushing on
        if (ms.cruise > 0 && (ms.lastLv || 0) < ms.cruise && ms.cruise >= 2 && h.v > 1.2) au('snort');
      }
    } else ms.cruise = 0;
    ms.lastLv = ms.cruise;
    let tv = 0;
    if (ms.dir > 0 && ease >= .98 && !brk) {
      tv = ms.cruise === 1 ? Hs.WALK * .66 : ms.cruise === 2 ? 3.4 : ms.cruise === 3 ? top : 0;
      if (!ms.cruise && Math.abs(str) > .2 && go < .12) tv = Hs.WALK * .4;           // steering from a standstill: it paces round
      if (ms.cruise || tv) h.tgtYaw = Math.abs(str) > 0 ? wrap(h.yaw - str * 1.3) : h.yaw;                                // the stick says where to head, relative to the horse
    }
    /* now and then a ridden horse speaks: a snort at an effort, a neigh every so often, never loud */
    if (ms.dir > 0 && ease >= 1 && h.v > 1) { ms.voiceT = (ms.voiceT == null ? 9 + Math.random() * 6 : ms.voiceT) - dt; if (ms.voiceT <= 0) { ms.voiceT = 14 + Math.random() * 16; if (h.v > 4 || Math.random() < .35) au('neigh', .55); else au('snort') } }
    /* the jump button: a hop over a fence or a crate, only from a moving horse */
    const jk = !!(K.Space || T.up || T.jump || T.reel);
    if (jk && !ms.jk && !h.jump && ease >= 1 && h.v > 1.1 && !brk && h.energy > .08) { const dur = clamp(1.3 - h.v * .035, .9, 1.2); h.jump = { t: 0, dur, amp: .36 + Math.min(.16, h.v * .02) }; h.energy = Math.max(0, h.energy - .03); au('snort'); S.emit('horse:jump', { id: h.id }) }
    ms.jk = jk;
    if (h.jump) { h.jump.t += dt; tv = Math.max(tv, Math.min(top, Math.max(h.v, 2.6))); if (h.jump.t >= h.jump.dur) { h.jump = null; h.landT = .35 } }
    h.braking = !!brk && h.v > .5; if (brk) tv = 0; h.tv = tv;
    const was = move(h, dt, !!brk);
    h.bob = h.jump ? h.jump.amp * Math.sin(Math.PI * clamp(h.jump.t / h.jump.dur, 0, 1)) : 0; if (h.landT > 0) h.landT -= dt;
    h.stopT = 0;
    /* energy, sweat, bond and riding experience */
    const use = Hs.energyUse(h.v, bond(h)); h.energy = clamp(h.energy - use * dt + (h.v < Hs.WALK ? .012 * dt * (1 + bond(h)) : 0), 0, 1); if (h.v > Hs.TROT) h.sweat = clamp(h.sweat + dt * .03, 0, 1);
    const dd = h.v * dt; const sx = sv(); const g = Hs.xpFor(dd, h.v); sx.xp += g; sx.km += dd; if (Hs.levelFor(sx.xp) > (Hs._lv || 0) && Hs._lv != null) { if (S.ui && S.ui.toast) S.ui.toast('Riding: ' + Hs.LEVELS[Hs.levelFor(sx.xp)] + ' — faster gallop'); au('levelUp') } Hs._lv = Hs.levelFor(sx.xp);
    sx.bond[h.id] = clamp((sx.bond[h.id] || 0) + dd * .00004, 0, 1);
    if (h.v > Hs.TROT - .2) { ms.tT = (ms.tT || 0) + dt; if (ms.tT > 2.5 && !ms.tE) { ms.tE = 1; S.emit('horse:trot') } } if (h.v > 5) { ms.gT = (ms.gT || 0) + dt; if (ms.gT > 3 && !ms.gE) { ms.gE = 1; S.emit('horse:gallop') } }                // quest events
    if (S.hud && S.hud.spend && h.v > Hs.TROT) S.hud.spend(.8 * dt);                // the rider tires slowly
    if (S.vit) { S.vit.rt.riding = true; if (h.v > Hs.TROT) S.vit.train('agi', dt * .25) }
    if (h.wantOff && h.v < .5 && ms.dir > 0) doDismount();
    if (!h.wantOff && h.energy <= .01 && h.v > Hs.TROT) { /* spent: it drops to a trot by itself (cap above) */ }
    animate(h, dt, h.braking);
    seatRider(a, h, ease, ms.side || 1, ms);
    const st = root.__st;                                                      // the camera swings in behind the horse as it moves, unless you are dragging it yourself
    if (st && ms.dir > 0 && ease >= 1) {
      if (ms._wy !== undefined && Math.abs(wrap(st.wyaw - ms._wy)) > .004) ms.manual = 2.4; ms.manual = Math.max(0, (ms.manual || 0) - dt);
      if (!ms.manual && h.v > .6) { st.wyaw = wrap(st.wyaw + wrap(h.yaw - st.wyaw) * Math.min(1, dt * (1.1 + h.v * .2))); if (st.wpitch !== undefined) st.wpitch += (.2 - st.wpitch) * Math.min(1, dt * .8) }
      ms._wy = st.wyaw;
    }
    au('gallop', h.v >= LOOP_V && !h.jump ? clamp((h.v - 3) / 3.4, .3, 1) : 0, (h.an.rate / .96) / LOOP_HZ);
    /* the player body follows the saddle so the camera, the collision probe and everything else read the right place */
    const q = a._seat; root.ODM.tst.setH([q[0], q[1] + .25, q[2]]);
    const arc = ms.t < 1 ? .24 * (1 - ms.t) : 0; cam(.6 + arc + clamp(h.v / 7, 0, 1) * .2, -.04 + arc * .3 + clamp(h.v / 7, 0, 1) * .05, dt);          // a touch wider while climbing on or off so the whole horse stays in frame          // close over-the-shoulder chase camera (v0.9.67c): the rider fills the lower third, the horizon and the land ahead fill the rest
  }

  /* ---------------- per-frame (called from game.js before the physics step) ---------------- */
  let acc = 0, spawned = false, last = 0;
  (function () { const d = root.document; if (!d || d.getElementById('hz-css')) return; const st = d.createElement('style'); st.id = 'hz-css';          // while riding, the action prompt is a small strip beside the buttons (like the reference), so the rider and horse stay clear in the frame
    st.textContent = 'body.hz-ride .sv-talk{left:auto!important;right:calc(var(--sv-safe-r,0px) + 25vw)!important;bottom:calc(var(--sv-safe-b,0px) + 3.5vh)!important;transform:none!important;min-height:0!important;padding:4px 16px 4px 6px!important;font-size:.82em;opacity:.82}body.hz-ride .sv-talk-k{width:clamp(20px,4.6vh,28px)!important;height:clamp(20px,4.6vh,28px)!important}'; d.head.appendChild(st); })();
  Hs.tick = function (dt, I) {
    dtLast = dt || .016; try { root.document.body.classList.toggle('hz-ride', !!mountState.on) } catch (e) { }
    if (!mountState.on && Hs._loop) { Hs._loop = false; au('gallop', 0) } if (mountState.on) { Hs._loop = true; if (!Hs._gl) { Hs._gl = 1; au('loadGait') } }
    if (!ready || !horses.length) return; try { rentTick(); } catch (e) { } dt = Math.min(.05, dt); const G = S.debug && S.debug.G; if (!G) return; const p = G.pos(); me = { x: p.x, z: p.z, sp: (I && I.sp) || 0 }; Hs._px = p.x; Hs._pz = p.z;
    const ms = mountState;
    for (const h of horses) {
      if (ms.on && ms.h === h) continue;
      const d = Math.hypot(h.x - p.x, h.z - p.z), far = d > 120 && h.mode !== 'come', hid = d > 150 && h.mode !== 'come'; h.a.hidden = hid; if (far) continue;
      if (d > 60 && h.mode !== 'come') { h._sk = (h._sk || 0) + 1; if (h._sk % 3) continue }
      idleAI(h, dt, me); const brk = h.tv === 0 && h.v > 1; move(h, dt, brk); animate(h, dt, brk); if (h.npc && h.npc.actor) { const a = h.npc.actor; seatRider(a, h, 1, 1); a.hidden = hid; a.speed = 0 }
      if (h.sweat > 0 && h.v < .3) h.sweat = Math.max(0, h.sweat - dt * .004); if (h.energy < 1 && h.v < Hs.WALK) h.energy = Math.min(1, h.energy + dt * (h.mode === 'graze' ? .02 : .006));
    }
    if (ms.on) playerTick(dt, I || {}); else if (Hs._relCam) { const pr = Hs._pre || [], tk = pr[0] === undefined ? 1 : pr[0], th = pr[1] === undefined ? .3 : pr[1]; cam(tk, th, dt); if (Math.abs(camK - tk) < .02 && Math.abs(camH - th) < .02) { Hs._relCam = false; root.__camK = pr[0]; root.__camH = pr[1] } }          // back to the on-foot lens (a teen's is closer) instead of a fixed one
    if (!ms.on) { const a = S.actors.player; if (a && a.ride) freeRider(a) }
  };

  /* ---------------- spawning ---------------- */
  const SPAWN = [{ lx: -8.5, lz: -2.2, yaw: 1.2 }, { lx: -5.5, lz: 2.0, yaw: 4.2 }, { lx: -8.0, lz: 5.8, yaw: 2.6 }, { lx: -14.5, lz: -1.4, yaw: .6 }, { lx: -11.6, lz: 3.4, yaw: 5.2 }];
  Hs.spawn = async function () {
    if (spawned) return; spawned = true; try { await load() } catch (e) { console.warn('[horse] load', e); spawned = false; return }
    const C = (S.farm && S.farm.C) || { x: -97, z: -255.5 }, v = sv(); SPAWN.forEach((s, i) => make({ id: 'h' + i, name: NAMES[i], x: C.x + s.lx, z: C.z + s.lz, yaw: s.yaw, r: 3.2 }));
    /* the scout: Jean of the Survey Corps on the Keep road */
    const road = Hs.PATROL, h = make({ id: 'scout', name: NAMES[5], x: road[0][0], z: road[0][1], yaw: Math.PI, r: 2, npc: { path: road, i: 1, wait: 2, fast: true } });
    const a = root.__actors.has('jean') ? root.__actors.add({ key: 'jean', kind: 'aot', x: h.x, z: h.z, yaw: h.yaw, scale: S.actors.scaleFor((root.__actors.bodyHeight && root.__actors.bodyHeight('jean')) || 1.75, .74), idle: 'J:idle', npcId: 'scout_jean', skipRe: /weapon|sword|quiver|bow|heixian|jianto|gongjian|xinhao|juren|wuqi/i }) : null;
    if (a) { h.npc.actor = a; a.ride = { yaw: h.yaw, ph: 0, v: 0, lean: 0, turn: 0, pull: 0, k: 1 }; seatRider(a, h, 1, 1) }
    Hs._lv = Hs.level(); Hs.applyOwned();
  };
  Hs.applyOwned = function () {                                              // bought horses carry their name, coat and tack, and are the only ones that can be ridden
    const o = sv().owned, rt = sv().rent; for (const h of horses) { const r = o[h.id]; h.rented = !r && !!rt && rt.id === h.id; h.owned = !!r || h.rented; if (r) { h.name = r.name || h.name; h.coat = r.coat; h.tack = r.tack; h.a.tintFn = coatFn(r.coat, r.tack); } else if (!h.npc) { h.a.tintFn = coatFn(NAMES[+h.id.slice(1)] || h.name); } }
  };
  Hs.buy = function (id) {
    const h = horses.find(x => x.id === id), I = S.items, price = Hs.PRICE[id]; if (!h || !I || !price || h.owned) return { ok: false, msg: 'Not for sale.' };
    if (I.coins() < price) return { ok: false, msg: 'You need ' + price + ' coins. You have ' + I.coins() + '.' };
    I.addCoins(-price); const o = sv().owned; o[id] = { name: h.name, coat: NAMES[+id.slice(1)], tack: 0, bought: Date.now() }; sv().active = id; Hs.applyOwned(); S.emit('horse:bought', { id }); au('snort'); return { ok: true, msg: h.name + ' is yours now.' };
  };
  Hs.rename = function (id, name) { const r = sv().owned[id]; name = String(name || '').replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 16); if (!r || !name) return false; r.name = name; Hs.applyOwned(); return true; };
  Hs.setCoat = function (id, coat, free) { const r = sv().owned[id], I = S.items; if (!r || !COATS.hasOwnProperty(coat) || r.coat === coat) return { ok: false, msg: 'Already that coat.' }; if (!free) { if (I.coins() < Hs.RECOAT_PRICE) return { ok: false, msg: 'A new coat costs ' + Hs.RECOAT_PRICE + ' coins.' }; I.addCoins(-Hs.RECOAT_PRICE); } r.coat = coat; Hs.applyOwned(); return { ok: true, msg: 'Done.' }; };
  Hs.setTack = function (id, i) { const r = sv().owned[id], I = S.items; if (!r || !Hs.TACKS[i] || (r.tack | 0) === i) return { ok: false, msg: 'Already fitted.' }; if (I.coins() < Hs.TACK_PRICE) return { ok: false, msg: 'New tack costs ' + Hs.TACK_PRICE + ' coins.' }; I.addCoins(-Hs.TACK_PRICE); r.tack = i; Hs.applyOwned(); return { ok: true, msg: 'Done.' }; };
  Hs.ownedList = () => horses.filter(h => h.owned);
  /* renting: ONE horse only, the cheapest and plainest of the stable, for coins by the block of riding time; when the time is up it leaves you and walks back to the stable */
  Hs.RENT_ID = Object.keys(Hs.PRICE).sort((a, b) => Hs.PRICE[a] - Hs.PRICE[b])[0];
  Hs.RENT = { coins: 25, secs: 360, max: 5 };                                  // 25 coins buy 6 minutes in the saddle, up to five blocks at once
  const clock = () => (S.state && S.state.playSec) || 0;
  Hs.rentLeft = () => { const r = sv().rent; return r ? Math.max(0, r.until - clock()) : 0; };
  Hs.rentable = () => { const h = horses.find(x => x.id === Hs.RENT_ID); return !!h && !h.npc && !sv().owned[h.id]; };
  Hs.rent = function (blocks) {
    const h = horses.find(x => x.id === Hs.RENT_ID), I = S.items, R = Hs.RENT; blocks = clamp(blocks | 0, 1, R.max); if (!h || !I) return { ok: false, msg: 'Nothing to rent.' };
    if (sv().owned[h.id]) return { ok: false, msg: 'That horse is already yours.' }; const cost = blocks * R.coins; if (I.coins() < cost) return { ok: false, msg: 'You need ' + cost + ' coins. You have ' + I.coins() + '.' };
    I.addCoins(-cost); const r = sv().rent, add = blocks * R.secs; sv().rent = { id: h.id, until: (r && r.id === h.id ? Math.max(r.until, clock()) : clock()) + add, warn: 0 };
    if (!Object.keys(sv().owned).length) sv().active = h.id; if (h.mode === 'home') { h.mode = 'idle'; h.modeT = 3; } Hs.applyOwned(); S.emit('horse:rented', { id: h.id, secs: add }); au('snort');
    return { ok: true, msg: h.name + ' is yours to ride for ' + Math.round(Hs.rentLeft() / 60) + ' minutes.' };
  };
  Hs.endRental = function () {
    const r = sv().rent; if (!r) return; const h = horses.find(x => x.id === r.id); sv().rent = null; if (sv().active === r.id && !sv().owned[r.id]) sv().active = null; Hs.applyOwned(); if (!h) return;
    const p = S.debug && S.debug.G && S.debug.G.pos(), d = p ? Math.hypot(h.x - p.x, h.z - p.z) : 999;
    if (d > 70 || h.a.hidden) { h.x = h.home.x; h.z = h.home.z; h.y = groundAt(h.x, h.z); h.v = 0; h.mode = 'idle'; h.modeT = 3; } else { h.mode = 'home'; h.homeT = 0; }
    if (S.ui && S.ui.toast) S.ui.toast('Your rental is over. ' + h.name + ' trots back to the stable.', 3600); S.emit('horse:rentend', { id: r.id });
  };
  function rentTick() {
    const r = sv().rent; if (!r) return; const left = r.until - clock(), h = horses.find(x => x.id === r.id);
    if (left <= 30 && !r.warn) { r.warn = 1; if (S.ui && S.ui.toast) S.ui.toast('Your rented horse is due back in about 30 seconds.', 3200); }
    if (left > 0) return; if (mountState.on && mountState.h === h) { if (!h.wantOff && !r.asked) { r.asked = 1; if (S.ui && S.ui.toast) S.ui.toast('Time is up: slow down and dismount.', 3000); Hs.dismount(); } return; } Hs.endRental();
  }
  /* call your horse from anywhere: a whistle, and it gallops to you (from out of sight if it is far away) */
  Hs.callHorse = function () {
    const ms = mountState; if (!ready || ms.on || root.__interior) return false; const G = S.debug && S.debug.G; if (!G) return false;
    const id = sv().active, h = horses.find(x => x.owned && x.id === id) || horses.find(x => x.owned); if (!h) { if (S.ui && S.ui.toast) S.ui.toast('You do not own a horse yet. The stable keeper at the farm sells them.', 3400); return false; }
    if (h.mode === 'come') return true; const p = G.pos(), d = Math.hypot(h.x - p.x, h.z - p.z); au('tack'); setTimeout(() => au('neigh', .55), 350);
    if (d > 70) { const base = (root.__st && root.__st.wyaw || 0) + Math.PI; let ok = false; for (let i = 0; i < 24 && !ok; i++) { const ang = base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .35, r = 48 - (i > 12 ? 14 : 0), nx = p.x + Math.sin(ang) * r, nz = p.z + Math.cos(ang) * r, gy = groundAt(nx, nz); if (gy > -1.0 && !(root.STORY.nav && S.nav && S.nav.free && !S.nav.free(nx, nz))) { h.x = nx; h.z = nz; h.y = gy; h.yaw = h.tgtYaw = ang + Math.PI; ok = true } } if (!ok) { h.x = p.x + 6; h.z = p.z + 6; h.y = groundAt(h.x, h.z) } h.v = 0; }
    h.a.hidden = false; h.mode = 'come'; h.comeT = 0; h.modeT = 99; if (S.ui && S.ui.toast) S.ui.toast(h.name + ' hears you and comes.', 2400); return true;
  };
  Hs.PATROL = [[6, -66, 4], [6, -96, 5], [6, -118, 3], [6, -96, 4]];
  Hs.clear = () => { for (const h of horses) { try { root.__actors.remove(h.a.id) } catch (e) { } if (h.npc && h.npc.actor) { try { root.__actors.remove(h.npc.actor.id) } catch (e) { } } } horses.length = 0; spawned = false; mountState.on = false; mountState.h = null; root.__mounted = false; root.__camK = undefined; root.__camH = undefined };
  Hs.ready = () => ready; Hs.state = () => ({ ready, n: horses.length, mounted: !!mountState.on, lv: Hs.level(), xp: sv().xp });
  root.__horse = Hs;
  if (typeof module !== 'undefined' && module.exports) module.exports = Hs;
})(typeof window !== 'undefined' ? window : globalThis);
