/* Ashes of the Walls — real farm work for the stable (0.9.75).
   The stable jobs are no longer a button to tap: you walk the farm and carry things with your own hands.
   A job is a list of legs. A leg is "lift something at A, take it to B" repeated n times (crates from the barn to the cart, sacks from the shed to the yard, a bucket from the trough to the beds, a crop
   from a bed to a crate at the stall). You really hold the prop (it rides on your body like every carried prop in the district), a gold beacon shows where to go, and the prompt appears only at the
   spot. Quick, clean work pays a quarter more. Ranks, xp, pay and the five-jobs-a-day rule stay in stable.js (St.finishJob). */
(function (root) {
  'use strict';
  const S = root.STORY, FW = S.farmwork = {}, doc = root.document;
  const el = (t, c, x) => { const e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  /* field-local spots (metres from the farm centre, the same frame as farm.js). Every spot is clear of the solid boxes in F.localBoxes. */
  const SP = {
    barn:   { x: -11.0, z: -3.5, n: 'the barn door' },
    shed:   { x: -15.0, z: 7.2,  n: 'the shed' },
    cart:   { x: -17.0, z: 5.0,  n: 'the market cart at the gate' },
    stall:  { x: -9.4,  z: 4.6,  n: 'the stall' },
    yard:   { x: -6.4,  z: 1.4,  n: 'the stable yard' },
    trough: { x: -3.3,  z: -10.6, n: 'the water trough' }
  };
  const BED = i => ({ x: 6, z: [-11, -9, -7, -5, -3, -1, 8.6, 10.6][i] + (i < 6 ? 1.15 : -1.15), n: 'the bed' });   // stand beside the furrow, not on the crop
  const at = (s, v, clip, t) => Object.assign({}, s, { v, clip, t });
  const LIFT = (s, v) => at(s, v, 'N:pick_up', 1.15), SET = (s, v) => at(s, v, 'N:interact', .95);
  /* the jobs, by id (the ranks and pay live in stable.js; each job there names one of these) */
  FW.JOBS = {
    crates: { title: 'Crates from the barn to the cart', legs: [{ t: 'Carry the crates', verb: 'Carry', n: 4, prop: 'FarmCrate_Empty', a: [LIFT(SP.barn, 'Lift a crate')], b: [SET(SP.cart, 'Stack it on the cart')] }] },
    trough: { title: 'Water the beds', legs: [{ t: 'Water the beds', verb: 'Water', n: 4, prop: 'Bucket_Wooden_1', keep: true, a: [LIFT(SP.trough, 'Fill the bucket')], b: [3, 4, 5, 6].map(i => at(BED(i), 'Water the bed', 'N:water', 2.3)) }] },
    harvest: { title: 'Bring in the harvest', legs: [{ t: 'Pick the beds', verb: 'Pick', n: 3, prop: 'FarmCrate_Carrot', a: [0, 2, 4].map(i => at(BED(i), 'Pick the crop', 'N:harvest', 2.3)), b: [SET(SP.stall, 'Stack the crate at the stall')] }] },
    sacks: { title: 'Sacks from the shed to the yard', legs: [{ t: 'Carry the sacks', verb: 'Carry', n: 5, prop: 'Bag', a: [LIFT(SP.shed, 'Shoulder a sack')], b: [SET(SP.yard, 'Set the sack down')] }] },
    cart: { title: 'Load the market cart', legs: [{ t: 'Barrels to the cart', verb: 'Roll', n: 3, prop: 'Barrel', a: [LIFT(SP.shed, 'Lift a barrel')], b: [SET(SP.cart, 'Stand it on the cart')] }, { t: 'Crates to the cart', verb: 'Carry', n: 4, prop: 'FarmCrate_Empty', a: [LIFT(SP.barn, 'Lift a crate')], b: [SET(SP.cart, 'Stack it on the cart')] }] },
    water: { title: 'The long water round', legs: [{ t: 'Water every bed', verb: 'Water', n: 6, prop: 'Bucket_Wooden_1', keep: true, a: [LIFT(SP.trough, 'Fill the bucket')], b: [0, 1, 2, 3, 4, 5].map(i => at(BED(i), 'Water the bed', 'N:water', 2.3)) }] },
    market: { title: 'A full load for market', legs: [{ t: 'Pick the beds', verb: 'Pick', n: 4, prop: 'FarmCrate_Carrot', a: [1, 3, 5, 7].map(i => at(BED(i), 'Pick the crop', 'N:harvest', 2.3)), b: [SET(SP.cart, 'Stack the crate on the cart')] }, { t: 'Crates from the barn', verb: 'Carry', n: 4, prop: 'Crate_Wooden', a: [LIFT(SP.barn, 'Lift a crate')], b: [SET(SP.cart, 'Stack it on the cart')] }] },
    stores: { title: 'Stock the stable stores', legs: [{ t: 'Sacks to the yard', verb: 'Carry', n: 4, prop: 'Bag', a: [LIFT(SP.shed, 'Shoulder a sack')], b: [SET(SP.yard, 'Set the sack down')] }, { t: 'Barrels to the stall', verb: 'Roll', n: 3, prop: 'Barrel', a: [LIFT(SP.barn, 'Lift a barrel')], b: [SET(SP.stall, 'Stand it by the stall')] }, { t: 'Water the beds', verb: 'Water', n: 3, prop: 'Bucket_Wooden_1', keep: true, a: [LIFT(SP.trough, 'Fill the bucket')], b: [6, 7, 5].map(i => at(BED(i), 'Water the bed', 'N:water', 2.3)) }] },
    grand: { title: 'The harvest round', legs: [{ t: 'Pick the beds', verb: 'Pick', n: 4, prop: 'FarmCrate_Carrot', a: [0, 1, 4, 5].map(i => at(BED(i), 'Pick the crop', 'N:harvest', 2.3)), b: [SET(SP.stall, 'Stack the crate at the stall')] }, { t: 'Crates to the cart', verb: 'Carry', n: 4, prop: 'Crate_Wooden', a: [LIFT(SP.barn, 'Lift a crate')], b: [SET(SP.cart, 'Stack it on the cart')] }, { t: 'Water the beds', verb: 'Water', n: 4, prop: 'Bucket_Wooden_1', keep: true, a: [LIFT(SP.trough, 'Fill the bucket')], b: [2, 3, 6, 7].map(i => at(BED(i), 'Water the bed', 'N:water', 2.3)) }] }
  };
  let J = null, beacon = null, pill = null;
  const C = () => (S.farm && S.farm.C) || { x: -97, z: -255.5 };
  const wp = p => [C().x + p.x, C().z + p.z];
  const act = () => S.actors && S.actors.player;
  FW.active = () => !!J;
  FW.state = () => J ? { id: J.id, leg: J.li, rep: J.r, phase: J.ph, held: !!J.h, busy: J.busy } : null;
  FW.total = job => job.legs.reduce((a, l) => a + l.n, 0);
  /* par time: walking at 3.4 m/s between the spots plus each action, with 35% slack */
  FW.par = function (job) {
    let t = 0, px = SP.yard.x, pz = SP.yard.z;
    for (const l of job.legs) for (let r = 0; r < l.n; r++) { const a = l.a[r % l.a.length], b = l.b[r % l.b.length]; t += Math.hypot(a.x - px, a.z - pz) / 3.4 + a.t + Math.hypot(b.x - a.x, b.z - a.z) / 3.4 + b.t; px = b.x; pz = b.z; }
    return t * 1.35 + 8;
  };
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
  const cur = () => { const l = J.job.legs[J.li]; return { l, pt: (J.ph === 'a' ? l.a : l.b)[J.r % (J.ph === 'a' ? l.a.length : l.b.length)] }; };
  function hud() {
    if (!J || !pill || J.li >= J.job.legs.length) return; const { l, pt } = cur(), done = J.job.legs.slice(0, J.li).reduce((a, x) => a + x.n, 0) + J.r, tot = FW.total(J.job);
    const what = J.ph === 'a' ? (J.h && l.keep ? 'Go back to ' + SP.trough.n : 'Go to ' + pt.n) : 'Take it to ' + pt.n;
    pill.querySelector('span').textContent = l.t + ' ' + Math.min(J.r + 1, l.n) + '/' + l.n + ' — ' + what; pill.querySelector('u').style.width = Math.round(done / tot * 100) + '%';
  }
  FW.begin = function (id) {
    const job = FW.JOBS[id]; if (!job || J) return false; ensureUI(); J = { id, job, li: 0, r: 0, ph: 'a', h: null, busy: false, t0: performance.now() }; hud(); pill.classList.add('on'); return true;
  };
  function drop() { const a = act(), FX = S.crowd && S.crowd.fx; if (a && FX && J && J.h) FX.drop(a, J.h); if (J) J.h = null; }
  FW.cancel = function (say) {
    if (!J) return; const a = act(); try { drop(); if (a) { a.forceClip = null; a.clipT = null; a.fade = .25; } } catch (e) { } J = null; if (pill) pill.classList.remove('on'); if (beacon) beacon.classList.remove('on');
    if (say) try { S.ui && S.ui.toast && S.ui.toast('You put the work down. Wendel will find someone else for it.', 2600); } catch (e) { }
  };
  function doAct() {
    if (!J || J.busy) return; const { l, pt } = cur(), a = act(), FX = S.crowd && S.crowd.fx; if (!a) return; J.busy = true;
    const me = S.debug.G.pos(), [wx, wz] = wp(pt); root.__st && (root.__st.wyaw = Math.atan2(wx - me.x, wz - me.z));
    a.forceClip = [pt.clip, 1]; a.clipT = null; a.clipBlend = 0; a.fade = .2; const j0 = J;
    setTimeout(() => {
      if (J !== j0) return; a.forceClip = null; a.clipT = null; a.fade = .25;
      if (J.ph === 'a') { if (!J.h && FX) { try { J.h = FX.hold(a, l.prop); } catch (e) { J.h = null; } } J.ph = 'b'; }
      else if (l.keep && J.r + 1 < l.n) { J.r++; J.ph = 'a'; }                                 // keep the bucket: refill it
      else { drop(); J.r++; J.ph = 'a'; }
      if (J.r >= l.n) { drop(); J.li++; J.r = 0; J.ph = 'a'; }
      J.busy = false; if (J.li >= J.job.legs.length) finish(); else hud();
    }, Math.round(pt.t * 1000));
  }
  async function finish() {
    const j = J, secs = (performance.now() - j.t0) / 1000, fast = secs <= FW.par(j.job); J = null; if (pill) pill.classList.remove('on'); if (beacon) beacon.classList.remove('on');
    const St = S.stable; if (St && St.complete) await St.complete(j.id, fast);
  }
  FW.finishNow = finish;
  /* called every frame (through the stable's prompt hook) */
  FW.prompt = function (me) {
    if (!J || !me) return null; ensureUI(); const play = S.fsm && S.fsm.is('play'); pill.classList.toggle('on', !!play);
    const { pt } = cur(), [wx, wz] = wp(pt), d = Math.hypot(me.x - wx, me.z - wz), G = S.debug.G;
    if (play) {
      const pr = G.project(wx, G.gh(wx, wz) + 2.0, wz), W = root.innerWidth, H = root.innerHeight;
      if (pr) {
        let nx = pr.cx / pr.cw, ny = pr.cy / pr.cw, x, y;
        if (pr.cw <= 0 || Math.abs(nx) > 1.02 || Math.abs(ny) > 1.02) {
          if (pr.cw <= 0) { nx = -pr.cx; ny = -pr.cy; } let dx = nx, dy = -ny; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
          const s = Math.min((W / 2 - 56) / Math.max(Math.abs(dx), 1e-6), (H / 2 - 84) / Math.max(Math.abs(dy), 1e-6)); x = W / 2 + dx * s; y = H / 2 + dy * s;
        } else { x = (nx * .5 + .5) * W; y = (1 - (ny * .5 + .5)) * H; }
        beacon.style.left = x.toFixed(1) + 'px'; beacon.style.top = y.toFixed(1) + 'px'; beacon.querySelector('em').textContent = Math.round(d) + ' m'; beacon.classList.toggle('on', d > 2.4);
      } else beacon.classList.remove('on');
    } else beacon.classList.remove('on');
    if (J.busy || d > 1.7) return null;
    return { label: pt.v + '  ·  ' + Math.min(J.r + 1, cur().l.n) + ' of ' + cur().l.n, run: doAct };
  };
  S.on && S.on('state:reset', () => FW.cancel(false));
  if (typeof module !== 'undefined' && module.exports) module.exports = FW;
})(typeof window !== 'undefined' ? window : globalThis);
