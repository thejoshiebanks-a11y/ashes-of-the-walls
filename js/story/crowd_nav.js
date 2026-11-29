/* Ashes of the Walls — civilian navigation. NOT a second navigation system: it reads the engine's own 1 m collision grid (district.json "collide":
 * the grid the game already collides against), adds an incremental A* with string-pulling on top of it, and keeps a small dynamic layer for the
 * props the crowd places. Pure functions, unit-tested in tests/crowd.test.js. */
(function (root) {
  'use strict';
  const Nav = {};
  let X0 = 0, Z0 = 0, CS = 1, N = 0, blocked = null, safe = null, comp = null, dyn = null, stamp = null, gS = null, par = null, closed = null, heapI = null, heapF = null, runId = 0, active = null;

  /* ---- grid ---- */
  Nav.init = function (collide) {                    // collide = { rect:[x0,z0,w,h], n, bits:<base64, 1 bit per cell, 1 = blocked, MSB-first bit order, same as viewer.js> }
    const bin = typeof atob === 'function' ? atob(collide.bits) : Buffer.from(collide.bits, 'base64').toString('binary');
    N = collide.n; X0 = collide.rect[0]; Z0 = collide.rect[1]; CS = collide.rect[2] / N;
    blocked = new Uint8Array(N * N); dyn = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) blocked[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    Nav.rebuild(); return Nav;
  };
  Nav.rebuild = function () {                         // "safe" = this cell and its 8 neighbours are free: a body fits with a 1 m margin
    safe = new Uint8Array(N * N);
    for (let r = 1; r < N - 1; r++) for (let c = 1; c < N - 1; c++) {
      const i = r * N + c; if (blocked[i] | dyn[i]) continue; let ok = 1;
      for (let k = 0; k < 9 && ok; k++) { const j = i + (k / 3 | 0) * N - N + (k % 3) - 1; if (blocked[j] | dyn[j]) ok = 0; }
      safe[i] = ok;
    }
    comp = new Int32Array(N * N); let id = 0; const stack = new Int32Array(N * N);
    for (let s = 0; s < N * N; s++) {
      if (!safe[s] || comp[s]) continue; id++; let sp = 0; stack[sp++] = s; comp[s] = id;
      while (sp) { const i = stack[--sp], r = (i / N) | 0, c = i - r * N;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue; const j = rr * N + cc; if (safe[j] && !comp[j]) { comp[j] = id; stack[sp++] = j; } } }
    }
    if (!stamp) { stamp = new Uint32Array(N * N); gS = new Float32Array(N * N); par = new Int32Array(N * N); closed = new Uint32Array(N * N); heapI = new Int32Array(262144); heapF = new Float32Array(262144); }
    return Nav;
  };
  Nav.size = () => N; Nav.cell = CSget; function CSget() { return CS; }
  const ci = (x, z) => { const c = Math.floor((x - X0) / CS), r = Math.floor((z - Z0) / CS); return (r < 0 || c < 0 || r >= N || c >= N) ? -1 : r * N + c; };
  const cx = i => X0 + ((i % N) + .5) * CS, cz = i => Z0 + (((i / N) | 0) + .5) * CS;
  Nav.free = (x, z) => { const i = ci(x, z); return i >= 0 && !blocked[i] && !dyn[i]; };          // a point a body may stand on (hard collision)
  Nav.safe = (x, z) => { const i = ci(x, z); return i >= 0 && safe[i] === 1; };                    // with a margin (what paths use)
  Nav.comp = (x, z) => { const i = ci(x, z); return i < 0 ? 0 : comp[i]; };
  Nav.blockDisk = function (x, z, r, on) {                                                         // props the crowd adds close their cells
    for (let dz = -r; dz <= r; dz += CS * .5) for (let dx = -r; dx <= r; dx += CS * .5) if (dx * dx + dz * dz <= r * r) { const i = ci(x + dx, z + dz); if (i >= 0) dyn[i] = on === false ? 0 : 1; }
  };
  Nav.nearest = function (x, z, maxR) {                                                            // nearest safe cell centre (spiral search)
    const i0 = ci(x, z); if (i0 >= 0 && safe[i0]) return [cx(i0), cz(i0)];
    const R = Math.ceil((maxR || 8) / CS); let best = null, bd = 1e9;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = dx * dx + dz * dz; if (d >= bd) continue; const i = ci(x + dx * CS, z + dz * CS); if (i >= 0 && safe[i]) { bd = d; best = i; } }
    return best === null ? null : [cx(best), cz(best)];
  };
  Nav.los = function (ax, az, bx, bz) {                                                            // straight line over safe cells?
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / (CS * .5)));
    for (let k = 0; k <= n; k++) { const t = k / n, i = ci(ax + (bx - ax) * t, az + (bz - az) * t); if (i < 0 || !safe[i]) return false; } return true;
  };

  /* ---- incremental A*: step() a little every frame so a long route never costs a frame ---- */
  function hpush(n, i, f) { let k = n; heapI[k] = i; heapF[k] = f; while (k > 0) { const p = (k - 1) >> 1; if (heapF[p] <= heapF[k]) break; const ti = heapI[p], tf = heapF[p]; heapI[p] = heapI[k]; heapF[p] = heapF[k]; heapI[k] = ti; heapF[k] = tf; k = p; } return n + 1; }
  function hpop(n) { n--; heapI[0] = heapI[n]; heapF[0] = heapF[n]; let k = 0; for (;;) { let l = 2 * k + 1, r = l + 1, m = k; if (l < n && heapF[l] < heapF[m]) m = l; if (r < n && heapF[r] < heapF[m]) m = r; if (m === k) break; const ti = heapI[m], tf = heapF[m]; heapI[m] = heapI[k]; heapF[m] = heapF[k]; heapI[k] = ti; heapF[k] = tf; k = m; } return n; }
  const OCT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  Nav.Plan = function (sx, sz, gx, gz, maxExp) {
    const p = { done: false, path: null, fail: false, exp: 0 };
    let s = ci(sx, sz), g = ci(gx, gz);
    if (s < 0 || g < 0) { p.done = p.fail = true; return p; }
    if (!safe[s]) { const q = Nav.nearest(sx, sz, 4); if (!q) { p.done = p.fail = true; return p; } s = ci(q[0], q[1]); }
    if (!safe[g]) { const q = Nav.nearest(gx, gz, 6); if (!q) { p.done = p.fail = true; return p; } g = ci(q[0], q[1]); }
    if (comp[s] !== comp[g]) { p.done = p.fail = true; return p; }                              // different islands: never search
    const gr = (g / N) | 0, gc = g - gr * N; let n = 0, id = 0; maxExp = maxExp || 60000;
    const init = () => { id = ++runId; n = 0; p.exp = 0; stamp[s] = id; gS[s] = 0; par[s] = -1; n = hpush(n, s, 0); active = p; };   // the search buffers are shared: a plan that lost them (another plan ran meanwhile) restarts cleanly instead of reading someone else's data
    p.step = function (budget) {
      if (p.done) return true; if (active !== p) init();
      for (let b = 0; b < budget && n > 0; b++) {
        const i = heapI[0]; n = hpop(n); if (closed[i] === id) continue; closed[i] = id; p.exp++;
        if (i === g) { const out = []; for (let k = i; k >= 0; k = par[k]) out.push([cx(k), cz(k)]); out.reverse(); p.path = Nav.smooth(out, sx, sz, gx, gz); p.done = true; return true; }
        if (p.exp > maxExp) break;
        const r = (i / N) | 0, c = i - r * N;
        for (let k = 0; k < 8; k++) {
          const o = OCT[k], rr = r + o[1], cc = c + o[0]; if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue; const j = rr * N + cc; if (!safe[j] || closed[j] === id) continue;
          if (o[2] > 1.2 && (!safe[r * N + cc] || !safe[rr * N + c])) continue;                    // no cutting corners
          const ng = gS[i] + o[2]; if (stamp[j] !== id || ng < gS[j]) { stamp[j] = id; gS[j] = ng; par[j] = i; const dx = Math.abs(cc - gc), dz = Math.abs(rr - gr); n = hpush(n, j, ng + (dx + dz) + (1.4142 - 2) * Math.min(dx, dz)); }
        }
      }
      if (n === 0 || p.exp > maxExp) { p.done = p.fail = true; } return p.done;
    };
    return p;
  };
  Nav.smooth = function (pts, sx, sz, gx, gz) {                                                     // string pulling over the safe grid; the exact goal is kept
    if (pts.length < 3) return [[gx, gz]];
    const out = []; let a = [sx, sz], k = 0;
    while (k < pts.length - 1) { let far = k + 1; for (let j = pts.length - 1; j > k; j--) if (Nav.los(a[0], a[1], pts[j][0], pts[j][1])) { far = j; break; } a = pts[far]; out.push(a); k = far; }
    out[out.length - 1] = [gx, gz]; return out;
  };
  Nav.path = function (sx, sz, gx, gz) { const p = Nav.Plan(sx, sz, gx, gz); if (!p.done) while (!p.step(4000)); return p.fail ? null : p.path; };   // synchronous (tests, init)
  Nav.pathLen = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };

  /* ---- steering helpers ---- */
  Nav.angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return d; };
  Nav.slide = function (x, z, nx, nz) {                                                            // hard collision: try the move, then each axis alone, else stay
    if (Nav.free(nx, nz)) return [nx, nz]; if (Nav.free(nx, z)) return [nx, z]; if (Nav.free(x, nz)) return [x, nz]; return [x, z];
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Nav; else root.STORY = root.STORY || {}, root.STORY.nav = Nav;
})(typeof window !== 'undefined' ? window : globalThis);
