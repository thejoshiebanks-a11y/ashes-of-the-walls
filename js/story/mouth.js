/* Ashes of the Walls — talking mouths.
   The character models have no mouth shapes (the mouth is painted into the face), so a person who is speaking could never be seen to speak. This draws a small anime-style open mouth exactly on the speaker's
   mouth: its place is found in the model itself (the creator faces carry a real "FaceN_Mouth" mesh; the other bodies get it from the head vertices), it follows the head through every nod, turn and camera move
   (placed from the finished pose each frame), and it opens and closes in syllables while the person talks and rests closed between phrases. It is one small element per speaker (at most four), drawn only when the
   speaker is near the camera and facing it, so it costs nothing anywhere else. */
(function (root) {
  'use strict';
  const S = root.STORY, MO = S.mouth = { max: 4, shown: 0 };
  let layer = null; const live = [];
  const NOW = () => (root.performance ? root.performance.now() : Date.now()) / 1000;
  function ensure() {
    if (layer || !root.document) return layer; layer = root.document.createElement('div'); layer.id = 'sv-mouths';
    layer.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:5;overflow:hidden'; root.document.body.appendChild(layer); return layer;
  }
  function makeEl() {
    const e = root.document.createElement('div');
    e.style.cssText = 'position:absolute;left:0;top:0;width:100px;height:100px;margin:0;pointer-events:none;transform-origin:50% 50%;display:none;will-change:transform';
    const m = root.document.createElement('div');
    m.style.cssText = 'position:absolute;inset:0;border-radius:50%;background:linear-gradient(#f1e8dc 0,#f1e8dc 15%,rgba(241,232,220,0) 27%),radial-gradient(ellipse at 50% 78%,#b8575a 0,#7d2b2f 30%,#3f0f13 62%,#1e070a 100%);box-shadow:0 0 0 7px rgba(130,58,56,.62),0 0 0 9px rgba(60,20,20,.35)';
    e.appendChild(m); return e;
  }
  const fromPool = () => { const l = ensure(); if (!l) return null; for (const o of live) if (!o.a) return o; if (live.length >= MO.max) return null; const o = { el: makeEl(), a: null, t: 0 }; l.appendChild(o.el); live.push(o); return o; };
  /* is this person talking right now? (the line being spoken to you, or a chat in the street / at a table) */
  MO.speaking = a => !!(a.speakOn || (!a._dlg && a.cr && a.cr.clip && /talk/.test(a.cr.clip) && a.cr.state !== 'sleeping'));   // in a conversation with you only the real voice moves the mouth
  /* syllables: ~5 per second grouped into words and phrases, with breaths; each speaker has their own phase */
  MO.open = (a, t) => {
    const ph = a._mph === undefined ? (a._mph = Math.random() * 20) : a._mph, u = t + ph, TAU = 6.2832;
    const syl = Math.max(0, Math.sin(u * TAU * (4.6 + .8 * Math.sin(u * .9)))), word = .5 + .5 * Math.sin(u * TAU * 1.15 + 1.3), breath = Math.sin(u * TAU * .31) > -.8 ? 1 : 0, big = .55 + .45 * Math.max(0, Math.sin(u * TAU * .53 + 2));
    return Math.min(1, Math.pow(syl, .75) * (.35 + .65 * word) * big * breath * 1.15);
  };
  /* pure: where is the mouth on screen? returns {x, y, rx, ry, ux, uy, f} (centre, half-width vector, full-open half-height vector in px; f = how squarely the face looks at the camera) or null */
  MO.project = (anchor, jointIdx, M, mm, vp, camPos, W, H) => {
    const s = M.S, o = jointIdx * 16, c = anchor.c, w = anchor.w;
    const wp = (x, y, z) => { const mx = s[o] * x + s[o + 4] * y + s[o + 8] * z + s[o + 12], my = s[o + 1] * x + s[o + 5] * y + s[o + 9] * z + s[o + 13], mz = s[o + 2] * x + s[o + 6] * y + s[o + 10] * z + s[o + 14];
      return [mm[0] * mx + mm[4] * my + mm[8] * mz + mm[12], mm[1] * mx + mm[5] * my + mm[9] * mz + mm[13], mm[2] * mx + mm[6] * my + mm[10] * mz + mm[14]]; };
    const sc = P => { const cx = vp[0] * P[0] + vp[4] * P[1] + vp[8] * P[2] + vp[12], cy = vp[1] * P[0] + vp[5] * P[1] + vp[9] * P[2] + vp[13], cw = vp[3] * P[0] + vp[7] * P[1] + vp[11] * P[2] + vp[15]; if (cw < .02) return null; return [(cx / cw * .5 + .5) * W, (1 - (cy / cw * .5 + .5)) * H]; };
    const C = wp(c[0], c[1], c[2]), R = wp(c[0] + w * .5, c[1], c[2]), U = wp(c[0], c[1] + w * .5, c[2]), F = wp(c[0], c[1], c[2] + w);
    const pc = sc(C), pr = sc(R), pu = sc(U); if (!pc || !pr || !pu) return null;
    const fx = F[0] - C[0], fy = F[1] - C[1], fz = F[2] - C[2], cx = camPos[0] - C[0], cy = camPos[1] - C[1], cz = camPos[2] - C[2], f = (fx * cx + fy * cy + fz * cz) / ((Math.hypot(fx, fy, fz) * Math.hypot(cx, cy, cz)) || 1);
    return { x: pc[0], y: pc[1], rx: pr[0] - pc[0], ry: pr[1] - pc[1], ux: pu[0] - pc[0], uy: pu[1] - pc[1], f, dist: Math.hypot(cx, cy, cz) };
  };
  MO.pose = function (a, M, mm) {                                             // called by the engine right after the pose is built (through S.steps.sense)
    const o = a._mo; if (!MO.speaking(a)) { if (o) { o.a = null; o.el.style.display = 'none'; a._mo = null; } return; }
    const mi = M.mouth; if (!mi) return; const an = (a.faceIdx !== undefined && mi.f && mi.f[a.faceIdx]) || mi.g; if (!an) return;
    const E = root.__E, vp = E && E.vp, cam = E && E.camPos; if (!vp || !cam || !root.document) return;
    const dx = cam[0] - mm[12], dz = cam[2] - mm[14]; if (dx * dx + dz * dz > 49) { if (o) { o.a = null; o.el.style.display = 'none'; a._mo = null; } return; }
    const t = NOW(), q = MO.project(an, mi.j, M, mm, vp, cam, root.innerWidth, root.innerHeight); let slot = o;
    if (!q || q.f < .3) { if (slot) slot.el.style.display = 'none'; return; }
    if (!slot) { slot = fromPool(); if (!slot) return; slot.a = a; a._mo = slot; }
    if (q.dist > 2.2 && (a._mc = (a._mc || 0) + 1) % 8 === 1) { try { const W = root.__world, dd = q.dist, h = W && W.cast ? W.cast(cam, [(mm[12] - cam[0]) / dd, (mm[13] + 1 - cam[1]) / dd, (mm[14] - cam[2]) / dd], dd - .3) : null; a._mocc = !!(h && h.t != null && h.t < dd - .45); } catch (e) { a._mocc = false; } }
    if (a._mocc && q.dist > 2.2) { slot.el.style.display = 'none'; return; }
    const op = MO.open(a, t); a._mv = (a._mv || 0) + (op - (a._mv || 0)) * .55; const v = a._mv;
    const rx = q.rx * .85, ry = q.ry * .85, hw = Math.hypot(rx, ry); if (hw < 2 || v < .07 || hw > 260) { slot.el.style.display = 'none'; return; }
    const k = .26 + .74 * v;                                                  // never a full circle: a mouth, not a hole
    const ux = q.ux * k * .62, uy = q.uy * k * .62;
    slot.t = t; const e = slot.el; e.style.display = 'block';
    e.style.transform = 'translate(' + (q.x - 50).toFixed(1) + 'px,' + (q.y - 50).toFixed(1) + 'px) matrix(' + (rx / 50).toFixed(4) + ',' + (ry / 50).toFixed(4) + ',' + (-ux / 50).toFixed(4) + ',' + (-uy / 50).toFixed(4) + ',0,0)';
    e.firstChild.style.boxShadow = '0 0 0 ' + Math.max(4, 7 * (1 - v * .3)).toFixed(1) + 'px rgba(130,58,56,.62),0 0 0 ' + (Math.max(4, 7 * (1 - v * .3)) + 2).toFixed(1) + 'px rgba(60,20,20,.35)';
  };
  if (root.setInterval) setInterval(() => { const t = NOW(); for (const o of live) if (o.a && t - o.t > .25) { o.el.style.display = 'none'; if (o.a._mo === o) o.a._mo = null; o.a = null; } MO.shown = live.filter(o => o.a).length; }, 200);
  MO.clear = () => { for (const o of live) { o.el.style.display = 'none'; if (o.a) o.a._mo = null; o.a = null; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = MO;
})(typeof window !== 'undefined' ? window : globalThis);
