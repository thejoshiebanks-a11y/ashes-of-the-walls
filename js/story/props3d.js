/* Runtime 3D props for the story layer (0.9.78 r3): real instanced meshes drawn by the district engine (E.addMesh).
   - rocks / rubble piles from the supplied dirty_stones_pile model (assets/debris/rocks.bin + stone0-2.jpg, decimated per rock)
   - gate / wall pieces (bricks, ashlar blocks, planks, beams, iron) that use the district's OWN gate and wall materials
   - the quay dock (planks, piles, bollards, crates, barrels, lamp posts, gangplank)
   S.props3d.piece(kind,x,y,z,s,tint)->handle, per-frame add(); see breach.js for the physics. */
(function (root) {
  'use strict';
  const S = root.STORY, P = S.props3d = { ready: false, busy: null, E: null }, TAU = Math.PI * 2;
  let E = null, geo = {}, bufs = {}, cnt = {}, dockOn = false, dockH = [];
  const MAT = { brick: 23, wall: 22, ash: 24, plank: 30, wood: 26, dark: 25, sbrick: 27, white: 33 };
  /* ---------- tiny mesh builder ---------- */
  function Mesh() { this.v = []; this.i = []; }
  Mesh.prototype.quad = function (a, b, c, d, n, uv) { const o = this.v.length / 8; for (const [p, t] of [[a, [0, 0]], [b, [uv[0], 0]], [c, [uv[0], uv[1]]], [d, [0, uv[1]]]]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], t[0], t[1]); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  /* box centred at (cx,cy,cz), size w(x) h(y) d(z), rotated by yaw about Y, uv repeat per world unit */
  Mesh.prototype.box = function (cx, cy, cz, w, h, d, yaw, uvs, pitch) {
    uvs = uvs || 1; const cs = Math.cos(yaw || 0), sn = Math.sin(yaw || 0), cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0);
    const T = (x, y, z) => { const y2 = y * cp - z * sp, z2 = y * sp + z * cp; return [cx + x * cs + z2 * sn, cy + y2, cz - x * sn + z2 * cs]; };
    const N = (x, y, z) => { const y2 = y * cp - z * sp, z2 = y * sp + z * cp; return [x * cs + z2 * sn, y2, -x * sn + z2 * cs]; };
    const x = w / 2, y = h / 2, z = d / 2;
    this.quad(T(-x, -y, z), T(x, -y, z), T(x, y, z), T(-x, y, z), N(0, 0, 1), [w * uvs, h * uvs]); this.quad(T(x, -y, -z), T(-x, -y, -z), T(-x, y, -z), T(x, y, -z), N(0, 0, -1), [w * uvs, h * uvs]);
    this.quad(T(x, -y, z), T(x, -y, -z), T(x, y, -z), T(x, y, z), N(1, 0, 0), [d * uvs, h * uvs]); this.quad(T(-x, -y, -z), T(-x, -y, z), T(-x, y, z), T(-x, y, -z), N(-1, 0, 0), [d * uvs, h * uvs]);
    this.quad(T(-x, y, z), T(x, y, z), T(x, y, -z), T(-x, y, -z), N(0, 1, 0), [w * uvs, d * uvs]); this.quad(T(-x, -y, -z), T(x, -y, -z), T(x, -y, z), T(-x, -y, z), N(0, -1, 0), [w * uvs, d * uvs]);
  };
  Mesh.prototype.cyl = function (cx, y0, cz, r, h, seg, uvs, r1) {
    seg = seg || 10; uvs = uvs || 1; r1 = r1 == null ? r : r1; const o0 = this.v.length / 8;
    for (let s = 0; s <= seg; s++) { const a = s / seg * TAU, c = Math.cos(a), sn = Math.sin(a); this.v.push(cx + c * r, y0, cz + sn * r, c, 0, sn, s / seg * TAU * r * uvs, 0); this.v.push(cx + c * r1, y0 + h, cz + sn * r1, c, 0, sn, s / seg * TAU * r * uvs, h * uvs); }
    for (let s = 0; s < seg; s++) { const a = o0 + s * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const oc = this.v.length / 8; this.v.push(cx, y0 + h, cz, 0, 1, 0, 0.5, 0.5); for (let s = 0; s <= seg; s++) { const a = s / seg * TAU; this.v.push(cx + Math.cos(a) * r1, y0 + h, cz + Math.sin(a) * r1, 0, 1, 0, 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); }
    for (let s = 0; s < seg; s++) this.i.push(oc, oc + 2 + s, oc + 1 + s);
  };
  Mesh.prototype.out = function () { return { v: new Float32Array(this.v), idx: new Uint32Array(this.i) }; };

  /* ---------- loading ---------- */
  async function bmp(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
  P.init = function () {
    if (P.ready) return Promise.resolve(true); if (P.busy) return P.busy;
    P.busy = (async () => {
      E = P.E = root.__E; if (!E || !E.addMesh) return false; if (!E.hidden) E.hidden = new Set();
      // unit pieces that take the district's own materials (the same stone, brick, plank and gate-wood the wall and gate are made of)
      const pieces = { dbBrick: ['brick', [0.5, 0.24, 0.26], 70, 2.2], dbWall: ['wall', [0.9, 0.55, 0.55], 70, 1.2], dbAsh: ['ash', [0.75, 0.45, 0.5], 70, 1.2], dbPlank: ['plank', [1.7, 0.1, 0.3], 70, 1.4], dbBeam: ['wood', [2.2, 0.22, 0.22], 40, 1.2], dbIron: ['dark', [0.9, 0.12, 0.12], 16, 1] };
      for (const k in pieces) { const [m, [w, h, d], cap, uvs] = pieces[k], mm = new Mesh(); mm.box(0, 0, 0, w, h, d, 0, uvs); const o = mm.out(); geo[k] = E.addMesh(k, { v: o.v, idx: o.idx, mat: MAT[m], cap }); E.hidden.add(k); cnt[k] = 0; bufs[k] = new Float32Array(cap * 16); bufs[k].cap = cap; }
      // rocks and the pile from the supplied model
      try {
        const rb = await (await fetch('assets/debris/rocks.bin')).arrayBuffer(), hl = new DataView(rb).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(rb, 4, hl))), vo = 4 + hl, io = vo + H.vBytes;
        const texI = [];
        for (let t = 0; t < 3; t++) { const b = await bmp('assets/debris/stone' + t + '.jpg'); texI[t] = E.texs.length; E.texs.push(E.texFromBitmap(b, true, true, true)); b.close && b.close(); }
        const VF = new Float32Array(rb.slice(vo, io)), IX = new Uint16Array(rb.slice(io, io + H.iBytes));
        P.rockNames = []; P.rockSize = {};
        for (const g of H.geoms) {
          const v = VF.subarray(g.vOff * 8, (g.vOff + g.vN) * 8), idx = new Uint32Array(g.iN); for (let q = 0; q < g.iN; q++) idx[q] = IX[g.iOff + q];
          const cap = g.kind === 'pile' ? 6 : 30; geo[g.name] = E.addMesh(g.name, { v, idx, mat: { tex: texI[g.tex], color: [1, 1, 1] }, cap }); E.hidden.add(g.name); cnt[g.name] = 0; bufs[g.name] = new Float32Array(cap * 16); bufs[g.name].cap = cap; P.rockSize[g.name] = g.size;
          if (g.kind === 'rock') P.rockNames.push(g.name);
        }
      } catch (e) { console.warn('[props3d] rocks', e); P.rockNames = []; }
      P.ready = true; return true;
    })();
    return P.busy;
  };
  /* ---------- per-frame instance list ---------- */
  P.begin = function () { for (const k in cnt) cnt[k] = 0; };
  const M = new Float32Array(16);
  /* axis-angle rotation, uniform or per-axis scale (sx,sy,sz) */
  P.add = function (name, x, y, z, ax, ay, az, ang, sx, sy, sz, tint) {
    const b = bufs[name]; if (!b) return; const n = cnt[name]; if (n >= b.cap) return; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c, o = n * 16; sy = sy == null ? sx : sy; sz = sz == null ? sx : sz;
    b[o] = (t * ax * ax + c) * sx; b[o + 1] = (t * ax * ay - s * az) * sy; b[o + 2] = (t * ax * az + s * ay) * sz; b[o + 3] = x;
    b[o + 4] = (t * ax * ay + s * az) * sx; b[o + 5] = (t * ay * ay + c) * sy; b[o + 6] = (t * ay * az - s * ax) * sz; b[o + 7] = y;
    b[o + 8] = (t * ax * az - s * ay) * sx; b[o + 9] = (t * ay * az + s * ax) * sy; b[o + 10] = (t * az * az + c) * sz; b[o + 11] = z;
    const tn = tint || [1, 1, 1]; b[o + 12] = tn[0]; b[o + 13] = tn[1]; b[o + 14] = tn[2]; b[o + 15] = 1; cnt[name] = n + 1;
  };
  /* upload the frame: meshes with no instances are hidden */
  const BB = [-400, -40, -400, 400, 120, 400];
  P.end = function () { if (!E) return; for (const k in cnt) { const n = cnt[k]; if (n > 0) { geo[k].set(bufs[k], n, BB); E.hidden.delete(k); } else { geo[k].ch.n = 0; E.hidden.add(k); } } };
  P.hideAll = function () { if (!E) return; for (const k in cnt) { cnt[k] = 0; geo[k].ch.n = 0; E.hidden.add(k); } };
  P.mesh = name => geo[name];

  /* ---------- the dock ---------- */
  P.dock = function (o) {            // o: {x,z (bank point), ux,uz (unit vector along the canal), y (quay level), gang:[x,y,z] boat gunwale point}
    if (!E || dockOn) return; dockOn = true;
    const ux = o.ux, uz = o.uz, wx = -uz, wz = ux;                    // w = away from the water (sign fixed by the caller through o.out)
    const sg = o.out || 1, WX = wx * sg, WZ = wz * sg, y0 = o.y + 0.11;
    const at = (u, w) => [o.x + ux * u + WX * w, o.z + uz * u + WZ * w], yaw = Math.atan2(ux, uz) + Math.PI / 2;      // box local x along u
    const yW = Math.atan2(WX, WZ), yU = Math.atan2(-uz, ux), hdg = Math.atan2(ux, uz);   // yaw that puts a box's long side along w (away from the water) / along u (along the canal)
    const pl = new Mesh(), wd = new Mesh(), dk = new Mesh();
    // deck: boards run away from the water, laid side by side
    for (let u = -8.6; u < 8.6; u += 0.36) { const [cx, cz] = at(u + 0.18, 3.0); pl.box(cx, y0, cz, 0.34, 0.1, 5.2, yW, 1.4); }
    for (const u of [-8, -4, 0, 4, 8]) { const [cx, cz] = at(u, 3.0); wd.box(cx, y0 - 0.13, cz, 0.3, 0.16, 5.3, yW, 1.2); }
    // front fender beam and a kerb at the back
    { const [cx, cz] = at(0, 0.28); wd.box(cx, y0 + 0.08, cz, 17.6, 0.3, 0.34, yU, 1.2); const [bx, bz] = at(0, 5.75); wd.box(bx, y0 + 0.07, bz, 17.6, 0.22, 0.3, yU, 1.2); }
    // piles down the wall face and tall mooring posts
    for (let u = -8.4; u <= 8.5; u += 2.1) { const [cx, cz] = at(u, 0.05); wd.cyl(cx, -3.4, cz, 0.2, y0 + 3.4 + (Math.round((u + 8.4) / 2.1) % 2 ? 0.1 : 0.75), 9, 1.2); }
    for (const u of [-6.3, 0, 6.3]) { const [cx, cz] = at(u, 0.7); dk.cyl(cx, y0, cz, 0.15, 0.55, 9, 1, 0.21); dk.cyl(cx, y0 + 0.55, cz, 0.24, 0.1, 9, 1, 0.24); }
    // crates, barrels, sacks stacked where the people queue
    const cr = [[-7.2, 4.4, 0.8, 0.3], [-7.2, 4.4, 0.7, 1.1], [-6.4, 4.7, 0.75, 0.9], [7.2, 4.2, 0.85, 0.4], [7.3, 3.4, 0.7, 0.2], [6.5, 4.6, 0.7, 1.3], [7.0, 4.4, 0.6, 0.6]];
    let ycs = [y0 + 0.4, y0 + 1.15, y0 + 0.37, y0 + 0.43, y0 + 0.36, y0 + 0.36, y0 + 1.1]; cr.forEach((c, i) => { const [cx, cz] = at(c[0], c[1]); wd.box(cx, ycs[i], cz, c[2], c[2] * 0.82, c[2], c[3] + hdg, 1.1); });
    for (const [u, w] of [[-5.6, 5.0], [-5.0, 5.3], [5.6, 5.1], [5.9, 4.6], [-8.2, 2.2]]) { const [cx, cz] = at(u, w); wd.cyl(cx, y0, cz, 0.29, 0.78, 12, 1.1, 0.26); dk.cyl(cx, y0 + 0.2, cz, 0.3, 0.05, 12, 1, 0.3); dk.cyl(cx, y0 + 0.58, cz, 0.3, 0.05, 12, 1, 0.3); }
    // lamp posts with a lantern each end
    for (const u of [-8.4, 8.4]) { const [cx, cz] = at(u, 5.4); dk.cyl(cx, y0, cz, 0.09, 2.6, 8, 1); dk.box(cx, y0 + 2.78, cz, 0.42, 0.5, 0.42, 0, 1); }
    // ropes from the posts to the boat (visual), and the gangplank
    if (o.gang) {
      const [gx0, gz0] = at(0.4, 0.4), g = o.gang, dx = g[0] - gx0, dz = g[2] - gz0, dy = g[1] - y0, L = Math.hypot(dx, dz), pitch = -Math.atan2(dy, L);
      pl.box((gx0 + g[0]) / 2, (y0 + g[1]) / 2 + 0.05, (gz0 + g[2]) / 2, 1.5, 0.09, Math.hypot(L, dy) + 0.5, Math.atan2(dx, dz), 1.4, pitch);
      for (const sd of [-1, 1]) { const cx = (gx0 + g[0]) / 2 - dz / L * sd * 0.72, cz = (gz0 + g[2]) / 2 + dx / L * sd * 0.72; dk.box(cx, (y0 + g[1]) / 2 + 0.55, cz, 0.04, 0.04, Math.hypot(L, dy) + 0.3, Math.atan2(dx, dz), 1, pitch); }
    }
    for (const [m, nm, mat, col] of [[pl, 'dockPlank', MAT.plank, [1, 1, 1]], [wd, 'dockWood', MAT.wood, [1.55, 1.4, 1.25]], [dk, 'dockDark', MAT.dark, [1, 1, 1]]]) {
      const q = m.out(); const h = E.addMesh(nm, { v: q.v, idx: q.idx, mat, cap: 1 }); const id = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, col[0], col[1], col[2], 1]); h.set(id, 1, [o.x - 40, o.y - 6, o.z - 40, o.x + 40, o.y + 8, o.z + 40]); dockH.push([nm, h]);
    }
  };
  P.dockHide = function (hide) { if (!E) return; for (const [nm] of dockH) { if (hide) E.hidden.add(nm); else E.hidden.delete(nm); } };
  P.dockBuilt = () => dockOn;
})(window);
