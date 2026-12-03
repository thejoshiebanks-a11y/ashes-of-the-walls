/* Ashes of the Walls — footsteps that follow the feet.
   The engine calls a.onPose(actor, model, matrix) right after every skinned actor's pose is built. Here the two ankle joints are read in world space; a step is sounded at the moment a foot
   comes down onto the ground (it was lifted, now it is low again and still falling) — so a run of five strides gives five sounds, each exactly when that shoe lands, at any frame rate and any speed.
   The person you control is heard fully; people near you are heard softly, fading with distance. Also records each actor's real head height (a._hy) and ground (a._gy) for the conversation camera. */
(function (root) {
  'use strict';
  const S = root.STORY, ST = S.steps = { ok: false, lastPlayer: 0, count: 0, playerGround: true };
  const NOW = () => (root.performance ? root.performance.now() : Date.now()) / 1000;
  let budgetT = 0, budgetN = 0;
  const wp = (M, mm, i) => { const w = M.W[i]; return mm[1] * w[12] + mm[5] * w[13] + mm[9] * w[14] + mm[13]; };
  function foot(fs, y, h, t) {                                           // one foot: returns true on the frame it lands
    const dt = Math.min(.1, Math.max(.001, t - (fs.t || t - .016))); fs.t = t;
    if (fs.mn === undefined) { fs.mn = fs.mx = y; fs.up = false; }
    const k = Math.min(1, dt * 1.6);                                     // slow envelopes of this foot's own lowest / highest height
    fs.mn = y < fs.mn ? y : fs.mn + (y - fs.mn) * k; fs.mx = y > fs.mx ? y : fs.mx + (y - fs.mx) * k;
    const r = fs.mx - fs.mn; if (r < .03 * h) { fs.up = false; fs.v = y; return false; }                  // barely lifting: standing still
    const lo = fs.mn + r * .3, hi = fs.mn + r * .55, vy = (y - (fs.v === undefined ? y : fs.v)) / dt; fs.v = y;
    if (y > hi) { fs.up = true; return false; }
    if (fs.up && y < lo && vy <= 0) { fs.up = false; return true; }
    return false;
  }
  /* the hook; install with ST.attach(actor) (or let crowd_fx call ST.sense for civilians) */
  ST.sense = function (a, M, mm) {
    if (!M || !M.W || !mm) return;
    if (S.mouth) S.mouth.pose(a, M, mm);                                   // talking mouth (js/story/mouth.js)
    if (a._li === undefined) { a._li = M.id('Bip001 L Foot'); a._ri = M.id('Bip001 R Foot'); a._hi = M.id('Bip001 Head'); }
    if (a._li < 0 || a._ri < 0) return; ST.ok = true;
    const t = NOW(), gy = a.gy === undefined ? 0 : a.gy;
    if (a._hi >= 0) { a._hy = wp(M, mm, a._hi); a._gy = gy; }
    const hh = Math.max(.3, (a._hy || gy + 1.2) - gy);                    // body height from the real skeleton
    const q = a.isPlayer && ST.pos ? ST.pos() : [a.x, a.z], px = a._sx === undefined ? q[0] : a._sx, pz = a._sz === undefined ? q[1] : a._sz, dtp = Math.max(.001, t - (a._st || t - .016));
    const sp = Math.hypot(q[0] - px, q[1] - pz) / dtp; a._sx = q[0]; a._sz = q[1]; a._st = t; a._spd = (a._spd || 0) + (sp - (a._spd || 0)) * Math.min(1, dtp * 10);
    if (a._spd < .12 * hh) { a._fl = a._fr = null; return; }
    a._fl = a._fl || {}; a._fr = a._fr || {};
    const l = foot(a._fl, wp(M, mm, a._li), hh, t), r = foot(a._fr, wp(M, mm, a._ri), hh, t);
    if (!l && !r) return;
    if (a.isPlayer) { if (!ST.playerGround) return; ST.lastPlayer = t; ST.count++; ST.onStep && ST.onStep(a, a._spd / hh > 1.9, hh); return; }
    const me = ST.pos ? ST.pos() : S.actors && S.actors.player && [S.actors.player.x, S.actors.player.z]; if (!me) return;                 // people near you
    const d = Math.hypot(a.x - me[0], a.z - me[1]); if (d > 13) return;
    if (t - budgetT > .1) { budgetT = t; budgetN = 0; } if (++budgetN > 3) return;                         // never more than a few at once: no clutter, no cost
    const run = a._spd / hh > 1.9, vol = Math.pow(1 - d / 13, 1.6) * .42; if (vol > .015 && S.audio && S.audio.foot) S.audio.foot(run, Math.max(.6, Math.min(1.2, hh / 1.4)), vol);
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = ST;
})(typeof window !== 'undefined' ? window : globalThis);
