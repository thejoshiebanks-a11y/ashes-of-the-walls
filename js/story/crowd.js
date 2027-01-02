/* Ashes of the Walls — the civilian ecosystem (part 1: population, schedules, behaviour, social life, reactions, player interaction).
 *   data/story/crowd.json        identities, personalities, occupations, schedules, lines   (all content is data)
 *   data/story/crowd_sites.json  where things are in Shiganshina (planned from the real map by tools/npc/plan_sites.py)
 *   js/story/crowd_nav.js        pathfinding on the engine's own collision grid (not a second navigation system)
 *   js/story/crowd_fx.js         clips, props, held props, speech bubbles
 * One manager (C.update) simulates the whole roster in three tiers: near = full steering/animation/props, mid = light sim, far = abstract time-step. */
(function (root) {
  'use strict';
  const S = root.STORY = root.STORY || {}, C = S.crowd = S.crowd || {}, FX = C.fx || {}, Nav = S.nav || (typeof require !== 'undefined' ? require('./crowd_nav.js') : null);
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mul = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  let D = null, SI = null, R = [], T = 0, rng = Math.random;
  const R_ = () => rng();
  let bodiesReady = true;
  let WS = .4333;                                               // world metres per real metre for people: the player's teen (0.65 m) stands for a 1.5 m teenager, so every adult, child and stride is derived from him


  /* ================= pure: roster, schedule, state machine (unit-tested) ================= */
  /* the canon soldiers of the Eldian cast that walk the district as named people (models from the Atreyugam3r10 / AoTWA collections) */
  C.CANON = [{ key: 'npc_nanaba', name: 'Nanaba', g: 'f', h: 1.75, pers: 'stern' }, { key: 'npc_eld', name: 'Eld Gin', g: 'm', h: 1.82, pers: 'gruff' }];
  C.makeRoster = function (d, si, seed) {
    const r = mul(seed || 1), P = d.population, pick = a => a[Math.floor(r() * a.length)], out = [];
    const sp = si.spawn || [0, 0], order = si.homes.map((h, i) => i).sort((a, b) => Math.hypot(si.homes[a].x - sp[0], si.homes[a].z - sp[1]) - Math.hypot(si.homes[b].x - sp[0], si.homes[b].z - sp[1])).slice(0, 170);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const near = (list, x, z, k) => { const ix = list.map((q, i) => i).sort((a, b) => Math.hypot(list[a].x - x, list[a].z - z) - Math.hypot(list[b].x - x, list[b].z - z)); return ix[Math.floor(r() * Math.min(k, ix.length))]; };
    const adultOccs = Object.keys(d.occupations).filter(k => d.occupations[k].adult), wsum = adultOccs.reduce((s, k) => s + d.occupations[k].w, 0);
    const pickOcc = () => { let x = r() * wsum; for (const k of adultOccs) { x -= d.occupations[k].w; if (x <= 0) return k; } return 'civilian'; };
    let stallN = 0, guards = 0, hi = 0, fam = 0; const pn = Object.keys(d.personalities);
    const mk = (age, g, home, famId, sur, occ) => {
      const L = d.names; const o = d.occupations[occ];
      if (o.stall) { if (stallN >= si.stalls.length) occ = 'civilian'; else stallN++; }
      if (occ === 'guard') { if (guards >= 9 || g !== 'm') occ = 'civilian'; else guards++; }
      const oc = d.occupations[occ], hx = si.homes[home], pw = oc.personalities && oc.personalities.length ? oc.personalities : pn, pers = pick(pw);
      const h = age === 'child' ? 1.12 + r() * .26 : age === 'elder' ? (g === 'm' ? 1.57 : 1.46) + r() * .1 : (g === 'm' ? 1.64 : 1.52) + r() * .17;
      const n = { id: 'c' + out.length, name: pick(L[g]) + ' ' + sur, first: '', g, age, occ, pers, home, fam: famId, look: Math.floor(r() * 1e6), spd: .92 + r() * .16, h, night: r() < P.nightFraction,
        stall: occ === 'merchant' || occ === 'shopkeeper' ? stallN - 1 : -1, farm: near(si.farms, hx.x, hx.z, 2), shop: near(si.shops, hx.x, hx.z, 3), haul: near(si.hauls.map(q => ({ x: q.a[0], z: q.a[1] })), hx.x, hx.z, 4),
        tree: near(si.trees, hx.x, hx.z, 5), well: near(si.wells, hx.x, hx.z, 2), plz: near(si.plazas, hx.x, hx.z, 3), tbl: near(si.tables, hx.x, hx.z, 3), bnc: near(si.benches, hx.x, hx.z, 6), friends: [] };
      n.first = n.name.split(' ')[0]; out.push(n); return n;
    };
    while (out.length < P.roster) {
      const home = order[hi++ % order.length], fid = fam++, sur = pick(d.names.s), g1 = r() < .5 ? 'm' : 'f';
      mk('adult', g1, home, fid, sur, pickOcc()); if (r() < .55 && out.length < P.roster) mk('adult', g1 === 'm' ? 'f' : 'm', home, fid, sur, pickOcc());
      const kids = r() < .55 ? 1 + (r() < .4 ? 1 : 0) : 0; for (let k = 0; k < kids && out.length < P.roster; k++) mk('child', r() < .5 ? 'm' : 'f', home, fid, sur, 'child');   // the village children of the district stay (only the three at the Old Square were removed)
      if (r() < .2 && out.length < P.roster) mk('elder', r() < .5 ? 'm' : 'f', home, fid, sur, 'elder');
    }
    for (const n of out) { const pool = out.filter(o => o !== n && o.fam !== n.fam && o.plz === n.plz); for (let k = 0; k < 2 && pool.length; k++) { const f = pool.splice(Math.floor(r() * pool.length), 1)[0]; if (n.friends.indexOf(f.id) < 0) n.friends.push(f.id); if (f.friends.indexOf(n.id) < 0) f.friends.push(n.id); } }
    C.CANON.forEach((c, k) => {                                        // the named soldiers of the anime cast: each one is a real person of the district (same schedule, same speech), found by position in the roster so the choice is the same on every visit
      const pool = out.filter(n => n.age === 'adult' && n.g === c.g && !n.canon && n.stall < 0 && !(n.occ === 'merchant' || n.occ === 'shopkeeper')), pg = c.g === 'm' ? pool.filter(n => n.occ === 'guard') : [], from = pg.length > k % 2 ? pg : pool; if (!from.length) return;
      const n = from[Math.min(from.length - 1, Math.floor(from.length * (k + .5) / C.CANON.length))]; n.canon = c.key; n.name = c.name; n.first = c.name.split(' ')[0]; n.h = c.h;
    });
    return out;
  };
  C.actAt = function (d, n, h, alarm) {                                    // what the schedule says this person does at hour h
    h = ((h % 24) + 24) % 24; const o = d.occupations[n.occ]; let a = 'home';
    for (const s of o.sched) if (h >= s[0] && h < s[1]) { a = s[2]; break; }
    if (alarm && n.occ !== 'guard') return 'home';
    if (a === 'home' && n.night && (h >= 20.5 || h < 4.5) && n.age !== 'child') return 'stroll';
    return a;
  };
  /* behaviour state machine: a state may only be entered from the states listed; 'following_schedule' is the hub the planner passes through */
  const ST = C.STATES = ['idle', 'walking', 'running', 'working', 'talking', 'shopping', 'sitting', 'eating', 'carrying', 'interacting', 'returning_home', 'reacting', 'following_schedule'];
  const mv = ['idle', 'walking', 'running', 'working', 'talking', 'shopping', 'sitting', 'eating', 'carrying', 'interacting', 'returning_home', 'following_schedule'];
  const LINK = C.LINKS = { following_schedule: ST.slice(), idle: mv.concat('reacting'), walking: mv.concat('reacting'), running: mv.concat('reacting'), working: mv.concat('reacting'), talking: mv.concat('reacting'), shopping: mv.concat('reacting'), sitting: ['idle', 'talking', 'eating', 'following_schedule', 'reacting', 'interacting', 'walking'], eating: ['sitting', 'idle', 'talking', 'following_schedule', 'reacting'], carrying: mv.concat('reacting'), interacting: mv.concat('reacting'), returning_home: mv.concat('reacting'), reacting: ['following_schedule', 'running', 'returning_home', 'idle', 'walking', 'reacting'] };
  C.canGo = (a, b) => a === b || (LINK[a] || []).indexOf(b) >= 0;
  const setState = (n, s) => { if (n.state === s) return; if (C.canGo(n.state, s)) n.state = s; else { n.state = 'following_schedule'; if (C.canGo('following_schedule', s)) n.state = s; } };

  /* ================= runtime ================= */
  const ACTS = {}, Q = [], seats = [], placed = [], pool = {}, solids = []; let tier = 'mid', cap = 20, capMax = 20, ema = 1 / 60, lastSlow = -9, lastSoc = -9, px = 0, pz = 0, alarmUntil = 0, ctx = { hour: 8 }, pp = [0, 0], once_ = {};
  const hour = () => root.ODM && typeof root.ODM.hour === 'number' ? root.ODM.hour : 8;
  const clipLen = n => FX.clipLen ? FX.clipLen(n) : 1, clipInfo = n => FX.clip ? FX.clip(n) : null;
  const cv = n => { const c = clipInfo(n); return c && c.v > .1 ? c.v : 1; };
  const gh = (x, z) => root.__world ? root.__world.gh(x, z) : 0;
  const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const pers = n => D.personalities[n.pers] || D.personalities.kind;
  const rr = (a, b) => a + R_() * (b - a), pickR = a => a[Math.floor(R_() * a.length)];
  const nameOfPlayer = () => (S.state && S.state.player && S.state.player.name) || 'traveller';
  const save = () => { const s = S.state; return s.crowd = s.crowd || { met: {}, bought: {}, seen: 0 }; };

  /* ---- task helpers: a script is a list of {k:'go'|'do'|'sit'|'talk'|'fn'} ---- */
  const go = (n, x, z, o) => n.q.push(Object.assign({ k: 'go', x, z }, o));
  const doit = (n, clip, t, o) => n.q.push(Object.assign({ k: 'do', clip, t }, o));
  const fn = (n, f) => n.q.push({ k: 'fn', f });
  const idleOf = n => n.idl || (n.idl = n.age === 'child' ? 'N:idle' : (n.pers === 'stern' || n.pers === 'gruff') ? 'N:arms_folded' : n.pers === 'cheerful' || n.pers === 'curious' ? 'N:relaxed' : 'N:idle');
  const talkOf = n => n.age === 'child' ? 'N:kin_talk' : 'N:talk';
  const walkOf = n => n.wk || (n.wk = n.age === 'child' || n.pers === 'cheerful' || n.pers === 'curious' ? 'N:kin_walk' : (n.pers === 'stern' || n.occ === 'guard' || n.occ === 'merchant' || n.occ === 'shopkeeper') ? 'N:walk_formal' : 'N:walk');
  const walkV = n => WS * 1.07 * n.spd * pers(n).speed * (n.h / 1.7) * (n.age === 'elder' ? .85 : 1);          // the walk clip's own natural pace (0.955 m/s for a 1.7 m body) scaled with the person, so a stride is never played faster or slower than its legs can cover
  const runV = n => WS * (n.age === 'child' ? 3.1 : 3.6) * n.spd * Math.pow(n.h / 1.7, .6);
  const TWO = { Crate_Wooden: 1, Barrel: 1, FarmCrate_Carrot: 1, FarmCrate_Empty: 1, FarmCrate_Apple: 1 };
  function setCarry(n, name) { n.carry = name || null; syncHold(n); }
  function syncHold(n) {
    if (!n.actor) return; if (n.hh && (!n.carry || n.hh.name !== n.carry)) { FX.drop(n.actor, n.hh); n.hh = null; }
    if (n.carry && !n.hh) n.hh = FX.hold(n.actor, n.carry, { scale: n.age === 'child' ? .8 : 1 });
  }
  function clearQ(n, keepCarry) {
    n.q.length = 0; n.path = null; n.plan = null; n.stuck = 0; if (n.seat) { n.seat.taken = null; n.seat = null; } leaveGroup(n); if (n._gp) { FX.release(n._gp); n._gp = null; if (keepCarry && n._cname) n.carry = n._cname; n._cname = null; } if (!keepCarry) setCarry(n, null); n.chat = null;
  }
  const say = (n, text, ms) => { if (!n.actor || !FX.say) return; if (n.d > 20) return; FX.say(n, text, ms); };

  /* ---- sites -> seats, placed props, solids ---- */
  function build() {
    seats.length = 0; placed.length = 0; Nav.rebuildPending = false;
    const P = (name, x, z, yaw, o) => { const p = Object.assign({ n: name, x, z, yaw, y: gh(x, z), s: 1 }, o || {}); p.s *= WS; if (p.sol) p.sol = p.sol.map(q => [q[0] * WS, (q[1] || 0) * WS]); if (p.sr) p.sr *= WS; placed.push(p); return p; };
    const dirs = yaw => ({ F: [Math.sin(yaw) * WS, Math.cos(yaw) * WS], Rt: [Math.cos(yaw) * WS, -Math.sin(yaw) * WS] });   // every offset below is written in real metres and shrunk to the people's world scale here
    SI.benches.forEach((b, i) => { const { F, Rt } = dirs(b.yaw); P('Bench', b.x, b.z, b.yaw, { sol: [[-.9, 0], [0, 0], [.9, 0]], sr: .32 }); for (const o of [-.5, .5]) seats.push({ kind: 'bench', site: i, x: b.x + Rt[0] * o - F[0] * .02, z: b.z + Rt[1] * o - F[1] * .02, yaw: b.yaw, ax: b.x + Rt[0] * o + F[0] * 1.05, az: b.z + Rt[1] * o + F[1] * 1.05, taken: null }); });
    SI.tables.forEach((t, i) => { const { F, Rt } = dirs(t.yaw); P('Table_Large', t.x, t.z, t.yaw, { sol: [[-.9, 0], [0, 0], [.9, 0]], sr: .5 });
      for (const sx of [-.7, .7]) for (const sf of [-1, 1]) { const sx_ = t.x + Rt[0] * sx + F[0] * sf * .95, sz_ = t.z + Rt[1] * sx + F[1] * sf * .95; P('Stool', sx_, sz_, 0, { sol: [[0, 0]], sr: .22 }); seats.push({ kind: 'table', site: i, x: sx_, z: sz_, yaw: t.yaw + (sf > 0 ? Math.PI : 0), ax: sx_ + F[0] * sf * .75, az: sz_ + F[1] * sf * .75, taken: null }); }
      P('Mug', t.x + Rt[0] * -.5, t.z + Rt[1] * -.5, 0, { y: gh(t.x, t.z) + .81 * WS }); P('Pot_1', t.x + Rt[0] * .4, t.z + Rt[1] * .4, 0, { y: gh(t.x, t.z) + .81 * WS }); });
    SI.shops.forEach((s, i) => { const { F, Rt } = dirs(s.yaw); s.F = F; s.Rt = Rt; P('Workbench', s.x, s.z, s.yaw, { sol: [[-.6, 0], [.6, 0]], sr: .5 }); P('Anvil', s.x + Rt[0] * 1.8, s.z + Rt[1] * 1.8, s.yaw, { sol: [[0, 0]], sr: .35 }); P('Whetstone', s.x - Rt[0] * 1.9, s.z - Rt[1] * 1.9, s.yaw + 1, { sol: [[0, 0]], sr: .45 }); s.stand = [s.x + F[0] * .95, s.z + F[1] * .95]; s.astand = [s.x + Rt[0] * 1.8 + F[0] * .8, s.z + Rt[1] * 1.8 + F[1] * .8]; });
    SI.farms.forEach((f, i) => { const { F, Rt } = dirs(f.yaw); f.crate = P('FarmCrate_Empty', f.x + Rt[0] * 2.1, f.z + Rt[1] * 2.1, f.yaw, { sol: [[0, 0]], sr: .4 }); f.plants = []; f.n = 0;
      for (let ix = -1; ix <= 1; ix++) for (let iz = 0; iz <= 1; iz++) { const x = f.x + Rt[0] * ix * .8 + F[0] * (iz ? .55 : -.55), z = f.z + Rt[1] * ix * .8 + F[1] * (iz ? .55 : -.55); const pl = P('Carrot', x, z, rr(0, TAU), { y: gh(x, z) + .1, vis: 0 }); pl.stage = 0; pl.ready = 0; pl.stand = [x + F[0] * (iz ? -.9 : .9) * 0 + (iz ? F[0] : -F[0]) * .75, z + (iz ? F[1] : -F[1]) * .75]; pl.look = [x, z]; f.plants.push(pl); }
      f.stand = [f.x + Rt[0] * 2.1 + F[0] * .8, f.z + Rt[1] * 2.1 + F[1] * .8]; });
    SI.hauls.forEach((h, i) => { for (const e of ['a', 'b']) { const [x, z] = h[e]; h['s' + e] = []; for (let k = 0; k < 3; k++) { const p = P('Crate_Wooden', x + ((k % 2) * .95 - .4) * WS, z + (k >> 1) * .95 * WS, rr(-.15, .15), { sol: [[0, 0]], sr: .5, s: .85, vis: k < 2 ? 1 : 0 }); h['s' + e].push(p); } P('Barrel', x - 1.1 * WS, z + .2 * WS, rr(0, TAU), { sol: [[0, 0]], sr: .35 }); } });
    SI.wells.forEach(w => { P('Bucket_Wooden_1', w.x + .8 * WS, w.z - .3 * WS, rr(0, 6), {}); });
    for (const p of placed) if (p.sol) for (const o of p.sol) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); Nav.blockDisk(p.x + c * o[0] + s * (o[1] || 0), p.z - s * o[0] + c * (o[1] || 0), Math.max(.25, p.sr * .8), true); }
    Nav.rebuild();
  }
  function showPlaced() {
    for (const p of placed) {
      const d = Math.hypot(p.x - px, p.z - pz), want = d < (tier === 'low' ? 55 : 75) && p.vis !== 0, has = !!p.a;
      if (has && p._sc !== p.sc) { p._sc = p.sc; FX.place(p.a, p.x, p.y, p.z, p.yaw, p.s * (p.sc || 1)); }
      if (want && !has && FX.prop) { p.a = FX.prop(p.n); if (p.a) FX.place(p.a, p.x, p.y, p.z, p.yaw, p.s * (p.sc || 1)); }
      else if (!want && has && d > 85 || (p.vis === 0 && has)) { FX.release(p.a); p.a = null; }
    }
  }
  const solidList = () => { solids.length = 0; for (const p of placed) if (p.sol && Math.hypot(p.x - px, p.z - pz) < 16) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); for (const o of p.sol) solids.push({ x: p.x + c * o[0], z: p.z - s * o[0], r: p.sr, y1: p.y + .9 }); } for (const n of R) if (n.actor && n.d < 10 && !n.inside) solids.push({ x: n.x, z: n.z, r: Math.max(.1, .3 * WS), y1: (n.actor.gy || 0) + n.h * .9 }); root.__solids = solids; };

  /* ---- seats ---- */
  function takeSeat(n, kind) {
    let best = null, bd = 1e9; const ref = kind === 'table' ? SI.tables[n.tbl] : SI.benches[n.bnc];
    for (const s of seats) { if (s.kind !== kind || s.taken) continue; const d = Math.hypot(s.x - n.x, s.z - n.z) + R_() * 8; if (d < bd && Math.hypot(s.x - n.x, s.z - n.z) < 160) { bd = d; best = s; } }
    if (best) { best.taken = n.id; n.seat = best; } return best;
  }

  /* ================= activities: each one appends a short script (one cycle of the routine) ================= */
  const door = n => SI.homes[n.home].d;
  /* ---- going indoors: nobody lingers in the open road. A person with nothing to do walks to a house or shop door, goes in, and comes back out after a while to carry on with their day. ---- */
  let doorGrid = null; const GC = 40;
  function buildGrid() { doorGrid = new Map(); SI.homes.forEach((h, i) => { const k = Math.floor(h.d[0] / GC) + ',' + Math.floor(h.d[1] / GC); (doorGrid.get(k) || doorGrid.set(k, []).get(k)).push(i); }); }
  function doorsNear(x, z, lo, hi) {
    if (!doorGrid) buildGrid(); const out = [], c0 = Math.floor((x - hi) / GC), c1 = Math.floor((x + hi) / GC), r0 = Math.floor((z - hi) / GC), r1 = Math.floor((z + hi) / GC);
    for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) { const l = doorGrid.get(i + ',' + j); if (!l) continue; for (const k of l) { const h = SI.homes[k], d = Math.hypot(h.d[0] - x, h.d[1] - z); if (d >= lo && d <= hi) out.push(h); } }
    return out;
  }
  function nearDoor(n, lo, hi) { const l = doorsNear(n.x, n.z, lo, hi); return l.length ? l[Math.floor(R_() * l.length)] : null; }
  function visitDoor(n, h) { go(n, h.d[0], h.d[1], { home: true }); fn(n, () => { n.inside = true; n.v = 0; n.visit = T + rr(25, 80); n.vd = h.d; setCarry(n, null); despawn(n); }); }
  ACTS.home = n => { const d = door(n); go(n, d[0], d[1], { home: true }); fn(n, () => { n.inside = true; n.v = 0; setCarry(n, null); despawn(n); }); };
  ACTS.stall = n => { const st = SI.stalls[n.stall]; if (!st) return ACTS.plaza(n); go(n, st.m[0], st.m[1]); const face = st.c;
    doit(n, idleOf(n), rr(8, 16), { s: 'working', face, shout: 'stall', stall: n.stall }); if (R_() < .5) doit(n, 'N:interact', 2, { s: 'working', face }); if (R_() < .3) doit(n, 'N:pick_up', .9, { s: 'working', face }); };
  ACTS.eat = n => { const s = takeSeat(n, 'table') || takeSeat(n, 'bench'); if (!s) return ACTS.plaza(n); go(n, s.ax, s.az, { exact: 1 }); n.q.push({ k: 'sit', seat: s, t: rr(22, 40), eat: 1, get: 'Mug', social: 1 }); };
  ACTS.bench = n => { const s = takeSeat(n, 'bench') || takeSeat(n, 'table'); if (!s) return ACTS.stroll(n); go(n, s.ax, s.az, { exact: 1 }); n.q.push({ k: 'sit', seat: s, t: rr(35, 80), social: 1, clip: R_() < .3 ? 'N:sit2' : 'N:sit' }); };
  ACTS.plaza = n => { const p = SI.plazas[n.plz]; for (let k = 0; k < 2; k++) { const a = rr(0, TAU), r = rr(2, p.r * .65), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; const q = Nav.nearest(x, z, 6); if (!q) continue; go(n, q[0], q[1]); doit(n, idleOf(n), rr(6, 14), { s: 'idle', social: 1, face: [p.x, p.z] }); } if (R_() < .35) { const h = nearDoor(n, 6, 70); if (h) visitDoor(n, h); } };
  ACTS.stroll = n => {                                           // a walk with somewhere to go: usually in through a door (and out again later), never standing about in the road
    if (R_() < .7) { const h = nearDoor(n, 6, 70); if (h) { visitDoor(n, h); return; } }
    const L = R_() < .4 ? SI.benches : R_() < .5 ? SI.plazas : SI.shops, s = pickR(L); const a = rr(0, TAU), x = s.x + Math.cos(a) * 2.5, z = s.z + Math.sin(a) * 2.5, q = Nav.nearest(x, z, 6); if (!q) return; go(n, q[0], q[1]); doit(n, idleOf(n), rr(1.5, 3.5), { s: 'idle', social: 1 });
    if (R_() < .3 && n.age !== 'child') doit(n, 'N:crouch', 0, { t: 0 });
  };
  ACTS.farm = n => {
    const f = SI.farms[n.farm]; if (!f) return ACTS.stroll(n); let best = null;
    for (const pl of f.plants) { if (pl.busy) continue; const want = pl.stage === 0 ? 1 : pl.stage === 1 ? 2 : (pl.stage === 2 && T >= pl.ready) ? 3 : 0; if (want && (!best || R_() < .5)) best = [pl, want]; }
    if (!best) { go(n, f.stand[0], f.stand[1]); doit(n, 'N:idle', rr(4, 8), { s: 'idle', face: [f.x, f.z] }); return; }
    const [pl, w] = best; pl.busy = n.id; go(n, pl.stand[0], pl.stand[1]);
    if (w === 1) doit(n, 'N:plant', 3.2, { s: 'working', face: pl.look, fn: () => { pl.stage = 1; pl.vis = 1; pl.sc = .45; pl.busy = null; } });
    if (w === 2) { fn(n, () => setCarry(n, 'Bucket_Wooden_1')); doit(n, 'N:water', 3.8, { s: 'working', face: pl.look, fn: () => { pl.stage = 2; pl.sc = .7; pl.ready = T + 150; pl.busy = null; } }); fn(n, () => setCarry(n, null)); }
    if (w === 3) { doit(n, 'N:harvest', 2.6, { s: 'working', face: pl.look, fn: () => { pl.stage = 0; pl.vis = 0; pl.busy = null; setCarry(n, 'Carrot'); } }); go(n, f.stand[0], f.stand[1]); doit(n, 'N:pick_up', .9, { s: 'working', face: [f.crate.x, f.crate.z], fn: () => { setCarry(n, null); f.n++; if (f.n > 0) f.crate.n = 'FarmCrate_Carrot'; if (f.crate.a) { FX.release(f.crate.a); f.crate.a = null; } } }); }
  };
  ACTS.craft = n => { const s = SI.shops[n.shop]; if (!s) return ACTS.stroll(n); go(n, s.stand[0], s.stand[1]); doit(n, 'N:repair', rr(7, 12), { s: 'working', face: [s.x, s.z] });
    if (R_() < .6) { go(n, s.astand[0], s.astand[1]); doit(n, 'N:interact', 3, { s: 'working', face: [s.x + s.Rt[0] * 1.8, s.z + s.Rt[1] * 1.8] }); } };
  ACTS.haul = n => { const h = SI.hauls[n.haul]; if (!h) return ACTS.stroll(n); const to = n.hauled ? 'a' : 'b', fr = n.hauled ? 'b' : 'a', A = h[fr], B = h[to], An = h[fr + 'n'], Bn = h[to + 'n'];
    if (!n.carry) { go(n, An[0], An[1]); doit(n, 'N:pick_up', .9, { s: 'working', face: A, fn: () => { const st = h['s' + fr].filter(p => p.vis !== 0); if (st.length) { st[st.length - 1].vis = 0; setCarry(n, 'Crate_Wooden'); } else setCarry(n, 'Crate_Wooden'); } }); }
    else { go(n, Bn[0], Bn[1]); doit(n, 'N:pick_up', .9, { s: 'working', face: B, fn: () => { setCarry(n, null); const st = h['s' + to].find(p => p.vis === 0); if (st) st.vis = 1; n.hauled = !n.hauled; } }); } };
  ACTS.chop = n => { const t = SI.trees[n.tree]; if (!t) return ACTS.stroll(n); go(n, t.n[0], t.n[1]); fn(n, () => setCarry(n, 'Axe_Bronze')); doit(n, 'N:chop', rr(7, 12), { s: 'working', face: [t.x, t.z] }); fn(n, () => setCarry(n, null)); doit(n, idleOf(n), rr(3, 6), { s: 'idle', face: [t.x, t.z] }); };
  ACTS.housework = n => { const w = SI.wells[n.well], d = door(n); if (!w) return ACTS.stroll(n); go(n, w.n[0], w.n[1]); fn(n, () => setCarry(n, 'Bucket_Wooden_1')); doit(n, 'N:water', 3.5, { s: 'working', face: [w.x, w.z] }); go(n, d[0], d[1]); doit(n, 'N:interact', 2, { s: 'working', face: [SI.homes[n.home].x, SI.homes[n.home].z] }); fn(n, () => setCarry(n, null)); };
  ACTS.shop = n => {
    let best = -1, bd = 1e9; SI.stalls.forEach((s, i) => { const d = Math.hypot(s.cn[0] - n.x, s.cn[1] - n.z) + R_() * 40; if (d < bd) { bd = d; best = i; } }); const st = SI.stalls[best]; if (!st) return ACTS.stroll(n);
    go(n, st.cn[0], st.cn[1]); n.q.push({ k: 'fn', f: () => { const m = R.find(o => o.stall === best && !o.inside && o.act === 'stall'); if (!m) return; m.q.unshift({ k: 'do', clip: 'N:interact2', t: 2.2, s: 'working', face: [n.x, n.z] }); if (m.actor) { const l = D.lines.stall[Math.floor(R_() * D.lines.stall.length)]; say(m, l.replace('{goods}', (D.occupations[m.occ].goods || ['goods'])[Math.floor(R_() * 8) % (D.occupations[m.occ].goods || ['goods']).length])); } } });
    doit(n, talkOf(n), rr(3, 5), { s: 'shopping', face: st.m }); doit(n, 'N:interact', 2, { s: 'shopping', face: st.m, fn: () => { setCarry(n, 'Bag'); save().bought._npc = (save().bought._npc || 0) + 1; } }); doit(n, idleOf(n), rr(2, 4), { s: 'shopping' });
  };
  ACTS.play = n => {
    const p = SI.plazas[n.plz], mate = R.find(o => o !== n && o.age === 'child' && !o.inside && o.act === 'play' && o.plz === n.plz && near(o, n) < 25);
    if (mate && R_() < .5) { n.q.push({ k: 'chase', who: mate, t: rr(10, 16) }); return; }
    const a = rr(0, TAU), r = rr(2, p.r * .7), q = Nav.nearest(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 6); if (!q) return;
    go(n, q[0], q[1], { run: R_() < .6 }); doit(n, R_() < .5 ? 'N:kin_dance' : 'N:kin_crouch', rr(2, 5), { s: 'idle', social: 1 });
  };
  const patrol = (n, loop) => { const L = SI.patrol[loop] || SI.patrol[0], night = hour() >= 19.5 || hour() < 5.5; if (n.wi === undefined) n.wi = Math.floor(R_() * L.length); n.wi = (n.wi + 1) % L.length; const w = L[n.wi];
    if (night && n.carry !== 'Torch_Metal') fn(n, () => setCarry(n, 'Torch_Metal')); if (!night && n.carry) fn(n, () => setCarry(n, null)); go(n, w[0], w[1]); doit(n, night ? 'N:torch_idle' : 'N:guard_idle', rr(3, 7), { s: 'working', social: 1 }); };
  ACTS.patrol = n => patrol(n, 0); ACTS.patrol2 = n => patrol(n, 1);

  /* ================= task runner ================= */
  function plan(n) {
    const a = C.actNow(n); if (n.act !== a) { n.act = a; if (a !== 'home') n.inside = false; } const f = ACTS[a] || ACTS.stroll;
    setState(n, 'following_schedule'); f(n); if (!n.q.length) doit(n, idleOf(n), rr(2, 4), { s: 'idle' });
  }
  C.actNow = n => C.actAt(D, n, ctx.hour, T < alarmUntil);
  function stepN(n, dt) {
    if (n.cool > 0) { n.cool -= dt; n.v = 0; n.clip = idleOf(n); n.rate = 1; n.once = false; return; }
    let t = n.q[0]; if (!t) { plan(n); t = n.q[0]; if (!t) return; }
    switch (t.k) {
      case 'fn': n.q.shift(); t.f(n); break;
      case 'go': goStep(n, t, dt); break;
      case 'do': doStep(n, t, dt); break;
      case 'sit': sitStep(n, t, dt); break;
      case 'talk': talkStep(n, t, dt); break;
      case 'chase': chaseStep(n, t, dt); break;
      default: n.q.shift();
    }
  }
  function locoClip(n) {
    const v = n.vm ? Math.min(n.v, n.ve) : n.v; n.once = false; if (v < .12) { n.clip = idleOf(n); n.rate = 1; return; } const kid = n.age === 'child', s = n.h / 1.7 * WS, cl = c => { n.clip = c; n.rate = clamp(v / (cv(c) * s), .18, 1.7); };        // no floor near .55: a slow start must play a slow step, else the body slides over the ground
    if (n.carry && TWO[n.carry]) return cl(kid ? 'N:kin_carry' : 'N:carry_walk'); if (v <= 2.1 * WS) return cl(walkOf(n)); if (v <= 3.3 * WS) return cl(kid ? 'N:kin_jog' : 'N:jog'); cl(kid ? 'N:kin_run' : 'N:sprint');
  }
  function request(n, x, z) { n.plan = Nav.Plan(n.x, n.z, x, z); n.path = null; Q.push(n); }
  function goStep(n, t, dt) {
    if (!t.on) {
      t.on = 1; const dg = Math.hypot(t.x - n.x, t.z - n.z);
      if (dg < .5) { n.q.shift(); return; }
      if (!n.actor && n.d > D.population.sim.mid * 1.15 && Math.hypot(t.x - px, t.z - pz) > D.population.sim.mid * 1.15) { n.x = t.x; n.z = t.z; n.q.shift(); return; }     // commuters far from the player simply arrive (nobody can see it)
      n.pi = 0; if (dg < 3.5 || Nav.los(n.x, n.z, t.x, t.z)) n.path = [[t.x, t.z]]; else request(n, t.x, t.z);
    }
    if (!n.path) { n.v = Math.max(0, n.v - 6 * dt); locoClip(n); if (n.plan && n.plan.done) { if (n.plan.fail || !n.plan.path) { n.plan = null; clearQ(n); n.cool = 3; } else { n.path = n.plan.path; n.pi = 0; n.plan = null; } } return; }
    setState(n, t.home ? 'returning_home' : t.run ? 'running' : (n.carry ? 'carrying' : 'walking'));
    const w = n.path[n.pi]; if (!w) { n.q.shift(); n.path = null; n.v = 0; return; } const last = n.pi === n.path.length - 1; let dx = w[0] - n.x, dz = w[1] - n.z, d = Math.hypot(dx, dz);
    if (d < (last ? .15 : .45)) { n.pi++; if (n.pi >= n.path.length) { n.q.shift(); n.path = null; n.v = 0; return; } return; }
    let ux = dx / d, uz = dz / d, slow = 1; if (n.actor) { const a = avoid(n, ux, uz); ux = a[0]; uz = a[1]; slow = a[2]; }
    const tv = (t.run ? runV(n) : walkV(n)) * (TWO[n.carry] ? .66 : 1) * slow * (last ? clamp(d / 1.2, .35, 1) : 1);
    if (n.v < .3 * tv && tv > 0) n.v = .3 * tv; n.v += clamp(tv - n.v, -5 * dt, 3.4 * dt); const st = Math.min(d, n.v * dt); let nx = n.x + ux * st, nz = n.z + uz * st;
    if (n.actor) { const q = Nav.slide(n.x, n.z, nx, nz); if (q[0] === n.x && q[1] === n.z && st > .004) n.stuck = (n.stuck || 0) + dt; else n.stuck = 0; nx = q[0]; nz = q[1]; if (n.stuck > 2.2) { n.stuck = 0; n.fails = (n.fails || 0) + 1; if (n.fails > 2) { n.fails = 0; clearQ(n, true); n.cool = 2; return; } request(n, t.x, t.z); return; } }
    if (n.v > .15) n.yaw += Nav.angDiff(n.yaw, Math.atan2(ux, uz)) * Math.min(1, dt * 7); const ox = n.x, oz = n.z; n.x = nx; n.z = nz;
    n.ve = (n.ve || 0) + (Math.hypot(nx - ox, nz - oz) / Math.max(dt, 1e-3) - (n.ve || 0)) * Math.min(1, dt * 12); n.vm = 1; locoClip(n); n.vm = 0;      // the legs follow the ground that was REALLY covered this frame (a person pressed against a wall or a queue stops stepping)
  }
  function avoid(n, ux, uz) {                                      // separation + keep-right + queueing, against the other near people and the player
    let sx = 0, sz = 0, slow = 1;
    const test = (ox, oz, ov) => { const dx = (ox - n.x) / WS, dz = (oz - n.z) / WS, d = Math.hypot(dx, dz); if (d > 1.5 || d < .01) return; const al = (dx * ux + dz * uz) / d; if (d < 1.0) { sx -= dx / d * (1 - d) * 1.3; sz -= dz / d * (1 - d) * 1.3; } if (al > .35) { const pr = Math.abs(dx * -uz + dz * ux); if (pr < .75) { slow = Math.min(slow, clamp((d - .55) / .85, .25, 1)); sx += uz * .55; sz -= ux * .55; } } };
    for (const o of R) if (o !== n && o.actor && !o.inside) test(o.x, o.z); test(pp[0], pp[1]);
    ux += sx; uz += sz; const l = Math.hypot(ux, uz) || 1; return [ux / l, uz / l, slow];
  }
  /* heads: whoever is in a conversation looks at the face of the person they are talking with (the speaker, or in turn each listener); someone you stop to talk to looks at yours */
  const headY = x => x && x._hy != null ? x._hy : (x && x.gy || 0) + ((x && x.scale) || .4) * 1.7 * .93;
  function headGaze(n, a) {
    if (a._dlg) return; let pt = null;
    if (n.grp && n.state === 'talking' && n.grp.m.length > 1) { const g = n.grp, sp = g.m[g.sp], me = g.m.indexOf(n); let tg = sp && sp !== n ? sp : g.m[(me + 1 + (Math.floor(T / 3.5) % (g.m.length - 1))) % g.m.length]; if (tg && tg !== n) pt = [tg.x, tg.actor ? headY(tg.actor) : headY(a), tg.z] }
    else if (n.state === 'interacting' && n.q[0] && n.q[0].face && Math.hypot(n.q[0].face[0] - px, n.q[0].face[1] - pz) < 3) { const P = S.actors && S.actors.player; pt = [px, P ? headY(P) : headY(a), pz] }
    if (pt) { a.lookPt = pt; n._lk = true } else if (n._lk) { a.lookPt = null; n._lk = false }
  }
  function faceTo(n, f, dt) { if (!f) return; const fx = f.length === 2 ? f[0] : f[0], fz = f[1]; n.yaw += Nav.angDiff(n.yaw, Math.atan2(fx - n.x, fz - n.z)) * Math.min(1, dt * 5); }
  /* someone who is carrying something puts it down on the ground beside their feet before they talk to you, and picks it up again when you are done */
  function putDown(n) {
    const name = n.carry; if (!name || !n.actor || !FX.prop) return; n._cname = name; setCarry(n, null);
    const g = FX.GRIP[name], p = FX.prop(name); if (!p || !g) { n._cname = null; return; }
    const kw = (n.h / 1.7) * (FX.WS || 1), s = (g.s || 1) * (n.age === 'child' ? .8 : 1) * kw, sy = Math.sin(n.yaw), cy = Math.cos(n.yaw), off = (FX.size(name)[0] * s * .5 + .32 * kw), x = n.x - cy * off, z = n.z + sy * off;
    FX.place(p, x, (root.__world && root.__world.gh ? root.__world.gh(x, z) : 0), z, n.yaw, s); n._gp = p;
  }
  function pickUp(n) { if (n._gp) { FX.release(n._gp); n._gp = null; } if (n._cname) { const c = n._cname; n._cname = null; setCarry(n, c); } }
  function doStep(n, t, dt) {
    if (!t.on) { t.on = 1; t.T = 0; n.v = 0; n.path = null; if (t.get) setCarry(n, t.get); t.ph = (t.drop && n.carry && n.actor && !n._gp) ? 'down' : 0; t.pT = 0; }
    setState(n, t.s || 'working'); n.v = Math.max(0, n.v - 8 * dt); faceTo(n, t.face, dt);
    /* putting a thing down / picking it up is played, not teleported: they bend with the real pick-up clip and the load leaves (or joins) the hand at the bottom of the bend */
    if (t.ph === 'down' || t.ph === 'up') {
      const pc = n.age === 'child' && clipInfo('N:kin_pickup') ? 'N:kin_pickup' : 'N:pick_up', L = Math.max(.5, clipLen(pc)), mid = L * .5;
      n.clip = pc; n.once = true; n.rate = 1; n.ct = Math.min(t.pT, L); n.free = false; const was = t.pT; t.pT += dt;
      if (was < mid && t.pT >= mid) { if (t.ph === 'down') putDown(n); else pickUp(n); }
      if (t.pT >= L + .12) { if (t.ph === 'down') { t.ph = 0; t.T = 0; } else { t.ph = 0; t.drop = 0; n.free = false; if (t.fn) t.fn(n); if (t.put) setCarry(n, null); n.q.shift(); } }
      return;
    }
    const clip = t.over ? t.over : t.listen ? (n.age === 'child' && clipInfo('N:kin_idle') ? 'N:kin_idle' : 'N:idle') : t.clip;      // while you are choosing your answer they stand and listen, they do not keep gesturing
    const ci = clipInfo(clip); n.clip = clip; n.rate = t.rate || 1; n.once = !!(ci && ci.loop === 0); n.ct = t.T; n.free = !!t.social; t.T += dt;
    if (t.shout && n.actor && n.d < 16 && (n.shoutT = (n.shoutT || rr(2, 8)) - dt) < 0) { n.shoutT = rr(14, 28); const s = D.lines.stall[Math.floor(R_() * D.lines.stall.length)], gs = D.occupations[n.occ].goods || ['goods']; say(n, s.replace('{goods}', gs[Math.floor(R_() * gs.length)])); }
    if (t.T >= t.t) { n.free = false; if (t.drop && (n._gp || n._cname)) { t.ph = 'up'; t.pT = 0; return; } if (t.fn) t.fn(n); if (t.put) setCarry(n, null); n.q.shift(); }
  }
  function sitStep(n, t, dt) {
    const s = t.seat, kid = n.age === 'child', enter = kid ? 'N:kin_sit_down' : 'N:sit_enter', exit = kid ? 'N:kin_stand_up' : 'N:sit_exit';
    if (!t.on) { t.on = 1; t.ph = 0; t.T = 0; t.fx = n.x; t.fz = n.z; n.v = 0; n.path = null; if (t.get) setCarry(n, t.get); }
    setState(n, t.eat ? 'eating' : 'sitting'); n.v = 0; const sm = u => u * u * (3 - 2 * u);
    if (t.ph === 0) { const L = clipLen(enter); t.T += dt; const u = clamp(t.T / L, 0, 1), k = sm(u); n.x = t.fx + (s.x - t.fx) * k; n.z = t.fz + (s.z - t.fz) * k; n.yaw += Nav.angDiff(n.yaw, s.yaw) * Math.min(1, dt * 6); n.clip = enter; n.once = true; n.ct = t.T; n.rate = 1; if (u >= 1) { t.ph = 1; t.T = 0; } return; }
    if (t.ph === 1) { n.free = !!t.social; t.T += dt; n.yaw += Nav.angDiff(n.yaw, s.yaw) * Math.min(1, dt * 3); n.clip = (n.chat && n.chat.until > T) || (n.grp && n.grp.sit) ? (n.grp && n.grp.sp === n.grp.m.indexOf(n) ? 'N:sit_talk' : 'N:sit') : (t.clip || 'N:sit'); n.once = false; n.rate = 1; if (t.T >= t.t && !(n.grp)) { t.ph = 2; t.T = 0; n.free = false; setCarry(n, null); } return; }
    const L = clipLen(exit); t.T += dt; const u = clamp(t.T / L, 0, 1), k = sm(u); n.x = s.x + (s.ax - s.x) * k; n.z = s.z + (s.az - s.z) * k; n.clip = exit; n.once = true; n.ct = t.T; n.rate = 1;
    if (u >= 1) { s.taken = null; n.seat = null; n.q.shift(); }
  }
  function chaseStep(n, t, dt) {                                   // children's game of tag: chase, then swap roles
    if (!t.on) { t.on = 1; t.T = 0; n.tag = 1; if (t.who) t.who.tagged = { by: n, T: 0 }; } t.T += dt; const o = t.who; setState(n, 'running');
    if (!o || o.inside || t.T > t.t || near(n, o) < .9 * WS) { if (o && o.tagged) o.tagged = null; n.tag = 0; n.q.shift(); n.cool = 1; if (o && near(n, o) < 1.2 * WS && o.actor && n.actor) say(o, 'Tag! You’re it!'); return; }
    const x = o.x, z = o.z; if (!n.path || (t.rp = (t.rp || 0) - dt) < 0) { t.rp = .8; if (Nav.los(n.x, n.z, x, z)) { n.path = [[x, z]]; n.pi = 0; } else { const p = Nav.path(n.x, n.z, x, z); n.path = p || [[x, z]]; n.pi = 0; } }
    else if (n.path.length === 1) n.path[0] = [x, z]; const w = n.path[Math.min(n.pi, n.path.length - 1)]; let dx = w[0] - n.x, dz = w[1] - n.z, d = Math.hypot(dx, dz); if (d < .3 && n.pi < n.path.length - 1) { n.pi++; return; }
    let ux = dx / (d || 1), uz = dz / (d || 1); if (n.actor) { const a = avoid(n, ux, uz); ux = a[0]; uz = a[1]; } n.v += clamp(runV(n) * .92 - n.v, -5 * dt, 3 * dt); const st = n.v * dt; let nx = n.x + ux * st, nz = n.z + uz * st; if (n.actor) { const q = Nav.slide(n.x, n.z, nx, nz); nx = q[0]; nz = q[1]; } n.yaw += Nav.angDiff(n.yaw, Math.atan2(ux, uz)) * Math.min(1, dt * 9); n.x = nx; n.z = nz; locoClip(n);
    if (o.tagged && o.actor !== null && !o.q.some(q => q.k === 'flee')) { if (!o.fleeT || T > o.fleeT) { o.fleeT = T + 1.2; const a = Math.atan2(o.x - n.x, o.z - n.z), q = Nav.nearest(o.x + Math.sin(a) * 8 + rr(-3, 3), o.z + Math.cos(a) * 8 + rr(-3, 3), 6); if (q) { o.q.unshift({ k: 'go', x: q[0], z: q[1], run: true, flee: 1 }); o.q[0].on = 0; o.path = null; } } }
  }

  /* ================= social: greetings, conversations, family, friends ================= */
  const groups = [];
  const known = (a, b) => a.fam === b.fam || a.friends.indexOf(b.id) >= 0;
  function lineFor(n) {
    const h = ctx.hour, L = D.lines, tod = h < 11 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night', occ = L.occupation[n.occ];
    if (occ && R_() < .45) return pickR(occ); const a = L.chat[tod] && R_() < .35 ? L.chat[tod] : L.chat.any; return pickR(a);
  }
  function leaveGroup(n) { const g = n.grp; if (!g) return; n.grp = null; const i = g.m.indexOf(n); if (i >= 0) g.m.splice(i, 1); const k = n.q.findIndex(q => q.k === 'talk' && q.g === g); if (k >= 0) n.q.splice(k, 1); if (g.m.length < 2) for (const o of g.m.slice()) endTalk(o, g); }
  function endTalk(n, g) { n.grp = null; const k = n.q.findIndex(q => q.k === 'talk' && q.g === g); if (k >= 0) n.q.splice(k, 1); n.cd = rr(35, 80); const i = g.m.indexOf(n); if (i >= 0) g.m.splice(i, 1); const gi = groups.indexOf(g); if (gi >= 0 && g.m.length < 2) groups.splice(gi, 1); if (n.q[0] && n.q[0].k === 'go') { n.q[0].on = 0; n.path = null; } }
  function startGroup(list, kind) {
    const g = { m: list.slice(), cx: 0, cz: 0, T: 0, dur: kind === 'street' ? rr(4, 8) : rr(10, 24), sp: 0, spT: 0, rot: rr(0, TAU), sit: list.every(n => n.seat), kind }; for (const n of list) { g.cx += n.x / list.length; g.cz += n.z / list.length; }
    groups.push(g); list.forEach((n, i) => { n.grp = g; n.cd = 0; for (const o of list) if (o !== n) { n.met = n.met || {}; n.met[o.id] = T; } if (!g.sit) { const cur = n.q[0]; if (cur && cur.k === 'go') { cur.on = 0; n.path = null; } n.q.unshift({ k: 'talk', g }); } });
    if (list[0].actor && list[0].d < 22) { const a = list[0], b = list[1]; if (known(a, b)) say(a, pickR(['Good to see you, ' + b.first + '!', b.first + '! How are things?', 'Ah, ' + b.first + '. Walk with me a moment.'])); else say(a, pickR(pers(a).hello)); }
  }
  function talkStep(n, t, dt) {
    const g = t.g; setState(n, 'talking'); n.free = false; const i = g.m.indexOf(n); if (i < 0) { n.q.shift(); return; }
    const a = g.rot + i / g.m.length * TAU, rad = (.85 + .14 * g.m.length) * WS, sx = g.cx + Math.cos(a) * rad, sz = g.cz + Math.sin(a) * rad, d = Math.hypot(sx - n.x, sz - n.z);
    if (d > .3 && Nav.free(sx, sz)) { const ux = (sx - n.x) / d, uz = (sz - n.z) / d; n.v += clamp(walkV(n) * .8 - n.v, -5 * dt, 2.6 * dt); const st = Math.min(d, n.v * dt), q = n.actor ? Nav.slide(n.x, n.z, n.x + ux * st, n.z + uz * st) : [n.x + ux * st, n.z + uz * st]; n.x = q[0]; n.z = q[1]; n.yaw += Nav.angDiff(n.yaw, Math.atan2(ux, uz)) * Math.min(1, dt * 7); locoClip(n); return; }
    n.v = 0; faceTo(n, [g.cx, g.cz], dt); n.once = false; n.rate = 1; n.clip = g.sp === i ? talkOf(n) : (i % 2 ? 'N:relaxed' : idleOf(n));
  }
  function stepGroups(dt) {
    for (let i = groups.length - 1; i >= 0; i--) {
      const g = groups[i]; g.T += dt; g.spT -= dt;
      if (g.spT <= 0) { g.sp = (g.sp + 1 + Math.floor(R_() * (g.m.length - 1))) % g.m.length; g.spT = rr(3, 5.5); const s = g.m[g.sp]; if (s && s.actor) say(s, lineFor(s), 3600); }
      if (g.T > g.dur || g.m.length < 2) { for (const n of g.m.slice()) endTalk(n, g); const k = groups.indexOf(g); if (k >= 0) groups.splice(k, 1); }
    }
  }
  function social() {
    const free = R.filter(n => !n.inside && n.tier <= 1 && n.free && !n.grp && !(n.cd > 0) && !n.reactT);
    for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
      const a = free[i], b = free[j]; if (a.grp || b.grp) continue; const d = near(a, b), sit = a.seat && b.seat; if (d > (sit ? 2.4 : 3.6)) continue; if (a.met && a.met[b.id] && T - a.met[b.id] < 60) continue;
      const p = (pers(a).chat + pers(b).chat) / 2 * (known(a, b) ? 1.8 : 1) * (a.age === 'child' && b.age === 'child' ? 1.5 : 1) * .5; if (R_() > p) continue;
      const list = [a, b]; for (const c of free) if (list.length < 4 && !c.grp && c !== a && c !== b && near(c, a) < 3.2 && !!c.seat === !!sit && R_() < .5) list.push(c); startGroup(list, sit ? 'bench' : 'plaza');
    }
    for (const a of R) if (!a.inside && a.actor && a.state === 'walking' && !(a.gcd > T)) for (const b of R) if (b !== a && b.actor && !b.inside && near(a, b) < 2.4 && b.state === 'walking') {
      if (a.met && a.met[b.id] && T - a.met[b.id] < 60) continue; a.met = a.met || {}; a.met[b.id] = T; a.gcd = T + 8; const gr = pers(a).greet * (known(a, b) ? 1.6 : 1);
      if (R_() < gr) say(a, known(a, b) ? pickR(['Hello, ' + b.first + '!', b.first + '!', 'Good day, ' + b.first + '.']) : pickR(pers(a).hello), 2400);
      if (R_() < pers(a).chat * .15 && !a.grp && !b.grp && a.age !== 'child') startGroup([a, b], 'street'); break;
    }
  }

  /* ================= reactions ================= */
  C.alert = function (x, z, kind, rad) {
    rad = rad || 60; if (kind === 'alarm') alarmUntil = Math.max(alarmUntil, T + 90);
    for (const n of R) {
      if (n.inside || Math.hypot(n.x - x, n.z - z) > rad || (n.reactT && T - n.reactT < 4)) continue; n.reactT = T; const d = door(n);
      if (n.occ === 'guard') { clearQ(n); const q = Nav.nearest(x, z, 10); if (q) { n.q.push({ k: 'go', x: q[0], z: q[1], run: true }); doit(n, 'N:guard_idle', 10, { s: 'reacting' }); } if (n.actor) say(n, pickR(D.lines.react.guard_alarm)); continue; }
      clearQ(n); n.cool = 0; const away = Math.atan2(n.x - x, n.z - z); setState(n, 'reacting');
      doit(n, kind === 'startle' ? 'N:flinch' : 'N:startle', kind === 'startle' ? .45 : .8, { s: 'reacting', face: [n.x - Math.sin(away) * 5, n.z - Math.cos(away) * 5] });
      if (kind !== 'startle') { go(n, d[0], d[1], { run: true, home: true }); fn(n, () => { n.inside = true; despawn(n); }); if (n.actor && n.d < 25) say(n, pickR(D.lines.react[n.age === 'child' ? 'alarm' : 'alarm']), 2600); }
      else if (n.actor && R_() < .6) say(n, pickR(D.lines.react.startle), 2000);
    }
    S.emit && S.emit('crowd:alert', { x, z, kind });
  };
  function playerReactions() {
    const st = root.ODM && root.ODM.state; if (!st || !st.v) return; const sp = Math.hypot(st.v[0], st.v[1], st.v[2]);
    if (sp < 6 || (ctx.reactT && T - ctx.reactT < 3)) return; for (const n of R) if (n.actor && !n.inside && n.d < (sp > 14 ? 9 : 4.5) && !(n.reactT && T - n.reactT < 8) && n.state !== 'reacting' && R_() < .5) { ctx.reactT = T; n.reactT = T; const away = Math.atan2(n.x - px, n.z - pz); clearQ(n, true); setState(n, 'reacting'); doit(n, 'N:flinch', .45, { s: 'reacting', face: [px, pz] }); const q = Nav.nearest(n.x + Math.sin(away) * 2, n.z + Math.cos(away) * 2, 3); if (q) go(n, q[0], q[1]); if (R_() < .6) say(n, pickR(D.lines.react.startle), 2000); break; }
  }

  /* ================= player interaction (a registry: add dialogue, quests, trading or relationships by registering more) ================= */
  C.interactions = [];
  C.register = def => { const i = C.interactions.findIndex(d => d.id === def.id); if (i >= 0) C.interactions[i] = def; else C.interactions.push(def); C.interactions.sort((a, b) => (b.pri || 0) - (a.pri || 0)); };
  const facePlayer = (n, secs) => { n.q.unshift({ k: 'do', clip: n.age === 'child' ? 'N:kin_talk' : 'N:talk', t: secs, s: 'interacting', face: [px, pz], social: 0 }); if (n.q[1] && n.q[1].k === 'go') { n.q[1].on = 0; n.path = null; } };
  C.register({ id: 'trade', pri: 5, label: n => 'Browse ' + n.first + '’s wares', when: n => n.stall >= 0 && n.act === 'stall' && n.state !== 'reacting' && !(S.anchorFirst && S.anchorFirst() && n.id !== 'anchor' && n.char !== 'anchor'), run: n => {
    const goods = D.occupations[n.occ].goods, g = pickR(goods), sv = save(); sv.bought[g] = (sv.bought[g] || 0) + 1; facePlayer(n, 4); n.q.splice(1, 0, { k: 'do', clip: 'N:interact2', t: 2, s: 'interacting', face: [px, pz] });
    say(n, 'Take a look at the ' + g + '. ' + pickR(D.lines.occupation[n.occ] || D.lines.chat.any), 4200); S.emit('crowd:trade', { id: n.id, goods: g }); if (S.addBond) S.addBond(n.id, 0); } });
  C.register({ id: 'talk', pri: 1, label: n => 'Talk to ' + n.first + (S.life && S.life.tag(n.id) ? ' · ' + S.life.tag(n.id) : ''), when: n => n.state !== 'reacting' && !(S.anchorFirst && S.anchorFirst() && n.id !== 'anchor' && n.char !== 'anchor'), run: n => {
    if (n.actor && S.chat && S.chat.open) { if (n.seat) { n.chat = { until: T + 40 }; } else { facePlayer(n, 900); n.q[0].drop = 1; } S.emit('crowd:talk', { id: n.id, count: 1 }); if (S.chat.open(n)) return; }          // a real conversation (js/story/chat.js); the old one-liner below is the fallback
    const sv = save(), seen = sv.met[n.id] || 0, nm = nameOfPlayer(); sv.met[n.id] = seen + 1; sv.seen++;
    const text = seen > 0 && R_() < .8 ? pickR(D.lines.known).replace('{name}', nm) : (seen === 0 ? pickR(pers(n).hello) + ' I’m ' + n.first + ', ' + D.occupations[n.occ].label.toLowerCase() + '.' : lineFor(n));
    if (n.seat) { n.chat = { until: T + 6 }; } else facePlayer(n, 6); say(n, text, 4800); if (seen === 2 && S.addBond) S.addBond(n.id, 1); S.emit('crowd:talk', { id: n.id, count: seen + 1 }); } });
  C.busy = n => !!(n && n.q && n.q[0] && n.q[0].ph === 'down');       // still bending to put their load down: they do not speak yet
  C.act = (n, clip) => { const t = n && n.q && n.q[0]; if (t && t.s === 'interacting') t.over = (clip && clipInfo(clip)) ? clip : null; };      // a shared activity (sparring, a meal, a walk) plays its own clip until they speak again
  C.setTalk = (n, on) => { if (!n) return; const t = n.q && n.q[0]; if (t && t.s === 'interacting') { t.listen = !on; if (on) t.over = null; } if (n.actor) n.actor.speakOn = !!on; };      // speaking: the talk clip + nodding head; listening: idle
  C.byId = id => R.find(n => n.id === id) || null;
  C.endTalk = n => { if (!n) return; if (n.actor) n.actor.speakOn = false; if (n.q && n.q[0] && n.q[0].s === 'interacting') n.q[0].t = .25; if (n.chat) n.chat.until = 0; };    // the conversation is over: the person goes back to their day
  C.talkTarget = function () {
    let best = null, bd = 3.1; for (const n of R) { if (!n.actor || n.inside) continue; const d = n.d; if (d < bd) { bd = d; best = n; } } if (!best) return null;
    const it = C.interactions.find(i => i.when(best)); return it ? { n: best, label: it.label(best), run: () => it.run(best) } : null;
  };

  /* ================= population manager: spawn, despawn, pooling, tiers ================= */
  const BEARD = /beard|moustache|mustache/i;
  function acquire(key, kind) {
    const A = root.__actors, pl = pool[key] = pool[key] || []; let a = pl.pop();
    if (a) { if (A.list.indexOf(a) < 0) A.list.push(a); } else { a = A.add({ key, kind: kind || 'fuse', x: 0, z: 0, yaw: 0, scale: 1 }); }
    return a;
  }
  /* ---- who wears which body ----
   * 'fuse'    the two tinted civilian bodies (the fallback and the crowd's bulk)
   * 'donor'   five-ish converted character models from the collected NPC packs (farmer, tunic man, monk, old man): they keep their own painted clothes
   * 'creator' the creator's own boy / girl packs dressed from its catalogue (6 faces or 5 faces x hairs x colours x medieval outfits), so children and young adults look like the anime cast
   * Everything is picked from the person's seeded look number, so a person is the same person on every visit. A body that is not loaded falls back to a fuse body. */
  const DONOR = { npc_farmer: { g: 'm', ages: ['adult'] }, npc_tunic: { g: 'm', ages: ['adult'] }, npc_monk: { g: 'm', ages: ['adult', 'elder'] }, npc_cowgirl: { g: 'f', ages: ['adult'] }, npc_princess: { g: 'f', ages: ['adult'] }, npc_witch: { g: 'f', ages: ['adult'] }, npc_maid: { g: 'f', ages: ['adult'] }, npc_nanaba: { g: 'f', ages: ['adult'] }, npc_eld: { g: 'm', ages: ['adult'] } };
  const hashU = (v, k) => (Math.imul((v ^ k) >>> 0, 2654435761) >>> 0) / 4294967296;
  /* the three donor characters (the farmer, the man in the green tunic, the monk) keep their own painted clothes and cannot be recoloured, so each exists at most three times in the district and every repeat gets a different colour, height and build (DTINT/DVAR); everybody else wears a creator
     face/hair/outfit/colour combination, and no two people share the same combination (C.dedupe) */
  const DLIM = { npc_farmer: 3, npc_tunic: 3, npc_monk: 3, npc_cowgirl: 3, npc_princess: 3, npc_witch: 3, npc_maid: 3 };
  /* every repeat of a donor gets its own variant: a different cloth colour (multiply tint), height, build and head size, so two farmers never look alike */
  const DTINT = [[1, 1, 1], [.72, .8, 1.02], [1.05, .78, .7], [.78, .98, .76], [1.02, .92, .66], [.86, .74, .98], [.66, .66, .72], [1.04, .84, .84]];
  const DVAR = [{ s: 1, w: 1, h: 1 }, { s: 1.06, w: .94, h: .97 }, { s: .94, w: 1.1, h: 1.04 }, { s: 1.03, w: 1.16, h: 1 }, { s: .97, w: .9, h: 1.05 }];
  function donorKey(n) {
    if (n.canon) return n.canon;
    if (n.g === 'f' && n.age === 'adult' && n.occ !== 'guard') { const f = hashU(n.look, 0x9e37), f2 = hashU(n.look, 0x85eb); if (f < .4) return null; const field = n.occ === 'farmer' || n.occ === 'labourer'; return field ? (f2 < .55 ? 'npc_cowgirl' : f2 < .75 ? 'npc_princess' : f2 < .87 ? 'npc_maid' : 'npc_witch') : (f2 < .22 ? 'npc_cowgirl' : f2 < .45 ? 'npc_princess' : f2 < .7 ? 'npc_maid' : 'npc_witch'); }   // the two rigged farm/dress women from the second girls pack; the rest keep the creator bodies
    if (n.occ === 'guard' || n.age === 'child' || n.g === 'f') return null; const u = hashU(n.look, 0x9e37), u2 = hashU(n.look, 0x85eb);
    if (n.age === 'elder') return u < .3 ? 'npc_monk' : null; if (u < .5) return null;
    const field = n.occ === 'farmer' || n.occ === 'labourer'; return field ? (u2 < .65 ? 'npc_farmer' : 'npc_tunic') : (u2 < .45 ? 'npc_tunic' : u2 < .8 ? 'npc_farmer' : 'npc_monk');
  }
  function assignDonors(list) { const cnt = {}; for (const n of list || R) { let k = donorKey(n); if (k) { cnt[k] = (cnt[k] || 0) + 1; if (cnt[k] > (DLIM[k] || 1)) k = null; else n._dv = cnt[k] - 1; } n._dk = k; } }
  C.bodyFor = function (n) {
    const A = root.__actors, has = k => !!(A && A.has && A.has(k)), T = S.teen, cre = k => has(k) && T && T.apply && T.hairsFor;
    const ck = n.g === 'f' ? 'girl' : 'boy'; if (n._dk === undefined) assignDonors();
    if (n._dk && has(n._dk)) return { key: n._dk, kind: 'donor' };
    return cre(ck) ? { key: ck, kind: 'creator' } : null;       // the realistic fuse civilians are gone: until the anime bodies are loaded nobody is spawned
  };
  C.dedupe = function () {                                      // nobody looks exactly like anybody else: a repeated face+hair+colour+outfit combination is re-rolled
    const T = S.teen; if (!T || !T.hairsFor || !R.length) return 0; if (R[0]._dk === undefined) assignDonors(); const seen = new Set(); let ch = 0;
    for (const n of R) { if (n._dk) continue; const ck = n.g === 'f' ? 'girl' : 'boy';
      for (let tries = 0; ; tries++) { let L; try { L = C.creatorLook(n, ck); } catch (e) { break; } const sig = [L.base, L.face, L.hair, L.hairCol, L.outfit, L.top, L.pants, L.skin, L.eyes].join('.'); if (!seen.has(sig) || tries > 30) { seen.add(sig); break; } n.look = (Math.imul(n.look, 1664525) + 1013904223) >>> 0; ch++; } }
    return ch;
  };
  C.creatorLook = function (n, key) {
    const T = S.teen, f = n.g === 'f', rr = mul(n.look ^ 0x5bd1e995), pk = (arr, w) => { if (!w) return arr[(rr() * arr.length) | 0]; let t = rr() * w.reduce((x, y) => x + y, 0), i = 0; for (; i < w.length - 1; i++) { t -= w[i]; if (t < 0) break; } return arr[i]; };
    const base = f ? 6 + ((rr() * 5) | 0) : 0, elder = n.age === 'elder', kid = n.age === 'child', faces = T.facesFor(base), oid = id => T.OUTFITS.findIndex(o => o.id === id);
    let hairs = T.hairsFor(base).filter(x => !x.h.bald || (elder && !f && rr() < .35)); if (kid && !f) hairs = hairs.filter(x => !x.h.bald);
    const rich = n.occ === 'merchant' || n.occ === 'shopkeeper', guard = n.occ === 'guard';
    const outfit = guard ? oid('Ranger') : f ? oid(kid ? pk(['CowGirl', 'Gown', 'Tunic', 'Villager'], [2.4, 1.6, 1.2, 2.6]) : pk(!rich ? ['CowGirl', 'Gown', 'Tunic', 'Adventurer', 'Villager', 'Duchess'] : ['Gown', 'Tunic', 'Adventurer', 'CowGirl', 'Duchess', 'Villager'], !rich ? [2.2, 1.3, 1.1, 1, 2.6, 1.2] : [2.2, 1.5, 1, .5, 2.6, 1])) : oid(kid ? 'Peasant' : rich ? pk(['Merchant', 'Yeoman', 'Peasant'], [4, 1.5, .6]) : pk(['Peasant', 'Yeoman', 'Merchant', 'Dragon'], [4.4, 2.4, 1.2, 1.2]));
    const hairCol = elder ? pk([8, 7, 8, 1, 3], [5, 3, 5, 1, 1]) : pk([0, 1, 2, 3, 4, 5, 6, 7, 9, 10], [5, 4, 4, 3, 2, 1.2, 1.4, .6, .4, .4]);
    return Object.assign({}, T.DEF, { v: 4, base, face: pk(faces).i, hair: pk(hairs).i, hairCol, eyes: pk([0, 1, 2, 3, 4, 5], [5, 4, 2, 1, 1, 1]), skin: pk([0, 1, 2, 3, 4], [4, 4, 2, 1, .6]), outfit, under: 0, gear: 0, cloak: 0, showCrest: 0,
      top: guard ? 0 : pk([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), pants: guard ? 0 : pk([0, 2, 3, 9, 5, 4], [2, 2, 2, 1, 1, 1]), boots: guard ? 0 : pk([0, 2, 3], [1, 2, 2]), accent: guard ? 0 : pk([0, 1, 2, 7, 10]), shade: rr(), height: rr(), build: elder ? rr() * .5 : kid ? rr() * .5 : rr(), head: rr(), bodyType: 1 });
  };
  const AGE = { child: { w: .93, h: 1.05 }, adult: { w: 1.04, h: .95 }, elder: { w: .98, h: .95 } };
  function spawn(n) {
    if (n.actor || n.inside || !bodiesReady) return; const B = C.bodyFor(n); if (!B) return; const key = B.key; if (!root.__actors.has(key)) return; const ACT = S.actors, Ds = S.destiny, ag = AGE[n.age] || AGE.adult, child = n.age === 'child';
    const L = Ds.look(n.look); let top = L.top, bottom = L.bottom; if (n.occ === 'guard') { top = [.2, .27, .22]; bottom = [.26, .22, .17]; }
    const a = acquire(key, B.kind === 'creator' ? 'rig' : 'fuse');
    if (B.kind === 'fuse') { a.look = { skin: L.skin, hair: L.hair, top, bottom, shoes: L.shoes }; a.skipRe = BEARD; a.headScale = child ? 1.12 : 1; a.wide = child ? .94 : L.width; a.tintFn = null; }
    else if (B.kind === 'donor') { const v = ((n._dv || 0) + (hashU(n.look, 0x51ed) * 8 | 0) * 0) % DVAR.length, dv = DVAR[(n._dv || 0) % DVAR.length], tc = DTINT[(n._dv || 0) === 0 ? 0 : (((n._dv || 0) * 3 + (hashU(n.look, 0x51ed) * 8 | 0)) % (DTINT.length - 1)) + 1]; a.look = null; a.skipRe = null; a.headScale = dv.h; a.wide = (.96 + (L.width - 1) * .5) * dv.w; a.tintFn = tc[0] === 1 && tc[1] === 1 ? null : (mat => /skin|face|head|eye|mouth|hand/i.test(String(mat || '')) ? null : [tc[0], tc[1], tc[2], 2]); a._dvs = dv.s; }
    else { try { S.teen.apply(a, C.creatorLook(n, key), 0); } catch (e) { return acquireFail(a, key); } a.live = tier === 'high'; a.headScale = (a.headScale || 1) * ag.h; a.wide = (a.wide || 1) * ag.w; }
    a.scale = ACT.scaleFor(ACT.bodyH(key), n.h * WS * (B.kind === 'donor' ? (a._dvs || 1) : 1)); n.body = key;
    a.an = null; a.hidden = false; a.x = n.x; a.z = n.z; a.yaw = n.yaw; a.gy = undefined; a.clipT = null; a.clipBlend = 0; a.fade = undefined; a.cr = n; a.cn = n; a.onPose = FX.onPose; a.forceClip = null; a.speed = 0; a.npcId = n.id; a.held = []; a.late = false; a.mat = null;
    n.actor = a; n.hh = null; syncHold(n);
  }
  function acquireFail(a, key) { a.hidden = true; const i = root.__actors.list.indexOf(a); if (i >= 0) root.__actors.list.splice(i, 1); (pool[key] = pool[key] || []).push(a); }
  function despawn(n) {
    const a = n.actor; if (!a) return; if (FX.dropAll) FX.dropAll(a); n.hh = null; a.cr = null; a.cn = null; a.hidden = true; const i = root.__actors.list.indexOf(a); if (i >= 0) root.__actors.list.splice(i, 1); (pool[a.key] = pool[a.key] || []).push(a); n.actor = null; if (FX.say) { /* bubble expires on its own */ }
  }
  function manage() {
    if (root.__interior) { for (const n of R) if (n.actor) despawn(n); return; }              // indoors nobody in the street is drawn or simulated: the room runs at full speed
    const draw = D.population.draw[tier], A = root.__actors; let act = 0; const cand = [];
    for (const n of R) { if (n.actor && A.list.indexOf(n.actor) < 0) { n.actor = null; n.hh = null; } if (n.actor) { act++; if (!n.own && (n.d > draw + 10 || n.inside)) { despawn(n); act--; } } else if (!n.inside && n.d < draw) cand.push(n); }
    cand.sort((a, b) => a.d - b.d); for (const n of cand) { if (act >= cap) break; spawn(n); if (n.actor) act++; }
    if (act > cap) { const act_ = R.filter(n => n.actor && !n.own).sort((a, b) => b.d - a.d); for (let i = 0; i < act - cap; i++) despawn(act_[i]); }
    for (const n of R) n.tier = n.actor ? 0 : (n.d < D.population.sim.mid ? 1 : 2);
    C.stats = { roster: R.length, actors: R.filter(n => n.actor).length, mid: R.filter(n => n.tier === 1).length, far: R.filter(n => n.tier === 2).length, inside: R.filter(n => n.inside).length, cap, tier, groups: groups.length };
  }
  /* ---- street life: on every street there are always a few people about. When fewer than three are near you, unoccupied townspeople (not working, not guards, not carrying) come OUT OF A HOUSE DOOR nearby (people
     leaving their houses is natural, nobody pops into the open), stand and chat by the porch for a while, then go back in through a door and carry on with their day. Nobody is ever stood in the middle of the road. ---- */
  let lastLife = -9;
  function streetLife() {
    if (T - lastLife < 1.1 || !bodiesReady || !SI.homes) return; lastLife = T;
    const night = ctx.hour >= 21.5 || ctx.hour < 5, want = night ? 1 : 3; let seen = 0, act = 0; for (const n of R) { if (n.actor) act++; if (!n.inside && n.d < 20 && n.actor) seen++; } if (seen >= want || act >= cap) return;
    const doors = doorsNear(px, pz, 8, 17); if (!doors.length) return;
    const free = R.filter(n => (n.inside ? !n.visit && n.act === 'home' || n.visit : true) && n.d > 26 && !n.grp && !n.carry && !n.actor && n.occ !== 'guard' && n.state !== 'reacting' && !(n.reactT && T - n.reactT < 8) && (n.inside || n.act === 'stroll' || n.act === 'bench' || n.act === 'eat' || n.act === 'plaza' || n.age === 'child' || n.age === 'elder'));
    if (free.length < 2) return;
    const h = doors[Math.floor(R_() * doors.length)], dx = h.d[0] - h.x, dz = h.d[1] - h.z, dl = Math.hypot(dx, dz) || 1, ox = dx / dl, oz = dz / dl;
    const a = free[Math.floor(R_() * free.length)], b = R_() < .75 ? free.filter(o => o !== a).sort((u, v) => (v.plz === a.plz) - (u.plz === a.plz) || (u.age === 'child') - (v.age === 'child'))[0] : null;
    const spot = Nav.nearest(h.d[0] + ox * 1.9, h.d[1] + oz * 1.9, 3) || Nav.nearest(h.d[0], h.d[1], 3); if (!spot) return;
    for (const [n, i] of [[a, 0], [b, 1]]) {
      if (!n) continue; n.inside = false; n.visit = 0; n.vd = null; n.q.length = 0; n.path = null; n.plan = null; n.seat && (n.seat.taken = null, n.seat = null); n.x = h.d[0] + (i ? .5 * oz : 0); n.z = h.d[1] - (i ? .5 * ox : 0); n.yaw = Math.atan2(ox, oz); n.v = 0; n.cool = i ? .6 : 0; n.act = 'stroll'; setState(n, 'following_schedule');
      go(n, spot[0] + i * .7 * oz, spot[1] - i * .7 * ox);
    }
    if (b) { fn(a, () => { if (!a.grp && !b.grp && near(a, b) < 6) startGroup([a, b], 'porch'); }); fn(b, () => { }); }
    else doit(a, idleOf(a), rr(3, 6), { s: 'idle', social: 1 });
    visitDoor(a, h); if (b) visitDoor(b, h);                                                          // and when they have said their piece they go back in (and come out again later)
  }
  function schedCheck() {
    for (const n of R) {
      if (n.reactT && T - n.reactT < 2.5) continue;
      if (n.inside) { if (n.visit ? T >= n.visit : C.actNow(n) !== 'home') { n.inside = false; const d = n.visit && n.vd ? n.vd : door(n); n.visit = 0; n.vd = null; n.x = d[0]; n.z = d[1]; n.yaw = rr(0, TAU); n.q.length = 0; n.act = null; n.cool = rr(0, 3); setState(n, 'following_schedule'); } }
      else if (n.act === 'home' && !n.q.length) { }
    }
  }
  function initialPlace() {
    for (const n of R) {
      n.q = []; n.v = 0; n.yaw = rr(0, TAU); n.state = 'following_schedule'; n.tier = 2; n.d = 999; n.cool = 0; n.carry = null; n.act = null; n.acc = 0;
      const a = C.actNow(n); if (a === 'home') { const d = door(n); n.x = d[0]; n.z = d[1]; n.inside = true; continue; }
      let p = [0, 0]; const home = SI.homes[n.home], jit = () => rr(-1.5, 1.5);
      if (a === 'stall' && SI.stalls[n.stall]) p = SI.stalls[n.stall].m; else if (a === 'farm') { const f = SI.farms[n.farm]; p = [f.x, f.z]; } else if (a === 'craft') p = SI.shops[n.shop].stand; else if (a === 'haul') p = SI.hauls[n.haul].an; else if (a === 'chop') p = SI.trees[n.tree].n; else if (a === 'housework') p = SI.wells[n.well].n;
      else if (a === 'bench' || a === 'eat') { const b = SI.benches[n.bnc]; p = [b.x, b.z]; } else if (a === 'patrol' || a === 'patrol2') { const L = SI.patrol[a === 'patrol' ? 0 : 1]; p = L[Math.floor(R_() * L.length)]; } else { const q = SI.plazas[n.plz]; p = [q.x + jit() * 3, q.z + jit() * 3]; }
      const q = Nav.nearest(p[0] + jit() * .3, p[1] + jit() * .3, 8) || [home.d[0], home.d[1]]; n.x = q[0]; n.z = q[1]; n.inside = false;
    }
  }

  /* ================= entry points ================= */
  C.detectTier = () => { if (root.__crowdTier) return root.__crowdTier; const nv = root.navigator || {}, hc = nv.hardwareConcurrency || 4, mem = nv.deviceMemory || 4, mob = /iPhone|iPad|Android/i.test(nv.userAgent || ''); let t = hc >= 8 && mem >= 8 ? 'high' : hc >= 6 ? 'mid' : 'low'; if (mob && t === 'high') t = 'mid'; return t; };
  C.init = function (d, si, collide, seed, opt) {                  // pure entry point (tests call this with data and no engine)
    D = d; SI = si; C.sitesData = si; WS = (d.population && d.population.ws) || WS; FX.WS = WS; C.WS = WS; rng = mul((seed || 1) ^ 0x9e3779b9); Nav.init(collide); tier = (opt && opt.tier) || C.detectTier(); cap = capMax = D.population.cap[tier]; R = C.makeRoster(D, SI, seed || 1); R.forEach(n => { n.q = []; }); build(); initialPlace(); groups.length = 0; Q.length = 0; T = 0; alarmUntil = 0; C.roster = R; C.on = true; return R;
  };
  async function loadBodies() {                                  // extra bodies are a bonus: every failure just leaves the fuse bodies in charge
    try { if (S.actors && S.actors.ensure) await S.actors.ensure(Object.keys(DONOR)); } catch (e) { console.warn('[crowd] donor bodies unavailable', e); }
    try { if (S.teen && S.teen.load) await S.teen.load(['boy', 'girl']); } catch (e) { console.warn('[crowd] creator bodies unavailable', e); }
  }
  C.start = async function () {
    if (C.on) return true; setTimeout(() => { bodiesReady = true; }, 25000);
    try {
      const v = '?v=' + (root.__APP_VERSION || ''), J = async u => (await fetch(u + v)).json();
      const [d, si] = await Promise.all([J('data/story/crowd.json'), J('data/story/crowd_sites.json'), FX.loadClips(), FX.loadProps()]); FX.armTint(); bodiesReady = false; loadBodies().then(() => { try { C.dedupe(); } catch (e) { console.warn('[crowd] dedupe', e); } bodiesReady = true; }, () => { bodiesReady = true; });   // the bodies stream in behind the story; nobody spawns until they are in, so no one appears in the wrong body
      C.init(d, si, root.__world.E().collide, ((S.state && S.state.created) | 0) || 1); ctx.hour = hour(); manage(); return true;
    } catch (e) { console.warn('[crowd] the civilian ecosystem is off:', e); C.on = false; return false; }
  };
  C.stop = function () {
    if (!C.on && !R.length) return; for (const n of R) { n.actor = null; n.hh = null; } for (const p of placed) p.a = null; for (const k in pool) pool[k].length = 0; groups.length = 0; Q.length = 0; seats.length = 0; placed.length = 0; solids.length = 0; root.__solids = solids; if (FX.clearBubbles) FX.clearBubbles(); if (FX.reset) FX.reset(); C.on = false; R = []; C.roster = R;
  };
  C.update = function (dt) {
    if (!C.on) return; dt = Math.min(dt, .1); T += dt; ema += (dt - ema) * .05; ctx.hour = hour();
    const H = root.__world && root.__world.H(); if (H) { px = H[0]; pz = H[2]; pp[0] = px; pp[1] = pz; } for (const n of R) n.d = Math.hypot(n.x - px, n.z - pz);
    if (T - lastSlow > .5) { lastSlow = T; manage(); showPlaced(); schedCheck(); playerReactions(); if (T - lastSoc > 1) { lastSoc = T; social(); } streetLife(); }
    if (T - (C._gov || 0) > 2.5) { C._gov = T; if (ema > .042 && cap > Math.max(8, Math.round(capMax * .45))) cap -= 2; else if (ema < .02 && cap < capMax) cap += 1; }               // frame-time governor: fewer visible people when the phone struggles
    for (const n of R) {
      if (n.inside || n.own) continue; try {
        if (n.actor) stepN(n, dt); else { n.acc += dt; const per = n.tier === 1 ? .2 : 1; if (n.acc >= per) { stepN(n, n.acc); n.acc = 0; } }
      } catch (e) { if (!C._err) { C._err = 1; console.error('[crowd] npc step', n.id, e); } n.q.length = 0; n.path = null; n.cool = 3; }
      const a = n.actor; if (a) { a.x = n.x; a.z = n.z; a.yaw = n.yaw; if (n.state === 'sitting' || n.state === 'eating') a.sit = 1; headGaze(n, a); }
    }
    stepGroups(dt);
    for (let b = 0; b < 4 && Q.length; b++) { const n = Q[0]; if (!n.plan || n.plan.done) { Q.shift(); continue; } if (n.plan.step(900)) Q.shift(); else break; }      // one search at a time (they share buffers), a slice of it every frame
    solidList(); if (FX.bubbles) FX.bubbles(dt);
  };
  C.debug = () => ({ stats: C.stats, T, hour: ctx.hour, alarm: T < alarmUntil });
  C._t = { assign: assignDonors, mul, ST, setState, takeSeat, stepN, plan, go, doit, get R() { return R; }, get seats() { return seats; }, get placed() { return placed; }, ACTS, set ctx(v) { ctx = v; }, setTime: v => { T = v; } };
  if (typeof window !== 'undefined') root.__crowdClip = a => {         // the engine asks this for every civilian: activity clip, one-shots scrubbed by time
    const c = a.cr; if (!c || !c.clip) return null; const m = clipInfo(c.clip);
    if (c.once && m) { a.clipT = Math.min(c.ct || 0, (m.n - 1) / 30 - .001); a.clipBlend = 1; a.fade = .2; return [c.clip, 0]; }
    a.clipT = null; a.clipBlend = 0; a.fade = .25; return [c.clip, c.rate || 1];
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
