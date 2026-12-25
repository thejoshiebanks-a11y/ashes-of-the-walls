/* Ashes of the Walls — real farm work for the stable (0.9.76).
   The stable jobs are physical. Everything you carry EXISTS in the world: crates are stacked at the barn door, sacks and barrels stand at the shed, a bucket waits at the trough, an empty tray sits
   beside each bed you pick. You walk up, bend and lift the real thing (it leaves the pile and travels to your chest), carry it against your chest with both hands (the arms hold still, they do not swing
   with the run), walk to the destination and set it down ON the cart, the stall stack or the yard stack, where it stays until the job is done. Nothing appears out of the air.
   A job is a list of legs: "take it from A to B", n times. Quick, clean work pays a quarter more. Ranks, xp, pay and the five-jobs-a-day rule live in stable.js (St.finishJob). */
(function (root) {
  'use strict';
  const S = root.STORY, FW = S.farmwork = {}, doc = root.document;
  const el = (t, c, x) => { const e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const FXo = () => S.crowd && S.crowd.fx;
  const C = () => (S.farm && S.farm.C) || { x: -97, z: -255.5 };
  const W = (x, z) => [C().x + x, C().z + z];
  /* places on the farm (field-local metres, clear of the solid boxes in farm.js). stand = where you stand to work; pile = the centre of the real stack; layout = how the stack is laid out */
  const SP = {
    barn:   { n: 'the barn door',            stand: [-11.0, -3.45], pile: [-11.0, -4.35], lay: 'crates', rowDir: [1, 0] },
    sacks:  { n: 'the shed',                 stand: [-15.6, 6.85],  pile: [-15.6, 7.75],  lay: 'row',    rowDir: [1, 0] },
    barrels:{ n: 'the shed',                 stand: [-13.95, 6.85], pile: [-13.95, 7.75], lay: 'row',    rowDir: [1, 0] },
    trough: { n: 'the water trough',         stand: [-3.3, -10.55], pile: [-2.55, -10.9], lay: 'one' },
    cart:   { n: 'the market cart',          stand: [-16.35, 0.0],  pile: [-17.6, 0.0],   lay: 'cart' },
    stall:  { n: 'the stall',                stand: [-9.4, 4.7],    pile: [-9.9, 5.55],   lay: 'row',    rowDir: [1, 0] },
    yard:   { n: 'the stable yard',          stand: [-6.4, 1.3],    pile: [-6.9, 2.25],   lay: 'row',    rowDir: [1, 0] }
  };
  const BEDZ = [-11, -9, -7, -5, -3, -1, 8.6, 10.6];
  const BEDX = 6.4;
  const bedSpot = i => { const z = BEDZ[i], sgn = i < 6 ? 1 : -1; return { n: 'the bed', stand: [BEDX, z + sgn * 1.15], pile: [BEDX + .9, z + sgn * 1.15], lay: 'one', bed: i }; };
  const LIFT = (v, o) => Object.assign({ v, clip: 'N:pick_up', t: 1.2 }, o), SET = (v) => ({ v, clip: 'N:interact', t: 1.0 });
  const sy = (n) => n.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  /* legs: from / to are keys of SP (or a function giving a bed spot per repetition). prop = what is carried. keep = the bucket stays in hand between beds. */
  const leg = (o) => o;
  FW.JOBS = {
    crates: { title: 'Crates from the barn to the cart', legs: [leg({ t: 'Carry the crates', verb: 'Carry', n: 4, prop: 'Crate_Wooden', from: 'barn', to: 'cart', lift: 'Lift a crate', put: 'Stack it on the cart' })] },
    trough: { title: 'Water the beds', legs: [leg({ t: 'Water the beds', verb: 'Water', n: 4, prop: 'Bucket_Wooden_1', from: 'trough', to: i => bedSpot([3, 4, 5, 6][i % 4]), keep: true, lift: 'Take the bucket', refill: 'Fill the bucket', put: 'Water the bed', putClip: 'N:water', putT: 2.4 })] },
    harvest: { title: 'Bring in the harvest', legs: [leg({ t: 'Pick the beds', verb: 'Pick', n: 3, prop: 'FarmCrate_Carrot', from: i => bedSpot([0, 2, 4][i % 3]), to: 'stall', pick: true, lift: 'Pick the crop', put: 'Stack the crate at the stall' })] },
    sacks: { title: 'Sacks from the shed to the yard', legs: [leg({ t: 'Carry the sacks', verb: 'Carry', n: 5, prop: 'Bag', from: 'sacks', to: 'yard', lift: 'Shoulder a sack', put: 'Set the sack down' })] },
    cart: { title: 'Load the market cart', legs: [leg({ t: 'Barrels to the cart', verb: 'Roll', n: 3, prop: 'Barrel', from: 'barrels', to: 'cart', lift: 'Lift a barrel', put: 'Stand it on the cart' }), leg({ t: 'Crates to the cart', verb: 'Carry', n: 4, prop: 'Crate_Wooden', from: 'barn', to: 'cart', lift: 'Lift a crate', put: 'Stack it on the cart' })] },
    water: { title: 'The long water round', legs: [leg({ t: 'Water every bed', verb: 'Water', n: 6, prop: 'Bucket_Wooden_1', from: 'trough', to: i => bedSpot(i % 6), keep: true, lift: 'Take the bucket', refill: 'Fill the bucket', put: 'Water the bed', putClip: 'N:water', putT: 2.4 })] },
    market: { title: 'A full load for market', legs: [leg({ t: 'Pick the beds', verb: 'Pick', n: 4, prop: 'FarmCrate_Carrot', from: i => bedSpot([1, 3, 5, 7][i % 4]), to: 'cart', pick: true, lift: 'Pick the crop', put: 'Stack the crate on the cart' }), leg({ t: 'Crates from the barn', verb: 'Carry', n: 4, prop: 'Crate_Wooden', from: 'barn', to: 'cart', lift: 'Lift a crate', put: 'Stack it on the cart' })] },
    grand: { title: 'The harvest round', legs: [leg({ t: 'Pick the beds', verb: 'Pick', n: 4, prop: 'FarmCrate_Carrot', from: i => bedSpot([0, 1, 4, 5][i % 4]), to: 'stall', pick: true, lift: 'Pick the crop', put: 'Stack the crate at the stall' }), leg({ t: 'Crates to the cart', verb: 'Carry', n: 4, prop: 'Crate_Wooden', from: 'barn', to: 'cart', lift: 'Lift a crate', put: 'Stack it on the cart' }), leg({ t: 'Water the beds', verb: 'Water', n: 4, prop: 'Bucket_Wooden_1', from: 'trough', to: i => bedSpot([2, 3, 6, 7][i % 4]), keep: true, lift: 'Take the bucket', refill: 'Fill the bucket', put: 'Water the bed', putClip: 'N:water', putT: 2.4 })] }
  };
  const spotOf = (v, r) => typeof v === 'function' ? v(r) : SP[v];
  FW.total = job => job.legs.reduce((a, l) => a + l.n, 0);
  FW.par = function (job) {
    let t = 0, px = SP.yard.stand[0], pz = SP.yard.stand[1];
    for (const l of job.legs) for (let r = 0; r < l.n; r++) { const a = spotOf(l.from, r), b = spotOf(l.to, r); t += Math.hypot(a.stand[0] - px, a.stand[1] - pz) / 3.4 + 1.5 + Math.hypot(b.stand[0] - a.stand[0], b.stand[1] - a.stand[1]) / 3.2 + (l.putT || 1); px = b.stand[0]; pz = b.stand[1]; }
    return t * 1.4 + 10;
  };

  /* ---------------- the real things in the world ---------------- */
  let J = null, beacon = null, pill = null, things = [], tw = [];
  const gh = (x, z) => { try { return S.debug.G.gh(x, z); } catch (e) { return 0; } };
  const WS = () => (FXo() && FXo().WS) || 1;
  /* how each load sits against the chest while carried (both hands hold it; the engine holds the arms still, see game.js CARRY). Used only for the player's farm work, the crowd keeps its own grips. */
  const GR = {
    Crate_Wooden: { j: 'Spine1', mode: 'yaw', off: [0, -.06, .32], s: .5 }, FarmCrate_Carrot: { j: 'Spine1', mode: 'yaw', off: [0, -.2, .34], s: .85 }, FarmCrate_Empty: { j: 'Spine1', mode: 'yaw', off: [0, -.2, .34], s: .85 },
    Barrel: { j: 'Spine1', mode: 'yaw', off: [0, -.16, .33], s: .5 }, Bag: { j: 'Spine1', mode: 'yaw', off: [0, -.16, .32], s: .62 }, Bucket_Wooden_1: { j: 'Spine1', mode: 'yaw', off: [0, -.42, .3], s: .8 }
  };
  const gripS = name => { const g = GR[name] || FXo().GRIP[name]; return (g && g.s || 1) * WS(); };
  const sz = name => FXo().size(name);
  /* slot k of a stack: world [x, y, z] */
  function slot(sp, name, k) {
    const [px, pz] = sp.pile, s = gripS(name), d = sz(name), w = (d[0] || .6) * s, h = (d[1] || .6) * s;
    let lx = 0, lz = 0, ly = 0;
    if (sp.lay === 'crates') { const col = k % 3 - 1, layer = Math.floor(k / 3) % 2; lx = col * (w + .08); ly = layer * h; }
    else if (sp.lay === 'row') { const col = k % 4 - 1.5, rowi = Math.floor(k / 4); lx = col * (w + .1); lz = rowi * (w * .5 + .1); }
    else if (sp.lay === 'cart') { const cols = Math.max(2, Math.floor(.78 / (w + .04))), col = k % cols - (cols - 1) / 2, layer = Math.floor(k / cols) % 2; lz = .16 + col * (w + .04); ly = .86 * 1.2 * WS() + layer * h; }
    const [wx, wz] = W(px + lx, pz + lz); return [wx, gh(wx, wz) + ly, wz];
  }
  const keepOn = (x, y, z, name, yaw) => { const FX = FXo(), a = FX.prop(name); if (!a) return null; FX.place(a, x, y, z, yaw || 0, gripS(name)); return a; };
  function spawn(name, pos, yaw) { const a = keepOn(pos[0], pos[1], pos[2], name, yaw); if (a) things.push(a); return a; }
  function stackInit() {
    const FX = FXo(); J.piles = {}; J.cartA = null;
    // a cart at the gate to load
    if (J.usesCart) { const a = FX.prop('Stall_Cart_Empty'); if (a) { const px = C().x - 17.6, pz = C().z; FX.place(a, px, gh(px, pz), pz, Math.PI / 2, 1.2 * WS()); things.push(a); J.cartA = a; } }
    for (const l of J.job.legs) {
      const fromKey = typeof l.from === 'string' ? l.from : null;
      if (fromKey && fromKey !== 'trough') { const sp = SP[fromKey]; const P = J.piles[fromKey] = J.piles[fromKey] || { items: [], name: l.prop, base: 0 }; const need = l.n + 2; for (let k = 0; k < need; k++) { P.items.push(spawn(l.prop, slot(sp, l.prop, k), sy(fromKey) * .7 + k * 1.3)); } P.sp = sp; P.name = l.prop; P.cnt = need; }
      if (fromKey === 'trough') { J.bucket = spawn(l.prop, slot(SP.trough, l.prop, 0), .6); }
      if (l.pick) { J.beds = J.beds || {}; for (let r = 0; r < l.n; r++) { const bs = spotOf(l.from, r); if (!J.beds[bs.bed]) J.beds[bs.bed] = spawn('FarmCrate_Empty', (() => { const [x, z] = W(bs.pile[0], bs.pile[1]); return [x, gh(x, z), z]; })(), 1.57); } }
    }
    for (const l of J.job.legs) { const t = typeof l.to === 'string' ? l.to : null; if (t) { J.dst = J.dst || {}; J.dst[t] = J.dst[t] || { n: 0 }; } }
  }
  function clearThings() { const FX = FXo(); for (const a of things) { try { FX.release(a); } catch (e) { } } things = []; tw = []; if (J) { J.piles = {}; J.bucket = null; } }

  /* ---------------- little tweens: a prop travels from the pile to the chest and from the chest to the stack ---------------- */
  FW.tick = function (dt) {
    const now = performance.now();
    for (let i = tw.length - 1; i >= 0; i--) { const t = tw[i], u = clamp((now - t.t0) / t.dur, 0, 1), e = u * u * (3 - 2 * u); const x = t.f[0] + (t.to[0] - t.f[0]) * e, y = t.f[1] + (t.to[1] - t.f[1]) * e + Math.sin(Math.PI * e) * t.arc, z = t.f[2] + (t.to[2] - t.f[2]) * e; FXo().place(t.a, x, y, z, t.yaw, t.s); if (u >= 1) tw.splice(i, 1); }
    const a = actor(); if (a) { const want = J && J.h ? 1 : 0; a.carryW = a.carryW || 0; a.carryW += clamp(want - a.carryW, -dt * 3.2, dt * 3.2); }
  };
  const actor = () => S.actors && S.actors.player;
  let installed = false;
  function install() {
    if (installed) return; const FX = FXo(); if (!FX) return; installed = true; const orig = FX.onPose;
    FX.onPose = function (a, M, mm) { orig(a, M, mm); const hs = a.held; if (!hs) return; const now = performance.now(); for (const h of hs) { const t = h.tw; if (!t || !h.actor || !h.actor.mat) continue; const u = clamp((now - t.t0) / t.dur, 0, 1), e = u * u * (3 - 2 * u), m = h.actor.mat; for (let k = 0; k < 3; k++) m[12 + k] = t.f[k] + (m[12 + k] - t.f[k]) * e; m[13] += Math.sin(Math.PI * e) * t.arc; h.actor.x = m[12]; h.actor.z = m[14]; if (u >= 1) h.tw = null; } };
  }

  /* ---------------- HUD ---------------- */
  const css = `
.fw-pill{position:fixed;left:26vw;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:31;display:none;align-items:center;gap:8px;padding:6px 6px 6px 12px;width:31vw;max-width:340px;box-sizing:border-box;background:linear-gradient(180deg,rgba(32,22,14,.94),rgba(14,10,7,.94));border:1px solid rgba(201,164,92,.7);box-shadow:0 4px 18px rgba(0,0,0,.55);color:#f0e2bd;font-family:'Barlow Condensed','Barlow',system-ui,sans-serif}
.fw-pill.on{display:flex}
.fw-pill b{display:block;font:600 11px/1 'Barlow Condensed',sans-serif;letter-spacing:.22em;color:#c9a45c;margin-bottom:3px}
.fw-pill>div{min-width:0;flex:1}.fw-pill span{display:block;font:500 13px/1.15 'Barlow',sans-serif}
.fw-pill i{display:block;margin-top:5px;height:4px;background:rgba(255,255,255,.12)}.fw-pill i u{display:block;height:100%;width:0;background:linear-gradient(90deg,#8b2a20,#e5c77a);text-decoration:none}
.fw-pill button{flex:none;min-width:40px;height:34px;padding:0 6px;border:1px solid rgba(201,164,92,.55);background:rgba(0,0,0,.35);color:#e8dcc4;font:600 12px 'Barlow Condensed',sans-serif;letter-spacing:.12em;cursor:pointer}
.fw-bc{position:fixed;left:0;top:0;z-index:5;display:none;pointer-events:none;transform:translate(-50%,-50%);text-align:center;font-family:'Barlow Condensed',sans-serif;color:#f6e7b8;text-shadow:0 1px 4px #000,0 0 8px #000}
.fw-bc.on{display:block}
.fw-bc u{display:block;width:26px;height:26px;margin:0 auto 3px;transform:rotate(45deg);border:2px solid #e5c77a;background:rgba(139,42,32,.75);box-shadow:0 0 14px rgba(229,199,122,.8);animation:fwb 1.3s ease-in-out infinite;text-decoration:none}
.fw-bc em{display:block;font:600 13px/1 'Barlow Condensed',sans-serif;letter-spacing:.14em;font-style:normal}
@keyframes fwb{50%{transform:rotate(45deg) scale(1.16)}}`;
  function ensureUI() {
    if (pill) return; const st = doc.createElement('style'); st.textContent = css; doc.head.appendChild(st);
    pill = el('div', 'fw-pill'); const t = el('div'); t.append(el('b', '', 'FARM WORK'), el('span'), el('i')); t.lastChild.append(el('u')); const x = el('button', '', 'GIVE UP'); x.type = 'button'; x.onclick = () => FW.cancel(true); pill.append(t, x); doc.body.appendChild(pill);
    beacon = el('div', 'fw-bc'); beacon.append(el('u'), el('em')); doc.body.appendChild(beacon);
  }

  /* ---------------- the job ---------------- */
  const curLeg = () => J.job.legs[J.li];
  function target() {                                    // where to go, and what to do there
    const l = curLeg(), r = J.r;
    if (J.ph === 'a') { const sp = spotOf(l.from, r); const again = !!(J.h && l.keep); return { sp, v: again ? (l.refill || l.lift) : l.lift, clip: l.pick ? 'N:harvest' : 'N:pick_up', t: l.pick ? 2.3 : 1.2, name: sp.n }; }
    const sp = spotOf(l.to, r); return { sp, v: l.put, clip: l.putClip || 'N:interact', t: l.putT || 1.0, name: sp.n };
  }
  function hud() {
    if (!J || !pill || J.li >= J.job.legs.length) return; const l = curLeg(), tg = target(), done = J.job.legs.slice(0, J.li).reduce((a, x) => a + x.n, 0) + J.r, tot = FW.total(J.job);
    const what = J.ph === 'a' ? (J.h && l.keep ? 'Back to ' + SP.trough.n : 'Go to ' + (l.pick ? 'the bed' : tg.name)) : 'Take it to ' + tg.name;
    pill.querySelector('span').textContent = l.t + ' ' + Math.min(J.r + 1, l.n) + '/' + l.n + ' — ' + what; pill.querySelector('u').style.width = Math.round(done / tot * 100) + '%';
  }
  FW.active = () => !!J;
  FW.state = () => J ? { id: J.id, leg: J.li, rep: J.r, phase: J.ph, held: !!J.h, busy: J.busy } : null;
  FW.things = () => things.length;
  FW.stand = () => { if (!J || J.li >= J.job.legs.length) return null; const t = target(); return W(t.sp.stand[0], t.sp.stand[1]); };
  FW.begin = function (id) {
    const job = FW.JOBS[id]; if (!job || J) return false; clearThings(); ensureUI(); install(); const FX = FXo(); if (!FX || !FX.prop) return false;
    J = { id, job, li: 0, r: 0, ph: 'a', h: null, busy: false, t0: performance.now(), usesCart: job.legs.some(l => l.to === 'cart') };
    try { stackInit(); } catch (e) { clearThings(); J = null; return false; }
    hud(); pill.classList.add('on'); return true;
  };
  function dropHeld(toGround) { const a = actor(), FX = FXo(); if (a && FX && J && J.h) FX.drop(a, J.h); if (J) J.h = null; }
  FW.cancel = function (say) {
    if (!J) return; const a = actor(); try { dropHeld(); if (a) { a.forceClip = null; a.clipT = null; a.fade = .25; a.carryW = 0; } } catch (e) { }
    clearThings(); J = null; if (pill) pill.classList.remove('on'); if (beacon) beacon.classList.remove('on');
    if (say) try { S.ui && S.ui.toast && S.ui.toast('You put the work down. Wendel will find someone else for it.', 2600); } catch (e) { }
  };
  const holdPos = a => { const h = J.h; return h && h.actor && h.actor.mat ? [h.actor.mat[12], h.actor.mat[13], h.actor.mat[14]] : [a.x, (a.gy || 0) + 1.0, a.z]; };
  function doAct() {
    if (!J || J.busy) return; const l = curLeg(), tg = target(), a = actor(), FX = FXo(); if (!a) return; J.busy = true;
    const me = S.debug.G.pos(), [wx, wz] = W(tg.sp.pile ? tg.sp.pile[0] : tg.sp.stand[0], tg.sp.pile ? tg.sp.pile[1] : tg.sp.stand[1]); root.__st && (root.__st.wyaw = Math.atan2(wx - me.x, wz - me.z));
    a.forceClip = [tg.clip, 1]; a.clipT = null; a.clipBlend = 0; a.fade = .2; const j0 = J, ms = Math.round(tg.t * 1000), now = () => J === j0;
    const done = () => { if (!now()) return; a.forceClip = null; a.clipT = null; a.fade = .25; j0.busy = false; if (j0.li >= j0.job.legs.length) finish(); else hud(); };
    if (J.ph === 'a') {
      const refill = !!(J.h && l.keep);
      if (l.pick) {                                                              // the tray beside the bed: you pick the crop into it, then lift it
        setTimeout(() => { if (!now()) return; const bed = J.beds && J.beds[tg.sp.bed]; if (bed) { const at = [bed.mat[12], bed.mat[13], bed.mat[14]], FXx = FX; FXx.release(bed); const i = things.indexOf(bed); if (i >= 0) things.splice(i, 1); J.beds[tg.sp.bed] = spawn('FarmCrate_Carrot', at, 1.57); } }, ms * .86);
        setTimeout(() => { if (!now()) return; a.forceClip = ['N:pick_up', 1]; a.clipT = null; a.clipBlend = 0; a.fade = .2; const bed = J.beds[tg.sp.bed], from = bed ? [bed.mat[12], bed.mat[13], bed.mat[14]] : holdPos(a); setTimeout(() => { if (!now()) return; if (bed) { FX.release(bed); const i = things.indexOf(bed); if (i >= 0) things.splice(i, 1); delete J.beds[tg.sp.bed]; } liftHeld(a, l, from, 600); }, 520); setTimeout(() => { J.ph = 'b'; done(); }, 1150); }, ms);
        return;
      }
      setTimeout(() => {
        if (!now()) return;
        if (!refill) { const P = J.piles[l.from], top = P && P.items.pop(), from = top && top.mat ? [top.mat[12], top.mat[13], top.mat[14]] : holdPos(a); if (top) { FX.release(top); const i = things.indexOf(top); if (i >= 0) things.splice(i, 1); } else if (l.from === 'trough' && J.bucket) { const b = J.bucket; FX.release(b); const i = things.indexOf(b); if (i >= 0) things.splice(i, 1); J.bucket = null; } liftHeld(a, l, from, ms * .5); }
      }, ms * .45);
      setTimeout(() => { if (!now()) return; J.ph = 'b'; done(); }, ms);
    } else {
      setTimeout(() => { if (!now()) return; if (l.putClip === 'N:water') return; setDown(a, l, tg); }, ms * .42);
      setTimeout(() => {
        if (!now()) return;
        if (l.keep && J.r + 1 < l.n) { J.r++; J.ph = 'a'; }                      // the bucket stays in your hand: back to the trough to fill it
        else { if (l.putClip === 'N:water') setDown(a, l, tg, true); J.r++; J.ph = 'a'; }
        if (J.r >= l.n) { J.li++; J.r = 0; J.ph = 'a'; if (J.li < J.job.legs.length) { /* next leg */ } }
        done();
      }, ms);
    }
  }
  function liftHeld(a, l, from, dur) { const FX = FXo(); if (J.h) return; const h = FX.hold(a, l.prop); if (!h) return; if (GR[l.prop]) h.grip = GR[l.prop]; a.onPose = FX.onPose; h.tw = { f: from, t0: performance.now(), dur: dur || 550, arc: .18 }; J.h = h; }
  function setDown(a, l, tg, ground) {
    const FX = FXo(); if (!J.h) return; const from = holdPos(a), name = l.prop; FX.drop(a, J.h); J.h = null; let to, yaw = Math.random() * 6;
    if (ground) { const [x, z] = W(tg.sp.stand[0] + .55, tg.sp.stand[1] + (tg.sp.bed < 6 ? -.0 : 0)); to = [x, gh(x, z), z]; }
    else { const key = typeof l.to === 'string' ? l.to : null, D = key && J.dst[key]; if (D) { to = slot(SP[key], name, D.n++); } else { const [x, z] = W(tg.sp.stand[0] + .5, tg.sp.stand[1]); to = [x, gh(x, z), z]; } }
    const act = keepOn(from[0], from[1], from[2], name, yaw); if (!act) return; things.push(act); tw.push({ a: act, f: from, to, t0: performance.now(), dur: 480, arc: .22, yaw, s: gripS(name) });
  }
  async function finish() {
    const j = J, secs = (performance.now() - j.t0) / 1000, fast = secs <= FW.par(j.job); dropHeld(); const a = actor(); if (a) { a.carryW = 0; }
    J = null; if (pill) pill.classList.remove('on'); if (beacon) beacon.classList.remove('on');
    const St = S.stable; if (St && St.complete) await St.complete(j.id, fast); setTimeout(() => { if (!J) clearThings(); }, 400);
  }
  FW.finishNow = finish;
  FW.prompt = function (me) {
    if (!J || !me) return null; ensureUI(); const play = S.fsm && S.fsm.is('play'); pill.classList.toggle('on', !!play); FW.tick(1 / 60);
    if (J.li >= J.job.legs.length) return null;
    const tg = target(), [wx, wz] = W(tg.sp.stand[0], tg.sp.stand[1]), d = Math.hypot(me.x - wx, me.z - wz), G = S.debug.G;
    if (play) {
      const pr = G.project(wx, G.gh(wx, wz) + 2.0, wz), Wd = root.innerWidth, H = root.innerHeight;
      if (pr) {
        let nx = pr.cx / pr.cw, ny = pr.cy / pr.cw, x, y;
        if (pr.cw <= 0 || Math.abs(nx) > 1.02 || Math.abs(ny) > 1.02) {
          if (pr.cw <= 0) { nx = -pr.cx; ny = -pr.cy; } let dx = nx, dy = -ny; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
          const s = Math.min((Wd / 2 - 56) / Math.max(Math.abs(dx), 1e-6), (H / 2 - 84) / Math.max(Math.abs(dy), 1e-6)); x = Wd / 2 + dx * s; y = H / 2 + dy * s;
        } else { x = (nx * .5 + .5) * Wd; y = (1 - (ny * .5 + .5)) * H; }
        beacon.style.left = x.toFixed(1) + 'px'; beacon.style.top = y.toFixed(1) + 'px'; beacon.querySelector('em').textContent = Math.round(d) + ' m'; beacon.classList.toggle('on', d > 2.4);
      } else beacon.classList.remove('on');
    } else beacon.classList.remove('on');
    if (J.busy || d > 1.7) return null;
    return { label: tg.v + '  ·  ' + Math.min(J.r + 1, curLeg().n) + ' of ' + curLeg().n, run: doAct };
  };
  S.on && S.on('state:reset', () => FW.cancel(false));
  if (typeof module !== 'undefined' && module.exports) module.exports = FW;
})(typeof window !== 'undefined' ? window : globalThis);
