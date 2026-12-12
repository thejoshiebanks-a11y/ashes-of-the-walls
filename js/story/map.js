/* Ashes of the Walls — district map: drawn from the real level data, pans and zooms with touch. */
(function (root) {
  'use strict';
  const S = root.STORY, M = S.map = {};
  const doc = root.document;
  let screenEl, cv, ctx, layer = null, view = { x: -60, z: -150, zoom: 1 }, ptrs = new Map(), pinch = null, src = null, raf = 0, drag = null, host = null, size = { w: 800, h: 400 };
  const BOUNDS = { x0: -385, x1: 385, z0: -510, z1: 245, ppm: 1.25 };

  M.build = function (UI) {
    const h = UI.h;
    cv = h('canvas', { class: 'sv-map-cv', 'aria-label': 'Map of Shiganshina District', role: 'img' });
    const zoomBtn = (t, f, lab) => h('button', { type: 'button', class: 'sv-ghost sv-map-z', 'aria-label': lab, onclick: f, text: t });
    screenEl = UI.addScreen('map', 'sv-map',
      cv,
      h('button', { type: 'button', class: 'sv-back sv-ghost', text: 'Close', onclick: () => UI._cb('closeMap') }),
      h('div', { class: 'sv-map-title' }, h('b', { text: 'Shiganshina District' }), h('span', { text: 'Wall Maria, year 845' })),
      h('div', { class: 'sv-map-ctl' }, zoomBtn('+', () => M.zoom(1.35), 'Zoom in'), zoomBtn('−', () => M.zoom(1 / 1.35), 'Zoom out'), zoomBtn('⌖', () => M.center(), 'Centre on me')),
      h('div', { class: 'sv-map-key' }, h('p', { class: 'sv-map-obj' }), h('p', { class: 'sv-map-hint', text: 'Drag to move. Pinch or use + and − to zoom.' })));
    ctx = cv.getContext && cv.getContext('2d');
    const down = e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, vx: view.x, vz: view.z }; if (ptrs.size === 2) { const p = [...ptrs.values()]; pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), z: view.zoom }; } };
    const move = e => {
      if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2 && pinch) { const p = [...ptrs.values()]; view.zoom = Math.max(0.5, Math.min(7, pinch.z * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / pinch.d)); }
      else if (drag) { const s = scale(); view.x = drag.vx - (e.clientX - drag.x) / s; view.z = drag.vz + (e.clientY - drag.y) / s; }
    };
    const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) drag = null; else { const p = [...ptrs.values()][0]; drag = { x: p.x, y: p.y, vx: view.x, vz: view.z }; } };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault && e.preventDefault(); M.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  };
  const scale = () => Math.min(size.w / (BOUNDS.x1 - BOUNDS.x0), size.h / (BOUNDS.z1 - BOUNDS.z0)) * 1.9 * view.zoom;
  M.zoom = f => { view.zoom = Math.max(0.5, Math.min(7, view.zoom * f)); };
  M.center = () => { const p = src && src.player(); if (p) { view.x = p.x; view.z = p.z; } };
  M.source = f => { src = f; };

  /* the aged recon map: drawn once from the real level data (houses, canal, forests, hills, the Wall ring and its gate) onto parchment, then reused every frame */
  const RING = [[88, 7], [187, 6], [255, -36], [266, -136], [253, -233], [210, -320], [140, -385], [50, -418], [-50, -418], [-140, -385], [-210, -320], [-253, -233], [-266, -136], [-254, -36], [-187, 6], [-88, 7]];
  const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function buildLayer() {
    const J = root.__PACK_JSON; if (!J || !doc.createElement) return null;
    const P = BOUNDS.ppm = 1.6, W = Math.ceil((BOUNDS.x1 - BOUNDS.x0) * P), Hh = Math.ceil((BOUNDS.z1 - BOUNDS.z0) * P), c = doc.createElement('canvas'); c.width = W; c.height = Hh;
    const g = c.getContext && c.getContext('2d'); if (!g) return null;
    const X = x => (x - BOUNDS.x0) * P, Z = z => (BOUNDS.z1 - z) * P, R = rnd(11);
    /* parchment: warm paper, soft stains, fibres */
    let gr = g.createRadialGradient(W / 2, Hh / 2, W * .1, W / 2, Hh / 2, W * .75); gr.addColorStop(0, '#d9c49a'); gr.addColorStop(.7, '#c7ae80'); gr.addColorStop(1, '#8e7248'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 70; i++) { const x = R() * W, y = R() * Hh, r = 30 + R() * 150; gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,86,40,' + (.05 + R() * .08) + ')'); gr.addColorStop(1, 'rgba(120,86,40,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.globalAlpha = .07; for (let i = 0; i < 1600; i++) { g.fillStyle = R() < .5 ? '#4a3520' : '#f4e6c0'; g.fillRect(R() * W, R() * Hh, 1 + R() * 2, 1 + R() * 2); } g.globalAlpha = 1;
    /* meadow inside the Wall: slightly greener and lighter */
    g.beginPath(); RING.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.closePath(); g.fillStyle = 'rgba(160,150,100,.22)'; g.fill();
    /* hills: shaded domes with contour rings */
    for (const b of (J.terrain && J.terrain.bumps) || []) { const x = X(b[0]), y = Z(b[1]), r = b[2] * P * .62; gr = g.createRadialGradient(x - r * .2, y - r * .2, r * .1, x, y, r); gr.addColorStop(0, 'rgba(176,150,98,.45)'); gr.addColorStop(1, 'rgba(110,84,46,.08)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(92,66,34,.32)'; g.lineWidth = 1; for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(x, y, r * k / 3.2, 0, 6.3); g.stroke(); } }
    /* forests: little round crowns, dark-green ink */
    for (const f of J.forests || []) { const n = Math.round(f[2] * f[2] / 70); for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * f[2]; const x = X(f[0] + Math.cos(a) * d), y = Z(f[1] + Math.sin(a) * d), r = (2.6 + R() * 2.2) * P; g.fillStyle = 'rgba(58,40,20,.35)'; g.beginPath(); g.arc(x + r * .3, y + r * .4, r, 0, 6.3); g.fill(); g.fillStyle = R() < .5 ? '#5d7a40' : '#6d8a4a'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(36,52,24,.75)'; g.lineWidth = .8; g.stroke(); g.fillStyle = 'rgba(214,230,160,.35)'; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .4, 0, 6.3); g.fill(); } }
    /* the canal: water with an inked bank */
    const pts = J.canalPath && J.canalPath.pts;
    if (pts && pts.length) { const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); }; g.lineJoin = 'round'; g.lineCap = 'round'; path(); g.strokeStyle = 'rgba(70,52,28,.75)'; g.lineWidth = 9.500 * P; g.stroke(); path(); g.strokeStyle = '#7fa0a6'; g.lineWidth = 7 * P; g.stroke(); path(); g.strokeStyle = 'rgba(214,236,236,.55)'; g.lineWidth = 2 * P; g.stroke(); }
    /* houses: tiled roofs with a ridge and a short cast shadow */
    const ROOF = ['#9a5a38', '#8a4c2e', '#a86a44', '#6e6458', '#7d5a40', '#b07a4c'];
    for (const hs of J.houseList || []) { g.save(); g.translate(X(hs[0]), Z(hs[1])); g.rotate(-hs[2]); const w = 6.600 * P, d = 4.800 * P, k = (Math.abs(hs[0] * 7 + hs[1] * 13) | 0) % ROOF.length; g.fillStyle = 'rgba(52,36,18,.32)'; g.fillRect(-w / 2 + 1.500, -d / 2 + 1.800, w, d); g.fillStyle = ROOF[k]; g.fillRect(-w / 2, -d / 2, w, d); g.fillStyle = 'rgba(255,230,180,.18)'; g.fillRect(-w / 2, -d / 2, w, d / 2); g.strokeStyle = 'rgba(38,24,10,.8)'; g.lineWidth = .8; g.strokeRect(-w / 2, -d / 2, w, d); g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke(); g.restore(); }
    /* the farmland: a fenced green field with ploughed rows (world.json places with a `field`) */
    for (const p of (S.data && S.data.world && S.data.world.places) || []) if (p.field) { const fw = p.field.w * P, fd = p.field.d * P; g.save(); g.translate(X(p.x), Z(p.z)); g.fillStyle = 'rgba(104,128,58,.62)'; g.fillRect(-fw / 2, -fd / 2, fw, fd); g.strokeStyle = 'rgba(66,48,22,.8)'; g.lineWidth = 1; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(-fw * .3, k * fd * .1); g.lineTo(fw * .46, k * fd * .1); g.stroke(); } g.strokeStyle = '#4a3a1c'; g.lineWidth = 1.6; g.strokeRect(-fw / 2, -fd / 2, fw, fd); g.restore(); }
    /* the keep */
    { const x = X(-44), y = Z(-115), w = 88 * P, d = 33 * P; g.fillStyle = 'rgba(52,36,18,.35)'; g.fillRect(x + 3, y + 4, w, d); g.fillStyle = '#9a9384'; g.fillRect(x, y, w, d); g.strokeStyle = '#2a1c0c'; g.lineWidth = 1.400; g.strokeRect(x, y, w, d); g.fillStyle = '#7a7466'; for (let i = 0; i < 4; i++) { const tx = i < 2 ? x - 4 : x + w - 12, ty = i % 2 ? y + d - 12 : y - 4; g.fillRect(tx, ty, 16, 16); g.strokeRect(tx, ty, 16, 16); } }
    /* the Wall: a stone band with a dark outline, inner parapet line, towers at the joints */
    const ring = () => { g.beginPath(); RING.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.closePath(); };
    g.lineJoin = 'round'; ring(); g.strokeStyle = 'rgba(50,34,16,.4)'; g.lineWidth = 15 * P; g.save(); g.translate(3, 4); g.stroke(); g.restore(); ring(); g.strokeStyle = '#2b1d0e'; g.lineWidth = 13 * P; g.stroke(); ring(); g.strokeStyle = '#a89f8c'; g.lineWidth = 11 * P; g.stroke(); ring(); g.strokeStyle = '#c9c1ae'; g.lineWidth = 4 * P; g.stroke(); ring(); g.strokeStyle = 'rgba(60,46,28,.55)'; g.lineWidth = 1; g.setLineDash([3, 5]); g.stroke(); g.setLineDash([]);
    for (const p of RING) { g.fillStyle = '#8d8574'; g.strokeStyle = '#2b1d0e'; g.lineWidth = 1.200; g.beginPath(); g.arc(X(p[0]), Z(p[1]), 8 * P, 0, 6.3); g.fill(); g.stroke(); }
    /* the gate: a gold-brown block with an arch */
    { const x = X(-12), y = Z(15), w = 24 * P, d = 20 * P; g.fillStyle = '#6e4a22'; g.fillRect(x, y, w, d); g.strokeStyle = '#2b1d0e'; g.lineWidth = 1.400; g.strokeRect(x, y, w, d); g.fillStyle = '#2b1d0e'; g.beginPath(); g.arc(x + w / 2, y + d, w * .26, Math.PI, 0); g.fill(); }
    /* vignette: burnt edges */
    gr = g.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * .42, W / 2, Hh / 2, Math.max(W, Hh) * .72); gr.addColorStop(0, 'rgba(60,36,12,0)'); gr.addColorStop(1, 'rgba(60,36,12,.5)'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    return c;
  }
  let foc = null;                                                    // a chosen place: {x,z,name,kind} — ringed and labelled
  M.focus = (o, zoom) => { foc = o || null; if (o) { view.x = o.x; view.z = o.z; if (zoom) view.zoom = zoom; } };
  M.focusOf = () => foc;
  const plate = (t, x, y, col, bold) => {
    ctx.font = (bold ? '700 ' : '600 ') + Math.max(10, Math.min(14, 9 * view.zoom + 3)) + 'px Cinzel, Spectral, serif'; const w = ctx.measureText(t).width + 12, h = 17;
    ctx.fillStyle = 'rgba(28,19,11,.86)'; ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.strokeStyle = 'rgba(224,185,96,.75)'; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2 + .5, y - h / 2 + .5, w - 1, h - 1);
    ctx.fillStyle = col || '#efe3c6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + .5); ctx.textBaseline = 'alphabetic';
  };
  const diamond = (x, y, r, fill, ring) => { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = fill; ctx.strokeStyle = ring || '#1a1209'; ctx.lineWidth = 1.800; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.strokeRect(-r, -r, r * 2, r * 2); ctx.restore(); };
  function frame() {
    if (!ctx || (!host && (!screenEl || screenEl.hidden))) return;
    const r = cv.getBoundingClientRect ? cv.getBoundingClientRect() : { width: 800, height: 400 }, dpr = Math.min(2, root.devicePixelRatio || 1);
    if (r.width && (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr))) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
    size = { w: r.width || 800, h: r.height || 400 }; const s = scale();
    { const hw = size.w / 2 / s, hz = size.h / 2 / s; view.x = hw * 2 >= BOUNDS.x1 - BOUNDS.x0 ? (BOUNDS.x0 + BOUNDS.x1) / 2 : Math.max(BOUNDS.x0 + hw, Math.min(BOUNDS.x1 - hw, view.x)); view.z = hz * 2 >= BOUNDS.z1 - BOUNDS.z0 ? (BOUNDS.z0 + BOUNDS.z1) / 2 : Math.max(BOUNDS.z0 + hz, Math.min(BOUNDS.z1 - hz, view.z)); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#2a1e12'; ctx.fillRect(0, 0, size.w, size.h);
    const X = x => size.w / 2 + (x - view.x) * s, Z = z => size.h / 2 - (z - view.z) * s;
    if (layer) ctx.drawImage(layer, X(BOUNDS.x0), Z(BOUNDS.z1), (BOUNDS.x1 - BOUNDS.x0) * s, (BOUNDS.z1 - BOUNDS.z0) * s);
    ctx.strokeStyle = 'rgba(70,48,22,.18)'; ctx.lineWidth = 1; ctx.beginPath();                  // 100 m survey grid
    for (let x = Math.ceil(BOUNDS.x0 / 100) * 100; x <= BOUNDS.x1; x += 100) { ctx.moveTo(X(x), Z(BOUNDS.z1)); ctx.lineTo(X(x), Z(BOUNDS.z0)); }
    for (let z = Math.ceil(BOUNDS.z0 / 100) * 100; z <= BOUNDS.z1; z += 100) { ctx.moveTo(X(BOUNDS.x0), Z(z)); ctx.lineTo(X(BOUNDS.x1), Z(z)); } ctx.stroke();
    const d = src && src.data(), t = performance.now() / 600;
    for (const p of S.data.world.places || []) { const x = X(p.x), y = Z(p.z); ctx.fillStyle = '#1a1209'; ctx.beginPath(); ctx.arc(x, y, 3.400, 0, 6.3); ctx.fill(); ctx.fillStyle = '#e0b960'; ctx.beginPath(); ctx.arc(x, y, 1.800, 0, 6.3); ctx.fill(); plate(p.name, x, y - 14); }
    if (d) {
      for (const n of d.npcs) { const x = X(n.x), y = Z(n.z); ctx.fillStyle = '#1a1209'; ctx.beginPath(); ctx.arc(x, y, 4.800, 0, 6.3); ctx.fill(); ctx.fillStyle = '#8fb2cc'; ctx.beginPath(); ctx.arc(x, y, 3.200, 0, 6.3); ctx.fill(); if (view.zoom > 1.6 || (foc && foc.name === n.name)) plate(n.name, x, y - 13, '#cfe3f2'); }
      for (const o of d.objectives) { const x = X(o.x), y = Z(o.z), pr = 11 + 3 * Math.sin(t); const col = o.main === false ? '#7fc06a' : '#e8b84e'; ctx.strokeStyle = col; ctx.globalAlpha = .75; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, pr, 0, 6.3); ctx.stroke(); ctx.globalAlpha = 1; diamond(x, y, 5.500, col); plate(o.name, x, y - 22, o.main === false ? '#b6e2a6' : '#f3d98e', true); }
      const p = d.player; if (p) { const x = X(p.x), y = Z(p.z); ctx.save(); ctx.translate(x, y); const gl = ctx.createRadialGradient(0, 0, 2, 0, 0, 20); gl.addColorStop(0, 'rgba(255,220,120,.7)'); gl.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 6.3); ctx.fill(); ctx.rotate(p.yaw); ctx.fillStyle = '#fff6d8'; ctx.strokeStyle = '#1a1209'; ctx.lineWidth = 1.800; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 9); ctx.lineTo(0, 4.500); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
      const ob = !host && screenEl.querySelector('.sv-map-obj'); if (ob) ob.textContent = d.objective ? 'Objective: ' + d.objective : 'No current objective.';
    }
    if (foc) { const x = X(foc.x), y = Z(foc.z), pr = 15 + 4 * Math.sin(t * 1.4); ctx.strokeStyle = '#fff1b8'; ctx.lineWidth = 2.400; ctx.beginPath(); ctx.arc(x, y, pr, 0, 6.3); ctx.stroke(); ctx.strokeStyle = 'rgba(255,241,184,.4)'; ctx.beginPath(); ctx.arc(x, y, pr + 7, 0, 6.3); ctx.stroke(); plate(foc.name || 'Selected', x, y + 26, '#fff1b8', true); }
    /* the edge of the parchment: a dark inner shadow so the map sits in its frame */
    const vg = ctx.createRadialGradient(size.w / 2, size.h / 2, Math.min(size.w, size.h) * .45, size.w / 2, size.h / 2, Math.max(size.w, size.h) * .75); vg.addColorStop(0, 'rgba(18,10,4,0)'); vg.addColorStop(1, 'rgba(18,10,4,.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, size.w, size.h);
    raf = requestAnimationFrame(frame);
  }
  M.open = function () { if (!layer) layer = buildLayer(); M.center(); view.zoom = 1.6; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
  M.close = function () { cancelAnimationFrame(raf); };
  /* the unified menu hosts the same live map inside its Map tab */
  M.embed = function (el) { host = el; el.appendChild(cv); if (!layer) layer = buildLayer(); M.center(); view.zoom = 1.6; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
  M.release = function () { cancelAnimationFrame(raf); host = null; foc = null; if (screenEl && cv && cv.parentNode !== screenEl) screenEl.insertBefore(cv, screenEl.firstChild); };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
