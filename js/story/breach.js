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
    gateX: 0, wallZ0: 0.1, wallZ1: 13.2, colZ: 23, colH: 84, sink: 7, plaza: [0, -72],
    dockS: 288.2, outS: 140, out: [242.8, -82.8], dockLat: -3.2, bank: [96.7, -59.8], dockDir: -1,                 // the berth: the straight reach of the canal at x~95, the gate-side bank, bow pointing east (away from the gate)
    deck: 1.0
  };
  let host = null, snap = null, T = 0, loopOn = false, cv = null, g = null, CW = 0, CH = 0, raf = 0, lastT = 0, fxL = null;
  const chunks = [], civs = [], titans = [], H = { project: (x, y, z) => host.project(x, y, z) };
  let col = null, hole = 0, grade = { dark: 0, heat: 0, ember: 0, sky: 0, ball: 0 }, ph = 0, hookT = 0, boat = null, quest = null, ending = false;
  const AK = { swat: { clip: 'Zombie Attack', rate: 1.5, hit: 0.72, dur: 1.7, dmg: 48 }, combo: { clip: 'Zombie Attack (1)', rate: 2.5, hit: 0.7, dur: 1.85, dmg: 44 }, head: { clip: 'Zombie Headbutt', rate: 1.7, hit: 0.5, dur: 1.5, dmg: 50 } };
  const G = () => host.G;
  const P3 = () => S.props3d;
  let DK = null;                                                       // the dock frame once built {x,z,ux,uz,WX,WZ,y,gang:[x,y,z],gs:[x,z]}
  const dockSpot = () => { if (!DK) return [K.bank[0] + (rnd() - 0.5) * 3, K.bank[1] + (rnd() - 0.5) * 3]; const u = (rnd() - 0.5) * 12, w = 1.3 + rnd() * 3.8; return [DK.x + DK.ux * u + DK.WX * w, DK.z + DK.uz * u + DK.WZ * w]; };
  const world = () => root.__world;

  /* ======================================================== overlay: smoke, fire, lightning, debris, light ======================================================== */
  let ATL = null; function atlas() { if (ATL) return ATL; ATL = new Image(); ATL.src = 'assets/debris/stones.jpg'; return ATL; }
  function ovOpen() { atlas();
    if (cv) return; cv = doc.createElement('canvas'); cv.id = 'sv-breach-fx'; cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:3'; doc.body.appendChild(cv); g = cv.getContext('2d');
    fxL = { puffs: S.fx.puffs(H), bolts: S.fx.bolts(H), shocks: S.fx.shocks(H), flashes: S.fx.flashes(), rays: S.fx.rays(H) };
    resize(); root.addEventListener('resize', resize); T = 0; lastT = performance.now(); loopOn = true; raf = root.requestAnimationFrame(loop);
  }
  function ovClose() { try { const p3 = P3(); p3 && p3.ready && p3.hideAll(); PILES.length = 0; } catch (e) { } loopOn = false; if (raf) root.cancelAnimationFrame(raf); root.removeEventListener('resize', resize); if (cv && cv.parentNode) cv.parentNode.removeChild(cv); cv = g = fxL = null; chunks.length = 0; }
  function resize() { if (!cv) return; const k = Math.min(1, 900 / Math.max(root.innerWidth, 1)); CW = Math.max(320, Math.round(root.innerWidth * k)); CH = Math.round(root.innerHeight * k); cv.width = CW; cv.height = CH; }
  const scr = (x, y, z) => { const p = host.project(x, y, z); if (!p || p.cw <= 0.05) return null; return { x: (p.cx / p.cw * 0.5 + 0.5) * CW, y: (0.5 - p.cy / p.cw * 0.5) * CH, w: p.cw }; };
  /* the transformation's lightning ball (as in the anime): a white-gold plasma sphere that swells behind the wall top, with a halo, ragged rays and arcs; it is clipped to the sky above the wall so it reads as being BEHIND the wall */
  /* the great lightning column of the transformation (anime S1): a thick branching bolt out of the clouds into the ball behind the wall, re-rolled ~14x a second so it crawls and flickers */
  function drawColumn(k) {
    const c = scr(K.gateX, 52, 17), wt = scr(K.gateX, 47.2, 13); if (!c || !wt) return; let sd = (Math.floor(T * 13) * 9301 + 49297) % 233280; const rr = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
    g.save(); g.beginPath(); g.rect(0, 0, CW, wt.y + 2); g.clip(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round'; const W = Math.max(2, CH * 0.012) * (0.7 + 0.5 * k), flick = 0.65 + 0.35 * rr();
    const run = (x0, y0, x1, y1, w, d) => {
      const n = d ? 9 : 16, L = Math.hypot(x1 - x0, y1 - y0), px = -(y1 - y0) / L, py = (x1 - x0) / L, pts = [[x0, y0]]; let off = 0;
      for (let i = 1; i < n; i++) { const t = i / n; off += (rr() - 0.5) * L / n * (d ? 1.5 : 1.15); off *= 0.86; pts.push([x0 + (x1 - x0) * t + px * off, y0 + (y1 - y0) * t + py * off]); } pts.push([x1, y1]);
      const path = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); };
      path(); g.strokeStyle = 'rgba(255,170,40,' + (0.16 * k * flick).toFixed(3) + ')'; g.lineWidth = w * 7; g.stroke(); g.strokeStyle = 'rgba(255,214,90,' + (0.38 * k * flick).toFixed(3) + ')'; g.lineWidth = w * 2.6; g.stroke(); g.strokeStyle = 'rgba(255,255,240,' + (0.95 * k).toFixed(3) + ')'; g.lineWidth = Math.max(1, w * 0.9); g.stroke();
      if (d < 3) for (let i = 2; i < pts.length - 2; i++) if (rr() < (d ? 0.16 : 0.34)) { const a = Math.atan2(y1 - y0, x1 - x0) + (rr() - 0.5) * 1.5, bl = L * (0.18 + rr() * 0.3); run(pts[i][0], pts[i][1], pts[i][0] + Math.cos(a) * bl, pts[i][1] + Math.sin(a) * bl, w * 0.5, d + 1); }
    };
    run(c.x + (rr() - 0.5) * CW * 0.12, -CH * 0.05, c.x, c.y, W, 0); run(c.x + (rr() - 0.5) * CW * 0.3, -CH * 0.05, c.x + (rr() - 0.5) * 20, c.y, W * 0.55, 1); run(c.x - CW * 0.1 * rr(), 0, c.x, c.y, W * 0.4, 1);
    g.restore();
  }
  function drawBall(k) {
    const c = scr(K.gateX, 52, 17), wt = scr(K.gateX, 47.2, 13); if (!c || !wt) return; const R = Math.max(CH * 0.05, (CH * 0.5 / Math.max(c.w, 1)) * 30) * k, cx = c.x, cy = c.y;
    g.save(); g.beginPath(); g.rect(0, 0, CW, wt.y + 2); g.clip(); g.globalCompositeOperation = 'lighter';
    let r = g.createRadialGradient(cx, cy, 0, cx, cy, R * 5.5); r.addColorStop(0, 'rgba(255,225,120,' + (0.55 * k).toFixed(3) + ')'); r.addColorStop(0.3, 'rgba(255,160,40,' + (0.32 * k).toFixed(3) + ')'); r.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = r; g.fillRect(0, 0, CW, CH);
    const n = 46; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {                                           // ragged branching arcs flung off the ball
      const a0 = i / n * 6.2832 + Math.sin(T * 1.7 + i * 2.1) * 0.05, len = R * (2.2 + 3.6 * ((i * 7919 % 13) / 13)) * (0.7 + 0.3 * Math.sin(T * 9 + i)), seg = 7; let x = cx + Math.cos(a0) * R * 0.9, y = cy + Math.sin(a0) * R * 0.9, a = a0;
      g.beginPath(); g.moveTo(x, y); for (let s = 1; s <= seg; s++) { a += (Math.sin(T * 13 + i * 3.7 + s * 1.9)) * 0.55; x += Math.cos(a) * len / seg; y += Math.sin(a) * len / seg; g.lineTo(x, y); }
      g.strokeStyle = 'rgba(255,236,170,' + (0.5 * k * (0.5 + 0.5 * Math.sin(T * 17 + i * 1.3))).toFixed(3) + ')'; g.lineWidth = Math.max(1, R * 0.045); g.stroke(); g.strokeStyle = 'rgba(255,255,255,' + (0.55 * k).toFixed(3) + ')'; g.lineWidth = Math.max(0.6, R * 0.014); g.stroke();
    }
    r = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5); r.addColorStop(0, 'rgba(255,255,255,' + Math.min(1, k * 1.3).toFixed(3) + ')'); r.addColorStop(0.35, 'rgba(255,248,200,' + (0.95 * k).toFixed(3) + ')'); r.addColorStop(0.62, 'rgba(255,196,70,' + (0.7 * k).toFixed(3) + ')'); r.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = r; g.beginPath(); g.arc(cx, cy, R * 1.5, 0, 6.2832); g.fill();
    g.restore();
  }
  function loop(now) {
    if (!loopOn) return; raf = root.requestAnimationFrame(loop); const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now; T += dt;
    try { tick(dt); } catch (e) { if (!B._err) { B._err = 1; console.error('[breach] tick', e); } }
    fxL.puffs.update(dt); fxL.bolts.update(T); fxL.shocks.update(T); fxL.flashes.update(T); fxL.rays.update(T); stepChunks(dt);
    g.clearRect(0, 0, CW, CH);
    if (grade.sky > 0.01) { g.globalCompositeOperation = 'lighter'; const sg = g.createLinearGradient(0, 0, 0, CH * 0.75); sg.addColorStop(0, 'rgba(255,168,48,' + (grade.sky * 0.5).toFixed(3) + ')'); sg.addColorStop(0.55, 'rgba(255,110,30,' + (grade.sky * 0.22).toFixed(3) + ')'); sg.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = sg; g.fillRect(0, 0, CW, CH); g.globalCompositeOperation = 'source-over'; }
    if (grade.dark > 0.01) { g.fillStyle = 'rgba(8,10,22,' + (grade.dark * 0.5).toFixed(3) + ')'; g.fillRect(0, 0, CW, CH); }
    if (grade.ball > 0.01) { drawBall(grade.ball); drawColumn(Math.min(1, grade.ball)); }
    fxL.rays.draw(g, CW, CH); fxL.puffs.draw(g, CW, CH, occ); drawChunks(); fxL.bolts.draw(g, CW, CH); fxL.shocks.draw(g, CW, CH);
    if (grade.heat > 0.01) { g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(CW / 2, CH * 0.42, CH * 0.1, CW / 2, CH * 0.5, CH * 0.95); gr.addColorStop(0, 'rgba(255,120,40,' + (grade.heat * 0.16).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(120,20,0,' + (grade.heat * 0.2).toFixed(3) + ')'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH); g.globalCompositeOperation = 'source-over';
      const hz = Math.sin(T * 6) * 0.5 + 0.5; g.fillStyle = 'rgba(255,200,140,' + (grade.heat * 0.025 * hz).toFixed(4) + ')'; for (let i = 0; i < 6; i++) g.fillRect(0, CH * (0.15 + i * 0.12) + Math.sin(T * 3 + i) * 5, CW, 3); }
    fxL.flashes.draw(g, CW, CH);
  }
  /* the overlay has no depth: smoke that is behind the wall (seen from inside the district) is hidden below the wall top */
  const occ = p => { const E = root.__E, c = E && E.camPos; if (!c || c[2] > 1) return 1; return p[2] > 13.5 ? clamp((p[1] - 44) / 7, 0, 1) : 1; };
  /* falling stone, brick and dust: real 3D pieces (gravity, bounce, rest) drawn as tumbling quads */
  const CT = [{ c: [128, 118, 104], w: 5 }, { c: [112, 100, 88], w: 4 }, { c: [150, 82, 58], w: 3 }, { c: [62, 44, 30], w: 2 }, { c: [64, 66, 74], w: 1 }];   // wall stone, grey ashlar, red brick (the gate's lower courses), gate planking, iron
  function chunk(p, v, s, o) {
    if (chunks.length > 420) chunks.shift(); o = o || {}; let r = rnd() * 15, ty = 0; for (let i = 0; i < CT.length; i++) { r -= CT[i].w; if (r <= 0) { ty = i; break; } }
    const tone = 0.7 + rnd() * 0.4, base = CT[ty].c, sd = [], nv = 5 + ((rnd() * 3) | 0); for (let i = 0; i < nv; i++) sd.push([0.55 + rnd() * 0.5, 0.45 + rnd() * 0.55]);
    const ax = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], rk = P3() && P3().ready && ty < 2 && rnd() < 0.55 && P3().rockNames.length ? P3().rockNames[(rnd() * P3().rockNames.length) | 0] : null, pn = ['dbWall', 'dbAsh', 'dbBrick', rnd() < 0.5 ? 'dbPlank' : 'dbBeam', 'dbIron'][ty];
    chunks.push({ m3: !!(P3() && P3().ready), pn: rk || pn, rk: !!rk, ax, sq: 0.7 + rnd() * 0.9, tx: (rnd() * 3) | 0, ox: rnd(), oy: rnd(), p: p.slice(), v: v.slice(), r: rnd() * TAU, sp: (rnd() - 0.5) * 9, s, ty, sd, c: [Math.round(base[0] * tone), Math.round(base[1] * tone), Math.round(base[2] * tone)], t: 0, rest: !!o.rest, life: o.life || (30 + rnd() * 20) });
  }
  function stepChunks(dt) {
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i]; c.t += dt; if (c.t > c.life) { chunks.splice(i, 1); continue; } if (c.rest) continue;
      c.v[1] -= 24 * dt; c.p[0] += c.v[0] * dt; c.p[1] += c.v[1] * dt; c.p[2] += c.v[2] * dt; c.r += c.sp * dt; const wet = root.__titanCanal && root.__titanCanal(c.p[0], c.p[2]);      // over the open canal: whatever falls in goes INTO the water, slows, sinks to the bed and is gone (never left hanging in the air over it)
      if (wet) {
        if (!c.wet && c.p[1] < -3.4) { c.wet = true; c.v[0] *= 0.25; c.v[2] *= 0.25; c.sp *= 0.3; c.life = Math.min(c.life, c.t + 3.2); try { fxL.puffs.add({ kind: 'dust', p: [c.p[0], -3.4, c.p[2]], v: [0, 2.2, 0], r: c.s * 2.2, gr: 2.4, l: 1.1, a: 0.5 }); au('splash', clamp(c.s * 0.8, 0.1, 0.6)); } catch (e) { } }
        if (c.wet) { c.v[1] = Math.max(c.v[1], -2.6) + 14 * dt; c.v[1] = Math.min(c.v[1], -1.4); }
        if (c.p[1] <= -6.2 + c.s * 0.3) { c.p[1] = -6.2 + c.s * 0.3; c.rest = true; c.sp = 0; }
        continue;
      }
      const gy = (world().gh(c.p[0], c.p[2]) || 0) + c.s * (c.m3 ? 0.55 : 0.3);
      if (c.p[1] < gy) { c.p[1] = gy; if (Math.abs(c.v[1]) > 2.5) { c.v[1] *= -0.32; c.v[0] *= 0.6; c.v[2] *= 0.6; c.sp *= 0.5; if (rnd() < 0.5 && fxL) fxL.puffs.add({ kind: 'dust', p: c.p.slice(), v: [0, 1.2, 0], r: c.s * 1.4, gr: 1.8, l: 1.6, a: 0.45 }); } else { c.rest = true; c.sp = 0; } }
    }
  }
  const PILES = [];
  function draw3D() {
    const p3 = P3(); if (!p3 || !p3.ready) return; p3.begin();
    for (const c of chunks) {
      if (!c.m3) continue; const fade = c.life - c.t < 2 ? clamp((c.life - c.t) / 2, 0, 1) : 1; if (fade <= 0.02) continue;
      const k = c.rk ? c.s * 2.4 * c.sq : c.s * 2.0 * c.sq, tn = c.rk ? [0.78 + c.c[0] / 700, 0.74 + c.c[1] / 700, 0.7 + c.c[2] / 700] : [0.8 + c.c[0] / 600, 0.8 + c.c[1] / 600, 0.8 + c.c[2] / 600];
      p3.add(c.pn, c.p[0], c.p[1] - (c.rk ? k * 0.1 : 0), c.p[2], c.ax[0], c.ax[1], c.ax[2], c.r, k * fade, k * fade, k * fade, tn);
    }
    for (const q of PILES) p3.add('pile0', q.x, q.y, q.z, 0, 1, 0, q.yaw, q.s * q.k, q.s * q.k * q.h, q.s * q.k, q.tint);
    p3.end();
  }
  function drawChunks() {
    draw3D();
    for (const c of chunks) {
      if (c.m3) continue;
      const a = scr(c.p[0], c.p[1], c.p[2]), b = scr(c.p[0], c.p[1] + c.s, c.p[2]); if (!a || !b) continue; const pr = clamp(Math.abs(b.y - a.y), 1.4, CH * 0.11); if (a.x < -40 || a.x > CW + 40 || a.y < -40 || a.y > CH + 40) continue;
      const fade = c.life - c.t < 3 ? clamp((c.life - c.t) / 3, 0, 1) : 1; g.save(); g.globalAlpha = fade; g.translate(a.x, a.y); g.rotate(c.r);
      const n = c.sd.length; g.beginPath(); for (let i = 0; i < n; i++) { const an = i / n * TAU, rr = c.sd[i]; g.lineTo(Math.cos(an) * pr * rr[0] * 0.9, Math.sin(an) * pr * rr[1] * 0.62); } g.closePath();
      const lg = g.createLinearGradient(0, -pr * 0.6, 0, pr * 0.6); lg.addColorStop(0, 'rgb(' + Math.min(255, c.c[0] + 34) + ',' + Math.min(255, c.c[1] + 30) + ',' + Math.min(255, c.c[2] + 26) + ')'); lg.addColorStop(1, 'rgb(' + Math.round(c.c[0] * 0.55) + ',' + Math.round(c.c[1] * 0.55) + ',' + Math.round(c.c[2] * 0.55) + ')'); g.fillStyle = lg; g.fill();
      if (ATL && ATL.complete && ATL.naturalWidth && pr > 3) { g.save(); g.clip(); const sw = 384 * (0.18 + (c.ox % 1) * 0.2); g.globalCompositeOperation = 'multiply'; g.globalAlpha = fade * 0.9; g.drawImage(ATL, c.tx * 384 + c.ox * (384 - sw), c.oy * (384 - sw), sw, sw, -pr, -pr, pr * 2, pr * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = fade * 0.28; g.fillStyle = 'rgb(' + c.c[0] + ',' + c.c[1] + ',' + c.c[2] + ')'; g.fillRect(-pr, -pr, pr * 2, pr * 2); g.restore(); }
      if (pr > 4) { g.strokeStyle = 'rgba(20,14,10,0.55)'; g.lineWidth = Math.max(1, pr * 0.05); g.stroke(); if (c.ty === 2) { g.strokeStyle = 'rgba(200,190,170,0.55)'; g.beginPath(); g.moveTo(-pr * 0.6, 0); g.lineTo(pr * 0.6, 0); g.moveTo(-pr * 0.1, -pr * 0.3); g.lineTo(-pr * 0.1, 0); g.stroke(); } else if (c.ty === 3) { g.strokeStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.moveTo(-pr * 0.7, -pr * 0.12); g.lineTo(pr * 0.7, -pr * 0.1); g.moveTo(-pr * 0.7, pr * 0.14); g.lineTo(pr * 0.7, pr * 0.16); g.stroke(); } else { g.strokeStyle = 'rgba(255,240,215,0.25)'; g.beginPath(); g.moveTo(-pr * 0.5, -pr * 0.2); g.lineTo(pr * 0.1, -pr * 0.28); g.stroke(); } }
      g.restore();
    }
  }
  const smoke = (c, n, o) => fxL && fxL.puffs.burst('smoke', c, n, o), dust = (c, n, o) => fxL && fxL.puffs.burst('dust', c, n, o), fire = (c, n, o) => fxL && fxL.puffs.burst('fire', c, n, o), steam = (c, n, o) => fxL && fxL.puffs.burst('steam', c, n, o), embers = (c, n, o) => fxL && fxL.puffs.burst('ember', c, n, o);
  const flash = (peak, dur, col) => fxL && fxL.flashes.add({ peak: peak || 1, dur: dur || 0.6, col: col || [255, 244, 214] });
  /* the Season-1 strike: one thick, near-vertical column of lightning out of the clouds, landing just behind the wall top */
  const megaBolt = (x, z, h) => fxL && fxL.bolts.strike({ a: [x + (rnd() - 0.5) * 10, 380, z + 6], b: [x, h, z], t0: T, dur: 1.25, w: 10, forks: 9 });
  const bolt = (x, z, h, w) => fxL && fxL.bolts.strike({ a: [x + (rnd() - 0.5) * 60, 330, z + 60 + (rnd() - 0.5) * 30], b: [x, h || 0, z], t0: T, dur: 0.55, w: w || 3, forks: 5 });

  /* ======================================================== the gate: engine hole + debris ======================================================== */
  function setHole(u) { const E = root.__E; if (!E) return; hole = u; if (u <= 0) { E.hole = null; return; } const hw = 1.8 + 4.7 * u, hh = 2.6 + 13.4 * u; E.hole = [K.gateX - hw, 0.5, -4.2, K.gateX + hw, hh, 17.2]; }
  /* the Colossal's kick: the gate does not crumble brick by brick, it is blown out in ONE blow, slabs and planks first, the stone behind them a heartbeat later */
  async function breakGate(strength) {
    const t0 = T; setHole(strength); const hw = 6.5 * strength, hh = 16 * strength, cx = K.gateX;
    fxL.shocks.add({ c: [cx, 2, -2], v: 120, life: 1.6 }); flash(0.6, 0.25, [255, 226, 190]); ui('shake', 2200); au('boom', 2.2); au('stoneCrack', 2.4); au('debris', 1.6);
    const wave = (n, f, big) => { for (let k = 0; k < n; k++) {
      const x = cx + (rnd() - 0.5) * 2 * hw, y = 0.6 + Math.pow(rnd(), 1.3) * hh, lat = (x - cx) / Math.max(hw, 1), up = 1 - y / Math.max(hh, 1);
      const sz = big ? 0.9 + rnd() * 0.9 : 0.25 + rnd() * 0.6;
      chunk([x, y, -3.4 + rnd() * 3], [lat * (9 + rnd() * 10) + (rnd() - 0.5) * 6, 2 + up * 9 * rnd() + rnd() * 8, -(10 + rnd() * 24) * f], sz);
    } };
    wave(14, 1.25, true); wave(70, 1.0, false); dust([cx, 6, -1], 14, { speed: 22, up: 6, r: 6, gr: 6, l: 6, a: 0.6, spread: [hw * 2, hh, 4], fz: 2.6 });
    await sleep(110); wave(46, 0.8, false); wave(8, 0.9, true); dust([cx, 3, -2], 10, { speed: 16, up: 4, r: 5, gr: 5, l: 5, a: 0.55, spread: [hw * 2, hh * 0.6, 4], fz: 2 });
    await sleep(160); wave(34, 0.55, false); au('debris', 1);
    for (let i = 0; i < 70; i++) { const a = rnd() * TAU, r = rnd() * 7.5; chunk([K.gateX + Math.cos(a) * r, 0.6 + rnd() * 0.3, 3 + Math.sin(a) * r * 0.55 + rnd() * 3], [0, 0, 0], 0.4 + rnd() * 0.9, { rest: true, life: 400 }); }   // the rubble heap in the opening
    for (const [px, pz, ps, py] of [[-5.2, 6.5, 0.62, 0.8], [5.6, 7.2, 0.58, 0.7], [0.4, 3.6, 0.34, 0.6], [-1.8, -4.8, 0.3, 0.7], [3.4, -5.6, 0.36, 0.8], [-8.5, 3, 0.3, 0.8]]) PILES.push({ x: K.gateX + px, y: (world().gh(K.gateX + px, pz) || 0) - 0.05, z: pz, s: ps, k: 1, h: py, yaw: rnd() * TAU, tint: [1.0, 0.9, 0.8] });
    void t0;
  }

  /* ======================================================== phase helpers: camera, player ======================================================== */
  const cam = (p, t, f) => { if (root.__hold) return; host.cineOn(p, t, f || 1.15); };
  const camOff = () => host.cineOff();
  function player(x, z, yaw) { const q = G().snap(x, z); G().teleport(q.x, q.z, yaw, 0.12); }
  function lockOn(on) { document.body.classList.toggle('sv-letterbox', !!on); ui('letterbox', !!on); }
  const fsm = s => { try { S.fsm.set(s); host.applyFsm(); } catch (e) { } };
  function say(text, ms) { ui('toast', text, ms || 3200); }

  /* ======================================================== the Colossal ======================================================== */
  const c2len = { in: 51, jt_roar: 87, atk02: 31, atk01: 61, idle: 81 };
  function colClip(name, sec) { if (!col || root.__hold) return; col.forceClip = null; col.idle = 'C2:' + name; col.clipT = Math.min(sec, (c2len[name] - 1) / 30 - 0.001); col.roarW = 0; }
  async function spawnColossal() {
    await host.ensureModels(['colossal2']); const A = S.actors; if (!root.__actors.has('colossal2')) return;
    const sc = A.scaleFor(A.bodyH('colossal2'), K.colH), gy = G().gh(K.gateX, K.colZ);
    col = root.__actors.add({ key: 'colossal2', kind: 'titan', x: K.gateX, z: K.colZ, yaw: Math.PI, scale: sc, idle: 'C2:idle', clipT: 0.4, vg: gy - K.colH * 0.85 }); col.noCollide = true; col._gy = gy;
    col.hidden = false;
  }
  function killColossal() { if (col) { try { root.__actors.remove(col.id); } catch (e) { } col = null; } }
  async function playColossal(name, from, to, secs) { const t0 = T; for (; ;) { const u = clamp((T - t0) / secs, 0, 1); colClip(name, lerp(from, to, u)); if (u >= 1) break; await sleep(16); } }
  const colHead = () => [K.gateX, K.colH * 0.9, K.colZ - 3];

  /* ======================================================== the Titans ======================================================== */
  /* the Titan cast: the seven AoTWA models (every one correctly rigged on the same Bip001 skeleton as the arena Titan, driven by the same T: clips),
     two to a model, each pair differing in height, build, skin tone and gait. Heights are in world units against the 0.74 civilians: 2.8 to 8.4, i.e. the anime's 3 to 15 m class (about 4 to 11 times a person). */
  const CAST = [
    { k: 'titan_smile', h: 4.6, g: 'run', w: 1.0, c: [1, 1, 1] }, { k: 'titan_skinny', h: 6.6, g: 'norm', w: 1.0, c: [1.04, 0.98, 0.94] },
    { k: 'titan_fat', h: 4.0, g: 'norm', w: 1.08, c: [1.0, 0.96, 0.92] }, { k: 'titan_muscular', h: 7.4, g: 'norm', w: 1.0, c: [0.94, 0.9, 0.9] },
    { k: 'titan_bighead', h: 2.8, g: 'run', w: 1.0, c: [1.06, 1.02, 0.96] }, { k: 'titan_bighead', h: 5.4, g: 'walk', w: 0.96, c: [0.98, 1, 1.02] },
    { k: 'titan_beard', h: 8.4, g: 'norm', w: 0.96, c: [0.92, 0.9, 0.88] }, { k: 'titan_skinny', h: 3.6, g: 'run', w: 0.94, c: [0.9, 0.95, 1.0] },
    { k: 'titan', h: 6.0, g: 'norm', w: 1.04, c: [0.98, 0.94, 0.9] }, { k: 'titan_beard', h: 3.2, g: 'walk', w: 1.14, c: [1.08, 1.04, 0.98] },
    { k: 'titan', h: 5.0, g: 'run', w: 0.96, c: [1.02, 0.96, 0.9] }, { k: 'titan', h: 5.2, g: 'walk', w: 1.1, c: [0.92, 0.9, 0.9] },
    { k: 'titan_smile', h: 4.4, g: 'run', w: 0.98, c: [1.04, 1.0, 0.96] }, { k: 'titan_fat', h: 3.4, g: 'walk', w: 1.1, c: [1.0, 1.0, 0.94] }];
  const TKEYS = Array.from(new Set(CAST.map(c => c.k)));
  function mkTitan(i, x, z, o) {
    o = o || {}; const c = o.cast || CAST[i % CAST.length], key = c.k, A = S.actors, h = 4.3 + clamp(((o.h || c.h) - 2.8) / 5.6, 0, 1) * 2.1;   /* every Titan is built on the ARENA Titan's proportions (about 4.9 units): 4.3 to 6.4, so the same animation timing and stride read correctly on all of them */
    if (!root.__actors.has(key)) return null; const sc = key === 'titan' ? h / 4.9 : A.scaleFor(A.bodyH(key), h);
    const a = root.__actors.add({ key, kind: 'titan', x, z, yaw: Math.PI, scale: sc, idle: 'T:Zombie Walk', vg: G().gh(x, z) }); if (!a) return null; a.noCollide = true; a.fade = 0.2; a.armsDown = key !== 'titan';
    a.wide = c.w; const tint = c.c; a.tintFn = () => [tint[0], tint[1], tint[2], 2];
    const gait = o.boss ? 'run' : c.g;
    const t = { a, key, h, s: sc, gait, x, z, yaw: Math.PI, spd: 0, v: (gait === 'run' ? h * (1.25 + rnd() * 0.2) : gait === 'walk' ? h * 0.95 * (1.0 + rnd() * 0.15) : h * 1.05 * (1.0 + rnd() * 0.2))   /* the arena's own pairing of speed and clip rate: walk about 0.53 h per rate unit, run about 1.5 h */, mode: 'enter', gate: o.gate != null ? o.gate : (rnd() - 0.5) * 7, target: null, eat: 0, step: rnd(), path: null, pi: 0, rp: 0, wp: null, born: T, clip: '', rate: 1, boss: !!o.boss, idle: 0 };
    t.id = titans.length; t.rc = 0; t.spread = 0; t.hunter = (t.id % 2 === 0); t.atkCd = 0; t.smashT = 0; titans.push(t); return t;
  }
  /* measured on the clips themselves (planted-foot travel): T:Running carries a Titan 1.25 body-heights per second with no foot slide; Zombie Walk only ~0.1 (it is a shuffle), so every Titan gait is the Running clip at a rate that matches its real ground speed */
  const NATV = 1.25, runRate = (t, v) => clamp(v / (NATV * t.h), 0.28, 1.45);
  const gaitClip = (t, v) => { if (v < 0.32 * t.h) { tClip(t, 'Zombie Walk', 1, 0.2 + 0.05 * Math.sin(T * 1.3 + t.id)); return; } tClip(t, 'Running', runRate(t, v)); };
  function tClip(t, name, rate, scrub) {
    const a = t.a; if (scrub != null) { a.forceClip = null; a.idle = 'T:' + name; a.clipT = scrub; t.clip = ''; return; }
    a.clipT = null; if (t.clip !== name || Math.abs(t.rate - rate) > 0.04) { a.forceClip = ['T:' + name, rate]; t.clip = name; t.rate = rate; a.fade = 0.25; }
  }
  const tlen = { 'Zombie Biting': 71, 'Zombie Attack': 80, 'Zombie Idle': 128, 'Zombie Reaction Hit': 61, 'Zombie Headbutt': 79 };
  const plHunters = self => { let n = 0; for (const o of titans) if (o !== self && !o.dead && o.target && o.target.pl) n++; return n; };   /* at most two Titans go for the player at once; the rest keep to other people */
  const nearestCiv = (x, z, maxD, wantDoom, self) => { let b = null, bd = maxD; for (const c of civs) { if (c.mode === 'eaten' || c.mode === 'caught' || c.mode === 'aboard' || c.mode === 'hop') continue; if (wantDoom && c.fate !== 'doom') continue; const d = Math.hypot(c.n.x - x, c.n.z - z); if (c.chaser && c.chaser !== self && c.chaser.target === c && !c.chaser.dead) continue; if (d >= bd || c.taken) continue;
      let pen = 0; for (const o of titans) { if (o === self || o.dead) continue; const od = Math.hypot(c.n.x - o.x, c.n.z - o.z); if (od < 26) pen += 20 * (1 - od / 26); if (o.target && o.target.n && Math.hypot(c.n.x - o.target.n.x, c.n.z - o.target.n.z) < 16) pen += 14; }   /* the hunters spread out: a person already near another Titan or its victim is a worse choice than a fresh street */
      if (d + pen < bd + 0) { bd = d + pen; b = c; } } return b; };
  const ROAM = [[-60, -20], [-110, -50], [-30, -95], [40, -110], [-70, -130], [20, -20], [-120, -100], [60, -140], [-20, -140], [-150, -20], [0, -70], [-85, -75]];
  const Nav = () => S.nav;
  function pathTo(x, z, gx, gz) { try { const N = Nav(); if (!N) return null; const p = N.path(x, z, gx, gz); return p && p.length ? p : null; } catch (e) { return null; } }
  /* canal bridges (scanned off the real 'bridges' mesh): the nav grid treats the canal as solid, so a Titan crossing to the other side is routed over the nearest bridge */
  const BRIDGES = [[-129, -39], [-69, -51], [0, -56.5], [69, -63], [129, -73.5], [189, -84], [243, -92]];
  const canalZ = x => { const B = BRIDGES; if (x <= B[0][0]) return B[0][1]; for (let i = 1; i < B.length; i++) if (x <= B[i][0]) { const k = (x - B[i - 1][0]) / (B[i][0] - B[i - 1][0]); return B[i - 1][1] + (B[i][1] - B[i - 1][1]) * k; } return B[B.length - 1][1]; };
  const nearBridge = (x, z) => { for (const b of BRIDGES) if (Math.abs(x - b[0]) < 17 && Math.abs(z - b[1]) < 21) return b; return null; };
  function routeTo(x, z, gx, gz) {
    const s1 = z > canalZ(x) ? 1 : -1, s2 = gz > canalZ(gx) ? 1 : -1; if (s1 === s2) return pathTo(x, z, gx, gz);
    let best = null, bd = 1e9; for (const b of BRIDGES) { const d = Math.abs(x - b[0]) + Math.abs(gx - b[0]) * 0.6 + Math.abs(z - b[1]) * 0.3; if (d < bd) { bd = d; best = b; } }
    const nearE = [best[0], best[1] + s1 * 11], farE = [best[0], best[1] - s1 * 11], mid = [best[0], best[1]];
    const p1 = pathTo(x, z, nearE[0], nearE[1]) || [], p2 = pathTo(farE[0], farE[1], gx, gz) || [];
    return p1.concat([nearE, mid, farE], p2, [[gx, gz]]);
  }
  function follow(o, dt, spd, rad) {                                 // walk the stored path; returns true on arrival
    const p = o.path; if (!p || o.pi >= p.length) return true; const w = p[o.pi], dx = w[0] - o.x, dz = w[1] - o.z, d = Math.hypot(dx, dz);
    if (d < (rad || 0.8)) { o.pi++; return o.pi >= p.length; } const k = Math.min(1, spd * dt / d); o.x += dx * k; o.z += dz * k; return false;
  }
  function turnTo(o, yaw, rate, dt) { o.yaw += clamp(angDiff(o.yaw, yaw), -rate * dt, rate * dt); }
  function stomp(t, dt, moving) {
    t.step -= dt * moving * 1.6 / Math.max(0.5, t.h * 0.12); if (t.step > 0) return; t.step = 1; const me = G().pos(), d = Math.hypot(t.x - me.x, t.z - me.z); if (d > 90) return;
    au('thud', clamp(t.h / 10 * (1 - d / 95), 0.05, 1)); if (d < 28) { dust([t.x, G().gh(t.x, t.z) + 0.2, t.z], 2, { speed: 3, up: 1.4, r: 1.6 + t.h * 0.12, gr: 2, l: 2, a: 0.35, spread: [1, 0.3, 1] }); if (d < 14 && t.h > 6) ui('shake', 120); }
  }
  /* a Titan that runs into a house takes a piece of it with him: a ragged hole through the wall (the engine cuts the mesh), bricks, timber, dust */
  const bitesAt = [];
  function smash(t) {
    const N = Nav(); if (!N || !N.free) return; const fx_ = t.x + Math.sin(t.yaw) * (0.42 * t.h + 1.2), fz_ = t.z + Math.cos(t.yaw) * (0.42 * t.h + 1.2); if (N.free(fx_, fz_) || fz_ > -6) return;
    t.smashT = T + 3; const E = root.__E; if (!E) return; const hh = Math.min(15, 2 + 1.7 * t.h); const rr = 2.0 + 0.34 * t.h;
    if (bitesAt.some(b => Math.hypot(b[0] - fx_, b[1] - fz_) < 6)) return; E.holes = E.holes || []; if (E.holes.length >= 8) E.holes.shift(); bitesAt.push([fx_, fz_]); if (bitesAt.length > 8) bitesAt.shift();
    const hb = [fx_ - rr, G().gh(fx_, fz_) + 0.9, fz_ - rr, fx_ + rr, G().gh(fx_, fz_) + 0.9 + hh, fz_ + rr]; E.holes.push(hb);
    (async () => { for (let k = 1; k <= 8; k++) { await sleep(150); const q = 1 + k * 0.09, hq = 1 + k * 0.18; hb[0] = fx_ - rr * q; hb[2] = fz_ - rr * q; hb[3] = fx_ + rr * q; hb[5] = fz_ + rr * q; hb[4] = hb[1] + hh * hq; if (k % 2) { chunk([fx_ + (rnd() - 0.5) * rr * 2, hb[1] + rnd() * hh * hq, fz_ + (rnd() - 0.5) * rr * 2], [(rnd() - 0.5) * 8, 1 + rnd() * 5, (rnd() - 0.5) * 8], 0.25 + rnd() * 0.5); dust([fx_, hb[1] + 1, fz_], 2, { speed: 6, up: 3, r: 2, gr: 3, l: 3, a: 0.45, spread: [rr * 2, hh, rr * 2], fz: 1.4 }); } } PILES.push({ x: fx_, y: G().gh(fx_, fz_) - 0.1, z: fz_, s: 0.2 + rr * 0.04, k: 1, h: 0.7, yaw: rnd() * TAU, tint: [1, 0.92, 0.84] }); if (PILES.length > 14) PILES.shift(); })();
    for (let i = 0; i < 26; i++) chunk([fx_ + (rnd() - 0.5) * rr, G().gh(fx_, fz_) + 1 + rnd() * hh, fz_ + (rnd() - 0.5) * rr], [(rnd() - 0.5) * 10 + Math.sin(t.yaw) * 5, 3 + rnd() * 8, (rnd() - 0.5) * 10 + Math.cos(t.yaw) * 5], 0.2 + rnd() * 0.45);
    dust([fx_, G().gh(fx_, fz_) + 2, fz_], 8, { speed: 8, up: 4, r: 2.2, gr: 3, l: 3.5, a: 0.5, spread: [rr * 2, hh, rr * 2], fz: 1.4 }); au('stoneCrack', 1); au('debris', 1); const me = G().pos(); if (Math.hypot(me.x - fx_, me.z - fz_) < 30) ui('shake', 450);
  }
  function tStep(t, dt) {
    const pvx = t.x, pvz = t.z;
    const a = t.a, G_ = G(), me = G_.pos(); let moving = 0;
    if (t.mode === 'enter') {                                              // through the broken gate, straight and fast
      const tx = lerp(K.gateX, t.gate, 0.9), tz = -9 - rnd() * 0; const dx = (t.gx != null ? t.gx : tx) - t.x, dz = tz - t.z; const d = Math.hypot(dx, dz);
      if (d < 3 || t.z < -8) { t.mode = 'roam'; t.path = null; t.rp = 0; t.spread = 1.0 + (t.id % 4) * 1.4; t.wp = ROAM[(t.id * 5) % ROAM.length].slice(); } else { turnTo(t, Math.atan2(dx, dz), 3, dt); t.x += Math.sin(t.yaw) * t.v * dt; t.z += Math.cos(t.yaw) * t.v * dt; moving = 1; gaitClip(t, t.v); }
    } else if (t.mode === 'hunt' || t.mode === 'roam') {
      t.rp -= dt; if (t.rp <= 0) {                                         // re-plan: the nearest doomed civilian, else the nearest anyone, else a street far from the quay
        t.rp = 2.2 + rnd() * 1.6; t.spread -= t.rp; let tg = t.spread > 0 ? null : (nearestCiv(t.x, t.z, 58, false, t) || nearestCiv(t.x, t.z, 140, false, t));   /* every Titan hunts the nearest person to HIM (not to the gate), so they fan out across the whole district */
        if (tg) tg.chaser = t;
        if (!ride && t.spread <= 0 && Math.hypot(t.x - me.x, t.z - me.z) < 26 && plHunters(t) < 2) tg = { n: { x: me.x, z: me.z }, pl: true, mode: 'live' };   /* anyone near the player goes for the player */
        if (!tg && t.spread <= 0 && !ride && Math.hypot(t.x - me.x, t.z - me.z) < 62 && plHunters(t) < 2) tg = { n: { x: me.x, z: me.z }, pl: true, mode: 'live' };
        if (tg) { t.target = tg; t.wp = null; t.path = routeTo(t.x, t.z, tg.n.x, tg.n.z); t.pi = 0; t.mode = 'hunt'; }
        else { t.target = null; if (!t.wp || Math.hypot(t.wp[0] - t.x, t.wp[1] - t.z) < 8) { const pick = ROAM[(t.id * 5 + (t.rc++) * 3 + 1) % ROAM.length], q = Nav() && Nav().nearest ? Nav().nearest(pick[0], pick[1], 20) : pick; t.wp = q ? [q.x != null ? q.x : q[0], q.z != null ? q.z : q[1]] : pick; t.path = routeTo(t.x, t.z, t.wp[0], t.wp[1]); t.pi = 0; if (!t.path) { t.rp = 6; } } t.mode = 'roam'; }
      }
      if (t.target && t.target.pl) { if (ride || Math.hypot(t.x - me.x, t.z - me.z) > 48) { t.target = null; t.rp = 0; } else { t.target.n.x = me.x; t.target.n.z = me.z; } }
      if (t.target && (t.target.mode === 'eaten' || t.target.mode === 'aboard')) { t.target = null; t.rp = 0; }
      const spd = t.mode === 'hunt' ? t.v : t.v * 0.55, h0 = t.x, h1 = t.z;
      if (t.target) { const dd = Math.hypot(t.target.n.x - t.x, t.target.n.z - t.z); if (dd < 0.34 * t.h + 0.6) { if (t.target.pl) { if (T > t.atkCd) { t.mode = 'swat'; t.sw = 0; t.hit = false; } } else { t.mode = 'eat'; t.eat = 0; t.target.mode = 'caught'; t.target.taken = t; } } else if (t.path && t.pi < t.path.length) { const p = t.path[t.pi]; turnTo(t, Math.atan2(p[0] - t.x, p[1] - t.z), 2.6, dt); const dd2 = Math.hypot(p[0] - t.x, p[1] - t.z); if (dd2 < 1.2 + t.h * 0.1) t.pi++; else { t.x += Math.sin(t.yaw) * spd * dt; t.z += Math.cos(t.yaw) * spd * dt; } } else { turnTo(t, Math.atan2(t.target.n.x - t.x, t.target.n.z - t.z), 2.6, dt); t.x += Math.sin(t.yaw) * spd * dt; t.z += Math.cos(t.yaw) * spd * dt; } }
      else if (!t.path && t.wp) { turnTo(t, Math.atan2(t.wp[0] - t.x, t.wp[1] - t.z), 1.8, dt); t.x += Math.sin(t.yaw) * spd * dt; t.z += Math.cos(t.yaw) * spd * dt; }
      else if (t.path && t.pi < t.path.length) { const p = t.path[t.pi]; turnTo(t, Math.atan2(p[0] - t.x, p[1] - t.z), 1.8, dt); if (Math.hypot(p[0] - t.x, p[1] - t.z) < 1.2 + t.h * 0.1) t.pi++; else { t.x += Math.sin(t.yaw) * spd * dt; t.z += Math.cos(t.yaw) * spd * dt; } }
      moving = Math.hypot(t.x - h0, t.z - h1) / Math.max(dt, 1e-4); t.sm = t.sm == null ? moving : t.sm + (moving - t.sm) * Math.min(1, dt * 5); if (t.mode !== 'eat') gaitClip(t, Math.max(t.sm, moving > 0.2 ? 0 : 0));   /* smoothed speed (the arena's T.spd): the clip rate never flickers */
    } else if (t.mode === 'eat') {                                          // the grab and the bite: no gore, the person is simply gone at the top of the bite
      t.eat += dt; const tg = t.target; if (tg) turnTo(t, Math.atan2(tg.n.x - t.x, tg.n.z - t.z), 5, dt); tClip(t, 'Picking Up', 1, Math.min(t.eat * 2.6, 9.4));
      if (tg && tg.a && tg.mode === 'caught') {   /* the victim is snatched into the hand, lifted and carried up to the mouth */
        const k = clamp((t.eat - 0.5) / 1.4, 0, 1), fx = Math.sin(t.yaw), fz = Math.cos(t.yaw), r = t.h * (0.32 - 0.2 * k), gy = G().gh(t.x, t.z);
        tg.a.x = t.x + fx * r + Math.cos(t.yaw) * 0.12 * t.h; tg.a.z = t.z + fz * r - Math.sin(t.yaw) * 0.12 * t.h; tg.a.vg = gy + t.h * (0.12 + 0.72 * k); tg.a.yaw = t.yaw + Math.PI;
      }
      if (tg && t.eat > 1.9 && tg.mode === 'caught') { tg.mode = 'eaten'; if (tg.a) tg.a.hidden = true; au('screech', 0.5); }
      if (t.eat > 3.5) { t.mode = 'hunt'; t.rp = 0; t.target = null; }
    } else if (t.mode === 'swat') {                                         // a Titan swats at the player: real damage, a real chance to run
      t.sw += dt; turnTo(t, Math.atan2(me.x - t.x, me.z - t.z), 4, dt);
      if (!t.ak || t.sw <= dt * 1.5) { const r = rnd(); t.ak = r < 0.4 ? AK.swat : r < 0.7 ? AK.combo : AK.head; }              // the arena Titan's own attack set: swat, back-hand combo, headbutt
      const ak = t.ak; tClip(t, ak.clip, 1, Math.min(t.sw * ak.rate, 4.7));
      if (!t.hit && t.sw > ak.hit) { t.hit = true; const d = Math.hypot(me.x - t.x, me.z - t.z); if (d < 0.5 * t.h + 1.3 && !ride && performance.now() - (root.__lastRespawn || 0) > 6000) { try { root.__hurt && root.__hurt(ak.dmg, 'titan'); } catch (e) { } au('thud', 1); au('hurt', 1); ui('shake', 500); } }
      if (t.sw > ak.dur) { t.mode = 'hunt'; t.rp = 0; t.atkCd = T + 1.4 + rnd() * 0.5; t.ak = null; }
    } else if (t.mode === 'fall') {                                          // over the edge of the canal: down it goes
      t.fall += dt;
      if (t.fall < 0.7) { tClip(t, 'Zombie Dying', 1, t.fall * 0.9); a.vg = G_.gh(t.x, t.z) - t.fall / 0.7 * 0.3 * t.h; }                       // the splash
      else if (t.fall < 5.2) { const w = t.fall - 0.7; tClip(t, 'Running', 1.5 + 0.3 * Math.sin(w * 6), (t.fall * 1.7) % 1.2 + 0.1); a.vg = G_.gh(t.x, t.z) - (0.3 + 0.06 * Math.sin(w * 3.1) + w * 0.035) * t.h; t.yaw += Math.sin(w * 2.3 + t.id) * dt * 1.2; if (!t.spl || T - t.spl > 0.7) { t.spl = T; au('splash', 0.5); } }   // it thrashes and struggles to stay up
      else { tClip(t, 'Zombie Dying', 1, Math.min(2.6, 1.2 + (t.fall - 5.2) * 0.9)); a.vg = G_.gh(t.x, t.z) - (0.48 + (t.fall - 5.2) * 0.35) * t.h; }   // then it goes under
      if (t.fall > 7.2) { a.hidden = true; t.dead = true; }
    } else if (t.mode === 'stare') {                                        // the last Titan: it has seen the boat
      turnTo(t, Math.atan2(boat.x - t.x, boat.z - t.z), 2.5, dt); tClip(t, 'Zombie Walk', 1, 0.2 + 0.05 * Math.sin(T * 1.3 + t.id));
    } else if (t.mode === 'boat') {
      const gx = t.gx, gz = t.gz; const dx = gx - t.x, dz = gz - t.z, d = Math.hypot(dx, dz); turnTo(t, Math.atan2(dx, dz), 2.6, dt);
      const want = t.hold ? 0 : t.v; if (d > 4 && want > 0) { t.x += Math.sin(t.yaw) * want * dt; t.z += Math.cos(t.yaw) * want * dt; moving = 1; gaitClip(t, want); } else tClip(t, 'Zombie Walk', 1, 0.2 + 0.05 * Math.sin(T * 1.3 + t.id));
    }
    // keep apart (a Titan never walks through another) and out of the player
    for (const o of titans) { if (o === t) continue; const dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz), m = 0.36 * (t.h + o.h); if (d < m && d > 0.01) { const k = (m - d) * 0.5 * Math.min(1, dt * 6); t.x += dx / d * k; t.z += dz / d * k; } }
    { const dx = t.x - me.x, dz = t.z - me.z, d = Math.hypot(dx, dz), m = 0.2 * t.h + 0.6; if (d < m && d > 0.01 && t.mode !== 'enter') { const k = (m - d) * Math.min(1, dt * 5); t.x += dx / d * k; t.z += dz / d * k; } }
    if (t.mode !== 'fall' && t.mode !== 'enter' && !t.boss && t.gait !== 'run' && root.__titanCanal) {          // careful Titans keep off the bank edge (only the wild runners and the boat chaser go over)
      const ax = t.x + Math.sin(t.yaw) * (0.5 * t.h + 1.2), az = t.z + Math.cos(t.yaw) * (0.5 * t.h + 1.2);
      if (!nearBridge(t.x, t.z) && (root.__titanCanal(ax, az) || root.__titanCanal(t.x, t.z))) { t.x = pvx; t.z = pvz; t.yaw += (t.id % 2 ? 1 : -1) * 1.3; t.wp = null; t.path = null; t.rp = 0; if (t.target && !t.target.pl && t.target.mode === 'live') { /* keep hunting along the bank */ } }
    }
    if (t.mode !== 'fall' && t.mode !== 'enter' && root.__titanCanal && root.__titanCanal(t.x, t.z)) { t.mode = 'fall'; t.fall = 0; au('splash', 1); au('roar', 0.3); ui('shake', 500); try { fxL.puffs.burst('steam', [t.x, 0.4, t.z], 6, { speed: 6, up: 5, r: 2 + t.h * 0.2, gr: 2, l: 2.2, a: 0.5, spread: [2, 1, 2] }); } catch (e) { } }
    if (t.mode !== 'fall') { a.x = t.x; a.z = t.z; a.yaw = t.yaw; a.vg = G_.gh(t.x, t.z); } else { a.x = t.x; a.z = t.z; }
    if (moving && t.mode !== 'fall' && t.mode !== 'enter' && T > t.smashT) smash(t);
    stomp(t, dt, moving ? 1 : 0);
  }

  /* ======================================================== the civilians ======================================================== */
  function adopt() {                                                    // borrow people from the district: the visible ones first, the rest are walked into the square
    const C = S.crowd, R = C && C._t && C._t.R; if (!R) return; const me = G().pos(); const pool = R.filter(n => !n.inside && !n.own && !n.carrying).map(n => ({ n, d: Math.hypot(n.x - me.x, n.z - me.z) })).sort((a, b) => a.d - b.d);
    const want = 64; let k = 0; const dockCrowd = [];
    for (const { n } of pool) {
      if (k >= want) break; if (!n.actor) {                               // far away: bring them to a spot of the square
        const rp = ROAM[(k * 7 + 3) % ROAM.length], q = Nav() ? Nav().nearest(rp[0] + (rnd() - 0.5) * 36, rp[1] + (rnd() - 0.5) * 36, 18) : null; if (!q) continue;   /* far people are scattered over the WHOLE district, not herded into the square */ n.x = q.x != null ? q.x : q[0]; n.z = q.z != null ? q.z : q[1];
      }
      n.own = true; n.q && (n.q.length = 0); n.path = null; n.state = 'breach'; n.clip = 'N:idle'; n.rate = 1; n.once = false;
      const fate = k % 3 === 0 ? 'doom' : 'live'; if (k >= want - 18) dockCrowd.push(n); civs.push({ n, a: n.actor, mill: k % 5 !== 0, dockAt: T + 25 + rnd() * 55, mode: 'idle', fate, t: 0, path: null, pi: 0, spd: (fate === 'live' ? 4.2 : 3.7) * (0.85 + rnd() * 0.3), delay: 0, react: ['stare', 'turn', 'run', 'freeze', 'panic'][(k * 7 + (rnd() * 5 | 0)) % 5], seat: -1, aboard: false }); k++;
    }
  }
  /* the people already waiting at the quay when you get there: a queue of civilians along the dock, facing the water, who keep arriving at a run */
  function seedDock() {
    const list = civs.filter(c => c.fate === 'live').slice(-16); let i = 0;
    for (const c of list) { const ds = dockSpot(); c.n.x = ds[0]; c.n.z = ds[1]; c.mill = false; c.mode = 'wait'; c.t = 0; c.path = null; c.react = 'stare'; c.alarm = null; i++; }
    if (list[0]) { const c = list[0], g = DK && DK.gs ? DK.gs : K.bank; c.mara = true; c.n.x = g[0] + 1.2; c.n.z = g[1]; }          // Mara, the anchor, waits at the foot of the gangway
  }
  function release() { for (const c of civs) { c.n.own = false; c.n.state = 'idle'; c.n.clip = 'N:idle'; if (c.mode === 'eaten') { c.n.inside = true; } } civs.length = 0; }
  /* foot-lock: the run clip carries a body at its own natural pace (measured: a jog is ~1.7 body heights per second); a person is never moved faster than the clip's legs can cover at rate <= 1.35, so nobody glides */
  const clipV = nm => { const k = root.__AN && root.__AN.meta && root.__AN.meta.clips[nm]; return k && k.v > 0.1 ? k.v : 1; };
  const WSc = () => (S.crowd && S.crowd.WS) || 0.4333;
  function stride(n, want, gear) { const kid = n.age === 'child', clip = gear === 'walk' ? (kid ? 'N:kin_walk' : 'N:walk') : (kid ? 'N:kin_run' : 'N:jog'), nat = clipV(clip) * (n.h || 1.7) / 1.7 * WSc(), rate = clamp(want / nat, 0.5, gear === 'walk' ? 1.6 : 1.35); return { clip, rate, v: nat * rate }; }
  const setClip = (c, clip, rate, once, ct) => { const n = c.n; n.clip = clip; n.rate = rate || 1; n.once = !!once; n.ct = ct || 0; };
  /* people who are not (yet) running for the boat dash between streets all over the district: that is the panic you see on every corner */
  const millPt = (n) => { const rp = ROAM[(rnd() * ROAM.length) | 0], q = Nav() ? Nav().nearest(rp[0] + (rnd() - 0.5) * 30, rp[1] + (rnd() - 0.5) * 30, 18) : null; return q ? [q.x != null ? q.x : q[0], q.z != null ? q.z : q[1]] : [n.x + (rnd() - 0.5) * 40, n.z + (rnd() - 0.5) * 40]; };
  const goal = (c) => { const n = c.n; if (c.mill && !(ph >= 6 && T > c.dockAt)) return millPt(n); c.mill = false; return dockSpot(); };
  function civStep(c, dt) {
    const n = c.n, a = n.actor; c.a = a; c.t += dt; const me = G().pos();
    if (c.mode === 'idle') { if (c.t > 0.01 && (c.alarm != null)) { if (T >= c.alarm) { c.mode = 'react'; c.t = 0; c.rt = 0.4 + rnd() * 1.6; setClip(c, c.react === 'freeze' || c.react === 'stare' ? 'N:startle' : 'N:flinch', 1, true, 0); } } }
    else if (c.mode === 'react') {
      n.ct = c.t; if (c.react === 'stare') { turnTo(n, Math.atan2(K.gateX - n.x, 20 - n.z), 3, dt); } else if (c.react === 'turn') turnTo(n, Math.atan2(n.x - K.gateX, n.z - 10), 6, dt);
      if (c.t > c.rt + (c.react === 'freeze' ? 1.8 : c.react === 'stare' ? 1.2 : 0)) { c.mode = 'flee'; c.t = 0; { const ds = goal(c); c.path = pathTo(n.x, n.z, ds[0], ds[1]); } c.pi = 0; c.re = 4; }
    } else if (c.mode === 'flee') {
      c.re -= dt; const pan = c.react === 'panic' && c.t < 1.0; const st = stride(n, c.spd * 0.42 * (pan ? 0.8 : 1)); setClip(c, st.clip, st.rate, false);
      if (!c.path) { c.path = pathTo(n.x, n.z, K.bank[0], K.bank[1]); c.pi = 0; if (!c.path) c.path = [[K.bank[0], K.bank[1]]]; }
      let tx, tz; const w = c.path[Math.min(c.pi, c.path.length - 1)]; tx = w[0]; tz = w[1];
      if (pan) { tx = n.x + Math.sin(n.yaw + 1.2) * 6; tz = n.z + Math.cos(n.yaw + 1.2) * 6; }
      // step away from any Titan that is close
      let ax = 0, az = 0; for (const t of titans) { const dx = n.x - t.x, dz = n.z - t.z, d = Math.hypot(dx, dz); if (d < 0.9 * t.h && d > 0.01) { ax += dx / d * (1 - d / (0.9 * t.h)); az += dz / d * (1 - d / (0.9 * t.h)); } }
      let dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz) || 1; dx = dx / d + ax * 1.4; dz = dz / d + az * 1.4; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      turnTo(n, Math.atan2(dx, dz), 9, dt); const sp = st.v, nx = n.x + Math.sin(n.yaw) * sp * dt, nz = n.z + Math.cos(n.yaw) * sp * dt;
      const N = Nav(); if (!N || N.free(nx, nz)) { n.x = nx; n.z = nz; } else { const s = N.slide ? N.slide(n.x, n.z, nx, nz) : null; if (s) { n.x = s[0] != null ? s[0] : s.x; n.z = s[1] != null ? s[1] : s.z; } }
      if (Math.hypot(tx - n.x, tz - n.z) < 1.4) { c.pi++; if (c.pi >= c.path.length) { if (c.mill && !(ph >= 6 && T > c.dockAt)) { const ds = goal(c); c.path = pathTo(n.x, n.z, ds[0], ds[1]); c.pi = 0; } else { c.mode = 'wait'; c.t = 0; } } }
      if (c.re <= 0) { c.re = 3.5; { const ds = goal(c); c.path = pathTo(n.x, n.z, ds[0], ds[1]); } c.pi = 0; }
    } else if (c.mode === 'wait') { setClip(c, 'N:idle', 1, false); if (boat && boat.docked && ph >= 6 && c.fate === 'live') { c.mode = 'hop'; c.t = 0; c.h0 = [n.x, n.z]; c.seat = boat.seats++; } else if (c.t > 60) { c.t = 0; } turnTo(n, Math.atan2(boat ? boat.x - n.x : 0, boat ? boat.z - n.z : 1), 4, dt); }
    else if (c.mode === 'hop') {
      const sp = boat.spots[c.seat % boat.spots.length], p = boat.place(sp.x, sp.y, sp.z), gy0 = G().gh(c.h0[0], c.h0[1]);
      // walk to the gangplank foot, up/down it, then onto the deck: a polyline, not a jump
      const gs = DK ? DK.gs : [c.h0[0], c.h0[1]], gp = DK ? boat.place(DK.gl[0], DK.gl[1], DK.gl[2]) : p, pts = [[c.h0[0], c.h0[1], gy0], [gs[0], gs[1], DK ? DK.y + 0.11 : gy0], [gp.x, gp.z, gp.y], [p.x, p.z, p.y]];
      let tot = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
      const hs = stride(n, 1.3); const dist = Math.min(tot, c.t * hs.v), u = dist / Math.max(tot, 0.01); let rem = dist, k = 0; while (k < seg.length - 1 && rem > seg[k]) { rem -= seg[k]; k++; } const f = seg[k] > 0 ? rem / seg[k] : 1;
      n.x = lerp(pts[k][0], pts[k + 1][0], f); n.z = lerp(pts[k][1], pts[k + 1][1], f); if (a) { a.gy = lerp(pts[k][2], pts[k + 1][2], f); a.carried = true; a.noCollide = true; }
      setClip(c, hs.clip, hs.rate, false); turnTo(n, Math.atan2(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]), 9, dt); if (u >= 1) { c.mode = 'aboard'; c.aboard = true; boat.crowd++; setClip(c, c.seat % 3 === 0 ? 'N:sit' : (c.seat % 3 === 1 ? 'N:kin_idle' : 'N:relaxed'), 1, false); }
    } else if (c.mode === 'aboard') {
      const sp = boat.spots[c.seat % boat.spots.length]; if (c.lx == null) { c.lx = sp.x; c.lz = sp.z; c.lt = 1 + rnd() * 3; c.lyaw = sp.yaw; c.mv = false; }
      if (c.seat % 3 !== 0) {                                                              // passengers do not freeze: they steady themselves, move about the deck, look at the Titans on the quay
        c.lt -= dt; if (c.mv) { const dx = c.gx - c.lx, dz = c.gz - c.lz, d = Math.hypot(dx, dz); if (d < 0.15) { c.mv = false; c.lt = 2 + rnd() * 5; setClip(c, c.seat % 3 === 1 ? 'N:kin_idle' : 'N:relaxed', 1, false); } else { c.lx += dx / d * 0.85 * dt; c.lz += dz / d * 0.85 * dt; c.lyaw = Math.atan2(dx, dz); } }
        else if (c.lt <= 0) { c.gx = (rnd() - 0.5) * 3.0; c.gz = -6.5 + rnd() * 14; c.mv = true; setClip(c, 'N:jog', 0.6, false); } }
      const p = boat.place(c.lx, sp.y, c.lz); n.x = p.x; n.z = p.z; n.yaw = boat.yaw + c.lyaw; const act = n.actor; if (act) { act.gy = p.y; act.carried = true; act.noCollide = true; }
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
    for (let i = 0; i < 24; i++) o.spots.push({ x: (i % 2 ? 1 : -1) * (0.85 + (i % 3) * 0.42), y: K.deck, z: -8.2 + (i >> 1) * 1.5 + (i % 3) * 0.2, yaw: (i % 2 ? -1 : 1) * 1.57 });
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
  const DECK = { x0: -1.9, x1: 1.9, z0: -8.8, z1: 9.6 };
  let rideLast = null;
  function rideStep() {                                                  // the player walks the deck: the stick moves him in the boat's own frame, clamped to the planks; the boat carries him
    if (!ride || !boat || !boat.xf) return; const cur = G().pos(), p0 = boat.place(0, ride.y, 0), px = boat.place(1, ride.y, 0), pz = boat.place(0, ride.y, 1);
    if (rideLast && !ride.lock) {
      const dx = cur.x - rideLast.x, dz = cur.z - rideLast.z, ax = px.x - p0.x, az = px.z - p0.z, bx = pz.x - p0.x, bz = pz.z - p0.z, det = ax * bz - az * bx;
      if (Math.abs(det) > 1e-6 && Math.hypot(dx, dz) < 1.2) { ride.x = clamp(ride.x + (dx * bz - dz * bx) / det, DECK.x0, DECK.x1); ride.z = clamp(ride.z + (ax * dz - az * dx) / det, DECK.z0, DECK.z1); }
    }
    const p = boat.place(ride.x, ride.y, ride.z); root.ODM.tst.setH([p.x, p.y + root.__actors.HH, p.z]); rideLast = { x: p.x, z: p.z };
    if (!root.__noRideCam) {   /* follow camera on the canal side of the barge; the look drag (wyaw) orbits it */
      const st = root.__st || {}; if (ride.cy == null) { ride.cy = 1; try { st.wyaw = 0.785; } catch (e) { } }
      const yw = st.wyaw != null ? st.wyaw : 0.785, d = 9.0, c = { x: p.x - Math.sin(yw) * d, y: p.y + 5.2, z: p.z - Math.cos(yw) * d };
      cam([c.x, c.y, c.z], [p.x + Math.sin(yw) * 2, p.y + 1.3, p.z + Math.cos(yw) * 2], 1.05);
    }
  }

  /* ======================================================== per frame ======================================================== */
  let topT = 0;
  function tick(dt) {
    for (const t of titans) tStep(t, dt);
    for (const c of civs) civStep(c, dt);
    if (ph >= 3 && ph <= 6 && T > topT) {          // keep the streets alive: whenever the running crowd thins out (eaten, boarded) more townspeople bolt out of the houses
      topT = T + 2.5; const live = civs.filter(c => c.mill && c.mode === 'flee').length;
      if (live < 30) { const C = S.crowd, R = C && C._t && C._t.R; if (R) { let add = Math.min(5, 30 - live); for (const n of R) { if (add <= 0) break; if (n.own || n.carrying) continue; const q = millPt(n); n.inside = false; n.x = q[0]; n.z = q[1]; n.own = true; n.q && (n.q.length = 0); n.path = null; n.state = 'breach'; n.once = false; const c = { n, a: n.actor, mill: true, dockAt: T + 20 + rnd() * 50, mode: 'flee', fate: 'live', t: 0, path: null, pi: 0, spd: 4.4 * (0.85 + rnd() * 0.3), delay: 0, react: 'run', seat: -1, aboard: false, re: 0.1 }; civs.push(c); add--; } } }
    }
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
  /* the dock: a real wooden quay (planks, piles, bollards, crates, barrels, lamps, gangplank) built from engine meshes along the berth */
  async function buildDock() {
    const p3 = P3(); if (!p3 || !boat) return; await p3.init(); if (!p3.ready) return;
    if (p3.dockBuilt()) { p3.dockHide(false); return; }
    for (let i = 0; i < 40 && !boat.xf; i++) await sleep(100); if (!boat.xf) return;
    const E = root.__E, cp = E.J.canalPath, pts = cp.pts, cum = cp.cum; let i = 1; while (i < cum.length - 1 && cum[i] < K.dockS) i++;
    let ux = pts[i][0] - pts[i - 1][0], uz = pts[i][1] - pts[i - 1][1]; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const f = (K.dockS - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]), cx = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, cz = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f;
    const sg = ((K.bank[0] - cx) * -uz + (K.bank[1] - cz) * ux) >= 0 ? 1 : -1, WX = -uz * sg, WZ = ux * sg, HW = 7.9;
    // slide along the canal so the dock's middle sits at the bank point, edge exactly on the quay wall
    const t = (K.bank[0] - cx) * ux + (K.bank[1] - cz) * uz, ox = cx + ux * t + WX * HW, oz = cz + uz * t + WZ * HW;
    let y = -1e9; for (let w = 0.5; w <= 5.5; w += 1) for (let u = -8; u <= 8; u += 4) y = Math.max(y, G().gh(ox + ux * u + WX * w, oz + uz * u + WZ * w) || 0);
    // the gunwale point of the boat nearest the quay
    const a = boat.place(1.5, K.deck, 0), c2 = boat.place(-1.5, K.deck, 0), da = (a.x - ox) * WX + (a.z - oz) * WZ, dc = (c2.x - ox) * WX + (c2.z - oz) * WZ, gl = da > dc ? [1.5, K.deck, 0] : [-1.5, K.deck, 0], gp = boat.place(gl[0], gl[1], gl[2]);
    p3.dock({ x: ox, z: oz, ux, uz, out: sg, y, gang: [gp.x, gp.y, gp.z] });
    DK = { x: ox, z: oz, ux, uz, WX, WZ, y, gl, gs: [ox + ux * 0.4 + WX * 0.5, oz + uz * 0.4 + WZ * 0.5], gang: [gp.x, gp.y, gp.z] };
  }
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
    quest = true; root.__respawnAt = [K.plaza[0] + 6, K.plaza[1] - 8]; boat = boatSetup(); try { await buildDock(); } catch (e) { console.warn('[breach] dock', e); } seedDock();
    try {                                                                                  // Hannes' horse: running on foot gets you caught, so the stable's rental horse is lent to you for the escape
      const Hs = S.horse; if (Hs && Hs.horses && Hs.horses.length && Hs.rentable && Hs.rentable()) {
        const sv = Hs.sv(), h = Hs.horses.find(x => x.id === Hs.RENT_ID), now = (S.state && S.state.playSec) || 0; sv.rent = { id: Hs.RENT_ID, until: now + 1500, warn: 1 }; Hs.applyOwned();
        if (h) { h.x = K.plaza[0] + 4; h.z = K.plaza[1] - 3; h.y = G().gh(h.x, h.z); h.v = 0; h.yaw = Math.PI * 0.5; h.mode = 'idle'; h.modeT = 3; if (h.a) h.a.hidden = false; }
        setTimeout(() => say('Hannes lends you his horse: climb on, it is faster than any Titan on foot.', 4200), 2000);
      }
    } catch (e) { }
  }
  /* director camera: a far, high view from inside the district so the whole wall, the sky and the Colossal are in frame; the player keeps control (the joystick still walks, the camera simply does not follow while the scene plays) */
  /* the break-in is watched from the player's own EYE LEVEL, a step behind his shoulder, and it follows him as he moves: the lens never leaves him, it just keeps the gate and the Colossal framed (a getter, so it is re-read every frame) */
  const VANT = () => ({ get p() { const me = G().pos(); return [me.x, Math.max(me.y != null ? me.y : 0, G().gh(me.x, me.z)) + 1.95, me.z - 1.6]; }, t: [0, 58, 22] });
  /* the slow build-up: the player is never taken over (free camera, free movement). Clouds gather, the rain starts, the storm breaks, flashes run through the cloud and a first bolt falls behind the wall, and only then does the director's lens come in for the transformation. About 45 seconds, calm and steady, like the anime's quiet before the strike. */
  async function stormBuild() {
    const Wx = S.weather, d0 = grade.dark; const wx = (k, p) => { try { Wx && Wx.force && Wx.force(k, p == null ? 1 : p); } catch (e) { } };
    fsm('play'); camOff(); lockOn(false); const t0 = T, ramp = (a, b, u) => a + (b - a) * clamp(u, 0, 1);
    say('Mara: Stay at the anchor and keep your eyes on the gate. Something is not right.', 5200); au('wind', 0.25); wx('cloudy', 1);
    while (T - t0 < 13 && !ending) { const u = (T - t0) / 13; grade.dark = ramp(d0, 0.22, u); grade.sky = ramp(0, 0.18, u); if (u > 0.4 && !this_rum) { this_rum = 1; au('rumble', 0.3); } await sleep(100); }
    this_rum = 0; say('The clouds are piling up over the wall…', 3800); wx('rain', 1); au('rain', 0.55); au('wind', 0.45); const t1 = T;
    while (T - t1 < 13 && !ending) { const u = (T - t1) / 13; grade.dark = ramp(0.22, 0.42, u); grade.sky = ramp(0.18, 0.3, u); if (!this_rum && u > 0.5) { this_rum = 1; au('thunder', 0.18); } await sleep(100); }
    this_rum = 0; say('Thunder. It is coming from behind the wall.', 3800); wx('storm', 1); au('rain', 0.9); au('wind', 0.7); const t2 = T; let nf = 0, nextF = 1.5;
    while (T - t2 < 17 && !ending) {
      const u = (T - t2) / 17; grade.dark = ramp(0.42, 0.62, u); grade.sky = ramp(0.3, 0.42, u);
      if (T - t2 > nextF) { nf++; nextF += 2.6 + rnd() * 2.2; const near = nf > 2; flash(0.16 + rnd() * 0.18 + (near ? 0.12 : 0), 0.3 + rnd() * 0.25, [210, 222, 255]); setTimeout(() => au('thunder', near ? 0.45 : 0.2), 500 + rnd() * 1500);
        if (nf === 3 || nf === 5) bolt((rnd() - 0.5) * 70, 30 + rnd() * 12, 58, 1.4);   /* a thin fork through the clouds, far behind the wall */ }
      await sleep(100);
    }
    say('Something is gathering behind the gate…', 3200);
  }
  let this_rum = 0;
  async function phase1() {                                              // the strike, the burst: the player keeps control
    ph = 1; await stormBuild(); grade.dark = Math.max(grade.dark, 0.6); au('rumble', 1); au('wind', 0.2); say('The sky is wrong…', 2600); const me = G().pos(); fsm('play'); const V = VANT(); cam(V.p, V.t, 1.35);
    for (let i = 0; i < 40; i++) { grade.dark = 0.6 + i / 40 * 0.2; grade.sky = 0.42 + i / 40 * 0.08; cam(V.p, [0, 64 + i * 0.05, 22], 1.35); await sleep(60); }
    au('thunder', 0.7); bolt(-16, 16, 52, 2); await sleep(1900); au('lightning'); bolt(18, 20, 52, 3); fxL.flashes.add({ peak: 0.5, dur: 0.5 }); ui('shake', 600);
    for (const c of civs) c.alarm = T + 99; await sleep(2600);
    // the transformation: the sky turns yellow, one huge bolt lands behind the gate, the world whites out, then the burst
    au('plasmaCharge', 1); au('riser', 1); (async () => { for (let i = 0; i <= 40; i++) { grade.ball = Math.pow(i / 40, 1.4); await sleep(45); } })(); fxL.rays.set([K.gateX, 50, 24], T, 2.6, 1.4); for (let i = 0; i < 20; i++) { grade.sky = 0.5 + i / 20 * 0.5; await sleep(45); }
    megaBolt(K.gateX, 24, 47); flash(0.8, 0.5); au('lightning'); await sleep(240); megaBolt(K.gateX + 2, 25, 47); flash(1, 0.7); au('lightning'); await sleep(200); bolt(K.gateX - 6, 24, 47, 6); bolt(K.gateX + 7, 26, 47, 5); await sleep(260);
    flash(1, 1.6); grade.ball = 1.6; (async () => { for (let i = 0; i < 30; i++) { grade.ball = Math.max(0, 1.6 - i / 30 * 1.6); await sleep(70); } grade.ball = 0; })(); au('boom', 1.5); au('thunder', 1); ui('shake', 1800); ui('flash', 1100); grade.heat = 1;
    fxL.shocks.add({ c: [K.gateX, 2, 24], v: 160, life: 2.4 }); fxL.shocks.add({ c: [K.gateX, 2, 24], v: 95, life: 3 });
    fire([K.gateX, 50, 26], 20, { speed: 20, up: 18, r: 8, gr: 6, l: 3.2, a: 0.85, spread: [34, 14, 8] }); fire([K.gateX, 56, 26], 14, { speed: 14, up: 24, r: 10, gr: 4, l: 3, a: 0.8, spread: [18, 10, 6] }); steam([K.gateX, 52, 26], 16, { speed: 16, up: 10, r: 10, gr: 6, l: 6, a: 0.5, spread: [50, 10, 8] });
    smoke([K.gateX, 50, 24], 12, { speed: 8, up: 10, r: 10, gr: 5, l: 12, a: 0.42, spread: [56, 8, 10] }); embers([K.gateX, 44, 25], 40, { speed: 34, up: 40, r: 0.5, gr: 0, l: 5, a: 1, spread: [12, 22, 10] });
    const alarmAt = T; for (const c of civs) { const d = Math.hypot(c.n.x - K.gateX, c.n.z - 10); c.alarm = alarmAt + clamp(d / 90, 0, 1.1) * 1.4 + rnd() * 0.6; }
    try { S.crowd.alert(me.x, me.z, 'alarm', 900); } catch (e) { }
    au('crowd', 5); await sleep(2200);
  }
  async function phase2() {                                              // the slow-motion reveal
    ph = 2; fsm('play'); await spawnColossal(); const t0 = T; let V = VANT();
    cam(V.p, [0, 64, 22], 1.35); fxL.rays.set([K.gateX, 50, 24], T, 4, 1.0);
    // the rise (C2:in), at about a quarter of speed
    const dur = 9.5; while (T - t0 < dur) { const u = (T - t0) / dur; col.vg = G().gh(K.gateX, K.colZ) - K.colH * 0.85 * Math.pow(1 - clamp(u * 1.08, 0, 1), 2.2) - K.sink * clamp(u * 1.08, 0, 1);   /* he stops at CHEST level over the wall and stays there: no rising to the waist */ colClip('idle', 0.4 + u * 0.5); { const vp = V.p; cam([vp[0] + Math.sin(T * 1.7) * 0.05, vp[1] + Math.sin(T * 2.3) * 0.03, vp[2]], [0, lerp(52, 60, u), 22], lerp(1.25, 1.12, u)); } if (rnd() < 0.1) steam([K.gateX + (rnd() > 0.5 ? 1 : -1) * (24 + rnd() * 14), 48 + rnd() * 10, 24], 1, { speed: 3, up: 4, r: 7, gr: 4, l: 5, a: 0.35, spread: [6, 4, 4] }); grade.heat = 0.85; await sleep(16); }
    au('titanRoar', 1); ui('shake', 2400); const t1 = T, rd = 5.6; while (T - t1 < rd) { const u = (T - t1) / rd; colClip('jt_roar', u * 86 / 30); { const vp = V.p; cam([vp[0] + Math.sin(T * 9) * 0.04 * (1 - u), vp[1] + Math.sin(T * 11) * 0.04 * (1 - u), vp[2]], [0, 62 + u * 3, 22], 1.12 - u * 0.08); } if (rnd() < 0.25) fire([K.gateX + (rnd() > 0.5 ? 1 : -1) * (20 + rnd() * 12), 48 + rnd() * 12, 24], 1, { speed: 6, up: 8, r: 7, gr: 5, l: 2.4, a: 0.5, spread: [14, 8, 8] }); await sleep(16); }
    grade.sky = 0.35; camOff(); fsm('play'); say('RUN. The Colossal Titan is at the gate.', 3500);
  }
  async function phase3() {                                              // the kick: slow, steady, the lens stays wide at eye level the whole time
    ph = 3; if (col) col.vg = col._gy - K.sink; await sleep(3400); fsm('play'); const t0 = T;
    const WV = VANT(); cam(WV.p, [0, 46, 18], 1.12); const dur = 6.6, hit = 0.5; let hitDone = false, started = false;
    while (T - t0 < dur) {
      const u = (T - t0) / dur, e = u * u * (3 - 2 * u);   /* eased, so the leg winds up, strikes and comes back without a jerk */
      colClip('atk02', e); const vp = WV.p; cam([vp[0] + Math.sin(T * 0.9) * 0.05, vp[1] + e * 0.35, vp[2]], [0, lerp(46, 40, e), lerp(18, 14, e)], lerp(1.12, 1.04, e));
      if (!started && u > hit - 0.22) { started = true; au('rumble', 1.5); ui('shake', 700); }
      if (!hitDone && u >= hit) { hitDone = true; au('boom', 2); au('stoneCrack', 2); ui('shake', 1700); flash(0.5, 0.35, [255, 220, 180]); fxL.shocks.add({ c: [K.gateX, 1, 4], v: 70, life: 1.3 }); breakGate(1); dust([K.gateX, 6, 2], 12, { speed: 16, up: 6, r: 5, gr: 5, l: 5, a: 0.5, spread: [14, 10, 8], fz: 1.8 }); }
      await sleep(16);
    }
    /* the leg is back: settle into the idle stance over a second, still from the wide lens (nothing overlaps the camera) */
    const t2 = T; col.vg = col._gy - K.sink; while (T - t2 < 3.2) { const v = (T - t2) / 3.2; colClip('idle', 0.4 + v * 1.2); const vp = WV.p; cam([vp[0], vp[1] + 0.35, vp[2]], [0, 40, 14], 1.04); await sleep(30); }
    await fogOut();
  }
  /* the Colossal does not pop out of the world: a wall of steam builds around him, thickens for seconds, and he is gone inside it while the rain and thunder go on */
  async function fogOut() {
    const t3 = T, dur = 9; let hid = false; au('steam', 1); au('gust', 0.6); const WV = VANT();
    while (T - t3 < dur) {
      const u = (T - t3) / dur; colClip('idle', 1.6 + u * 0.4); const vp = WV.p; cam([vp[0], vp[1] + 0.35, vp[2]], [0, 40 + u * 4, 14], 1.04 + u * 0.06);
      if (rnd() < 0.5 + u * 0.4) steam([K.gateX + (rnd() - 0.5) * 30, 12 + rnd() * 62, 24 + rnd() * 6], 3, { speed: 7 + u * 8, up: 6 + u * 6, r: 9 + u * 5, gr: 6, l: 6 + u * 3, a: 0.32 + u * 0.3, spread: [30, 40, 12] });
      if (!hid && u > 0.72) { hid = true; if (col) col.hidden = true; }
      await sleep(120);
    }
    killColossal(); say('They are coming… listen.', 3200); camOff(); lockOn(false); fsm('play');
    /* the roars: far off first, then closer, then the ground itself shakes, with the rain still falling */
    for (let i = 0; i < 6 && !ending; i++) { au('titanRoar', 0.18 + i * 0.13); if (i === 2) say('Titans… they are coming through the gate!', 3600); if (i >= 3) ui('shake', 500 + i * 120); await sleep(2100 + rnd() * 900); }
  }
  async function phase4() {                                              // the Titans pour in: two abreast, pair after pair, then they scatter
    ph = 4; const n = CAST.length; say('Titans are in the district!', 3200);
    try { S.quests.objDone('breach_escape', 'flee'); } catch (e) { }
    for (let i = 0; i < n && !ending; i++) {
      const side = i % 2 ? 1 : -1, pr = i >> 1, lane = side * (2.4 + rnd() * 1.6), z0 = 36 + rnd() * 3 + (i % 2) * 1.5;
      const t = mkTitan(i, lane + (rnd() - 0.5) * 1.2, z0, { gate: lane }); if (t) { t.gx = lane; gaitClip(t, t.v); au('titanRoar', 0.5 + rnd() * 0.4); }
      if (i % 2) { if (pr === 0) ui('shake', 600); await sleep(2600 + rnd() * 1500); } else await sleep(250 + rnd() * 350);
    }
  }
  async function phase5() { }                                           // (the civilians' flight is running since phase 1: nothing more to start)
  let late = false;
  async function phase6() {
    ph = 6; boat.docked = true; late = false; say('Get to the canal. The last boat is waiting at the quay.', 4200); const t0 = T; let warned = 0, maraSaid = 0;
    for (let i = 0; i < 2000 && !ending; i++) {
      await sleep(250); const me = G().pos(), d = Math.hypot(me.x - K.bank[0], me.z - K.bank[1]); if (d < 7) break;
      const el = T - t0; if (d < 16 && !maraSaid) { maraSaid = 1; say('Mara: Here! The boat is ready. Come on, get aboard!', 3600); } if (el > 75 && warned < 1) { warned = 1; say('The captain is shouting: the boat leaves soon!', 3000); au('bell', 0.6); }
      if (el > 105 && warned < 2) { warned = 2; say('Last call for the boat!', 2600); au('bell', 1); }
      if (el > 125) { late = true; break; }
    }
  }
  /* step the player onto the deck (never a teleport from afar: the player has to be at the boat) */
  async function boardNow() {
    try { const m = S.horse && S.horse.mounted && S.horse.mounted(); if (m) { S.horse.dismount(true); await sleep(1400); } } catch (e) { }
    say('Boarding the last boat…', 2600); au('splash', 0.3); fsm('cutscene'); const from = G().pos(), sp = { x: 0.0, y: K.deck, z: -1.0 }, t0 = T; const target = () => boat.place(sp.x, sp.y, sp.z);
    for (; ;) { const u = clamp((T - t0) / 2.4, 0, 1), p = target(); root.ODM.tst.setH([lerp(from.x, p.x, u), lerp(from.y, p.y + root.__actors.HH, u) + Math.sin(u * Math.PI * 6) * 0.04 + Math.sin(u * Math.PI) * 0.25, lerp(from.z, p.z, u)]); if (u >= 1) break; await sleep(16); }
    ride = { x: sp.x, y: sp.y, z: sp.z }; rideLast = null; fsm('play'); try { S.quests.objDone('breach_escape', 'board'); S.quests.objDone('breach_escape', 'meet'); } catch (e) { }
  }
  async function phase7() {
    ph = 7;
    // a Titan has seen the boat
    const big = mkTitan(0, K.bank[0] - 90, K.bank[1] + 30, { h: 6.2, boss: true }); if (big) { big.mode = 'boat'; big.gx = K.bank[0] - 22; big.gz = K.bank[1] + 4; big.v = 5.6; big.hold = false; au('titanRoar', 1); say('A Titan has seen the boat!', 3000); }
    const chase = () => { if (big) { big.hold = false; big.gx = lerp(K.bank[0], boat.x, 0.9) + 9; big.gz = K.bank[1] + 6 + Math.sin(T * 0.6) * 3; big.v = 5.2; big.mode = 'boat'; } };
    if (!late) {
      await boardNow();
      say('Hold on. The captain is waiting for the others.', 3000);
      const w0 = T; while (T - w0 < 22 && civs.filter(c => c.fate === 'live' && c.mode !== 'aboard' && c.mode !== 'eaten').length > 0 && boat.crowd < 18) await sleep(250);
      if (big) { big.gx = K.bank[0] - 12; big.gz = K.bank[1] + 2; } await sleep(1200);
      fsm('play'); boat.docked = false; boat.departed = true; boat.vmax = 6.2; au('bell', 1); au('splash', 1); say('Cast off!', 2000);
      const t1 = T; let ended = false;
      while (!ended) { const u = T - t1; chase(); if (u > 26 || boat.s < 200) ended = true; await sleep(16); }
      return;
    }
    // too late: the boat leaves without the player, who must reach it downstream (no teleport)
    try { S.quests.objDone('breach_escape', 'quay'); S.quests.objDone('breach_escape', 'board'); } catch (e) { }
    say('The boat is leaving without you! It will wait at the downstream landing. RUN!', 5200); au('bell', 1); au('splash', 1);
    const w0 = T; while (T - w0 < 6 && civs.some(c => c.fate === 'live' && c.mode === 'hop')) await sleep(250);
    boat.docked = false; boat.departed = true; boat.vmax = 6.2;
    let stopped = false;
    while (!stopped && !ending) { chase(); if (boat.s <= K.outS + 0.4) stopped = true; await sleep(16); }
    boat.docked = true; if (big) { big.mode = 'stare'; }
    say('The boat is waiting at the downstream landing!', 3600); au('bell', 0.8);
    for (let i = 0; i < 6000 && !ending; i++) { await sleep(250); const me = G().pos(); if (Math.hypot(me.x - K.out[0], me.z - K.out[1]) < 9) break; }
    if (ending) return;
    await boardNow(); say('Go, go, go!', 2000); fsm('play'); boat.docked = false; boat.vmax = 6.2; au('bell', 1); const t3 = T; while (T - t3 < 9) await sleep(50);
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
    ending = true; try { camOff(); lockOn(false); } catch (e) { } try { S.weather && S.weather.force && S.weather.force(null); } catch (e) { }
    for (const t of titans) { try { root.__actors.remove(t.a.id); } catch (e) { } } titans.length = 0; killColossal(); release(); root.__respawnAt = null; try { setHole(0); if (root.__E) root.__E.holes = []; bitesAt.length = 0; } catch (e) { }
    try { P3() && P3().dockBuilt() && P3().dockHide(true); } catch (e) { } DK = null; if (boat) { boat.b.lat = 0; boat.b.speed = 1.3; boat = null; } ride = null; grade.dark = grade.heat = grade.sky = grade.ball = 0; ovClose(); B.running = false; ph = 0;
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
  B._dbg = () => ({ get DK() { return DK; }, p3: P3() ? { ready: P3().ready, dock: P3().dockBuilt(), hid: root.__E && root.__E.hidden ? [...root.__E.hidden].join(",") : "" } : null, titans, civs, boat, ph, chunks, K, col, get hole() { return hole; }, T, get ride() { return ride; }, deck() { try { const q = boat.place(0, K.deck, 0), q2 = boat.place(0, 0, 0); return [q.y, q2.y, G().pos().y, root.__actors.HH]; } catch (e) { return String(e); } } });
  S.ready && S.ready('breach');
})(typeof window !== 'undefined' ? window : globalThis);
