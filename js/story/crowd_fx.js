/* Ashes of the Walls — civilian ecosystem, part 2: assets and presentation.
 *  - merges the 50 baked civilian activity clips (assets/npc_anims.bin) into the engine's existing clip table (no new animation player);
 *  - loads the props model (Fantasy Props MegaKit, CC0) and draws one prop at a time as an ordinary static actor;
 *  - holds props in a hand / against the chest by reading the holder's real joint positions after the pose is built (the engine's onPose hook);
 *  - speech bubbles for civilians. */
(function (root) {
  'use strict';
  const S = root.STORY, C = S.crowd = S.crowd || {}, FX = C.fx = {};
  const V = () => '?v=' + (root.__APP_VERSION || '');
  const grab = async (u, json) => { const r = await fetch(u + V()); if (!r.ok) throw new Error(u + ' ' + r.status); return json ? r.json() : r.arrayBuffer(); };

  /* ---- clips ---- */
  FX.loadClips = async function () {
    const AN = root.__AN; if (!AN) throw new Error('animation table not ready'); if (AN.meta.clips['N:idle']) return true;
    const [meta, buf] = await Promise.all([grab('data/npc_clips.json', true), grab('assets/npc_anims.bin', false)]);
    const raw = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    const old = AN.i16, add = new Int16Array(raw), merged = new Int16Array(old.length + add.length); merged.set(old); merged.set(add, old.length);
    for (const k in meta.clips) { const c = meta.clips[k]; AN.meta.clips[k] = { n: c.n, fps: c.fps, o: old.byteLength + c.o, v: c.v, loop: c.loop }; }
    AN.i16 = merged; return true;
  };
  FX.clip = n => root.__AN && root.__AN.meta.clips[n];
  FX.clipLen = n => { const c = FX.clip(n); return c ? (c.n - 1) / 30 : 1; };

  /* ---- props ---- */
  let info = null, loading = null; const free = [];
  FX.loadProps = function () {
    if (loading) return loading;
    return loading = (async () => {
      if (root.__actors.has('props')) { info = FX.info = await grab('assets/props/props.info.json', true); return true; }
      const P = 'assets/props/';
      const [meta, inf, bin] = await Promise.all([grab(P + 'props.meta.json', true), grab(P + 'props.info.json', true), grab(P + 'props.bin', false)]);
      const tex = await Promise.all(Array.from({ length: inf.tex }, (_, i) => grab(P + 'props.t' + i + '.webp', false)));
      root.__MODELS = root.__MODELS || {}; root.__MODELS.props = { meta, bin: new Uint8Array(bin), tex: tex.map(t => new Uint8Array(t)) };
      await root.__actors.loadModel('props'); if (!root.__actors.has('props')) throw new Error('props model could not be built'); info = FX.info = inf; return true;
    })().catch(e => { loading = null; throw e; });
  };
  FX.size = name => { const p = info && info.props[name]; return p ? [p.max[0] - p.min[0], p.max[1] - p.min[1], p.max[2] - p.min[2]] : [1, 1, 1]; };
  const tintFor = () => { const T = info.tints; return m => { const t = T[m]; return t ? [t[0], t[1], t[2], 1] : null; }; };
  FX.prop = function (name, o) {                                          // a prop actor; reuses pooled actors so nothing is allocated while playing
    if (!info || !info.props[name]) return null; o = o || {};
    let a = free.pop(); const pre = name + '|', re = { test: m => m.indexOf(pre) !== 0 };
    if (!a) { a = root.__actors.add({ key: 'props', static: true, kind: 'prop', x: 0, z: 0, yaw: 0, scale: 1 }); a.tintFn = tintFn_; }
    else if (root.__actors.list.indexOf(a) < 0) root.__actors.list.push(a);
    a.late = true; a.skipRe = re; a.pname = name; a.hidden = false; a.mat = null; a.x = o.x || 0; a.z = o.z || 0; a.y = o.y || 0; a.yaw = o.yaw || 0; a.scale = o.scale || 1; a.pitch = o.pitch || 0; return a;
  };
  let tintFn_ = null; FX.armTint = () => { tintFn_ = tintFor(); }; FX.tint = () => tintFn_;
  FX.release = function (a) { if (!a) return; a.hidden = true; a.mat = null; a.attach = null; const i = root.__actors.list.indexOf(a); if (i >= 0) root.__actors.list.splice(i, 1); if (free.indexOf(a) < 0) free.push(a); };
  FX.place = function (a, x, y, z, yaw, s) {                              // ground placement (yaw only) -> full matrix so the draw path is the same as held props
    const c = Math.cos(yaw), n = Math.sin(yaw); s = s || a.scale || 1; a.x = x; a.z = z; a.y = y; a.yaw = yaw;
    const m = a.mat || (a.mat = new Float32Array(16)); m[0] = c * s; m[1] = 0; m[2] = -n * s; m[3] = 0; m[4] = 0; m[5] = s; m[6] = 0; m[7] = 0; m[8] = n * s; m[9] = 0; m[10] = c * s; m[11] = 0; m[12] = x; m[13] = y; m[14] = z; m[15] = 1;
  };
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /* grips: prop name -> how it sits. j = joint it follows, mode 'yaw' keeps the prop upright with the holder, 'limb' lines the prop's Y axis up with the forearm->hand direction */
  FX.GRIP = {
    Crate_Wooden: { j: 'Spine1', mode: 'yaw', off: [0, .02, .42], s: .62 }, FarmCrate_Apple: { j: 'Spine1', mode: 'yaw', off: [0, -.12, .40], s: 1 }, FarmCrate_Carrot: { j: 'Spine1', mode: 'yaw', off: [0, -.12, .40], s: 1 }, FarmCrate_Empty: { j: 'Spine1', mode: 'yaw', off: [0, -.12, .40], s: 1 },
    Barrel: { j: 'Spine1', mode: 'yaw', off: [0, -.2, .42], s: .55 }, Bag: { j: 'R Hand', mode: 'yaw', off: [0, -.12, .02], s: 1.6 }, Pouch_Large: { j: 'R Hand', mode: 'yaw', off: [0, -.06, .03], s: 2 },
    Bucket_Wooden_1: { j: 'R Hand', mode: 'yaw', off: [0, -.26, .02], s: .85 }, Bucket_Metal: { j: 'R Hand', mode: 'yaw', off: [0, -.26, .02], s: .85 }, Carrot: { j: 'R Hand', mode: 'yaw', off: [0, -.05, .06], s: .6, pitch: 1.2 },
    Mug: { j: 'R Hand', mode: 'yaw', off: [0, .02, .06], s: 1 }, Torch_Metal: { j: 'R Hand', mode: 'yaw', off: [0, .1, .08], s: 1 }, Scroll_1: { j: 'R Hand', mode: 'yaw', off: [0, 0, .08], s: 1 }, Book_5: { j: 'L Hand', mode: 'yaw', off: [0, .02, .1], s: 1 },
    Axe_Bronze: { j: 'R Hand', mode: 'limb', off: [0, -.12, 0], s: 1 }, Pickaxe_Bronze: { j: 'R Hand', mode: 'limb', off: [0, -.12, 0], s: 1 }, Bottle_1: { j: 'R Hand', mode: 'yaw', off: [0, .03, .06], s: 1 }
  };
  /* the engine calls this for every skinned actor right after its pose is built (game.js: a.onPose), with the model-space joint matrices M.W and the model matrix mm */
  FX.onPose = function (a, M, mm) {
    if (S.steps) S.steps.sense(a, M, mm);                                  // footsteps + real head height (js/story/steps.js)
    const hs = a.held; if (!hs || !hs.length) return;
    const wp = (nm) => { const i = M.id('Bip001 ' + nm); if (i < 0) return null; const w = M.W[i]; return [mm[0] * w[12] + mm[4] * w[13] + mm[8] * w[14] + mm[12], mm[1] * w[12] + mm[5] * w[13] + mm[9] * w[14] + mm[13], mm[2] * w[12] + mm[6] * w[13] + mm[10] * w[14] + mm[14]]; };
    const sy = Math.sin(a.yaw), cy = Math.cos(a.yaw), F = [sy, 0, cy], R = [cy, 0, -sy], U = [0, 1, 0];
    for (const h of hs) {
      const g = h.grip; if (!g || !h.actor) continue; const P = wp(g.j); if (!P) continue; let X = R, Y = U, Z = F;
      if (g.mode === 'limb') { const fa = wp(g.j.replace('Hand', 'Forearm')); if (fa) { Y = norm([P[0] - fa[0], P[1] - fa[1], P[2] - fa[2]]); X = norm(cross(Y, F)); Z = cross(X, Y); } }
      const pt = h.pitch !== undefined ? h.pitch : (g.pitch || 0), cp = Math.cos(pt), sp = Math.sin(pt);      // tip the prop forward
      const Y2 = [Y[0] * cp + Z[0] * sp, Y[1] * cp + Z[1] * sp, Y[2] * cp + Z[2] * sp], Z2 = [Z[0] * cp - Y[0] * sp, Z[1] * cp - Y[1] * sp, Z[2] * cp - Y[2] * sp];
      const kw = (a.cr && a.cr.h ? a.cr.h / 1.7 : 1) * (FX.WS || 1), o = g.off, s = (g.s || 1) * (h.scale || 1) * kw, p = h.actor, m = p.mat || (p.mat = new Float32Array(16)), sc = kw;   // props and grips are authored for a 1.7 m body: shrink them with the person
      const ox = o[0] * sc, oy = o[1] * sc, oz = o[2] * sc;
      m[0] = X[0] * s; m[1] = X[1] * s; m[2] = X[2] * s; m[3] = 0; m[4] = Y2[0] * s; m[5] = Y2[1] * s; m[6] = Y2[2] * s; m[7] = 0; m[8] = Z2[0] * s; m[9] = Z2[1] * s; m[10] = Z2[2] * s; m[11] = 0;
      m[12] = P[0] + X[0] * ox + Y[0] * oy + Z[0] * oz; m[13] = P[1] + X[1] * ox + Y[1] * oy + Z[1] * oz; m[14] = P[2] + X[2] * ox + Y[2] * oy + Z[2] * oz; m[15] = 1; p.x = m[12]; p.z = m[14]; p.hidden = a.hidden;
    }
  };
  FX.hold = function (a, name, extra) {                                  // a = the holder's actor
    const g = FX.GRIP[name]; if (!g || !a) return null; const p = FX.prop(name); if (!p) return null;
    const h = Object.assign({ actor: p, grip: g, name, ref: 1.0 }, extra || {}); (a.held = a.held || []).push(h); a.onPose = FX.onPose; return h;
  };
  FX.drop = function (a, h) { if (!h) return; FX.release(h.actor); h.actor = null; if (a && a.held) { const i = a.held.indexOf(h); if (i >= 0) a.held.splice(i, 1); } };
  FX.dropAll = function (a) { if (a && a.held) for (const h of a.held.slice()) FX.drop(a, h); };

  /* ---- speech bubbles ---- */
  let box = null; const live = [], spare = [];
  function ensureBox() { if (box) return; box = document.createElement('div'); box.id = 'cr-bubbles'; box.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6;overflow:hidden'; document.body.appendChild(box); }
  FX.say = function (n, text, ms) {
    ensureBox(); let b = live.find(x => x.n === n); if (!b) { const el = spare.pop() || Object.assign(document.createElement('div'), {}); el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);max-width:46vw;padding:5px 10px;border-radius:12px;background:rgba(14,12,10,.82);color:#f3e9d2;font:600 12px/1.25 Cinzel,Georgia,serif;text-align:center;border:1px solid rgba(212,178,102,.55);box-shadow:0 2px 8px rgba(0,0,0,.5);transition:opacity .25s;white-space:normal'; box.appendChild(el); b = { n, el, t: 0, ms: 0 }; live.push(b); }
    b.el.textContent = text; b.t = 0; b.ms = (ms || 3200) / 1000; b.el.style.opacity = 1; n.said = text; return b;
  };
  FX.bubbles = function (dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const b = live[i], n = b.n; b.t += dt; const a = n.actor;
      if (b.t > b.ms || !a || a.hidden) { b.el.remove(); spare.push(b.el); live.splice(i, 1); continue; }
      const E = root.__E, m = E && E.vp; if (!m) continue; const x = a.x, y = (a.gy || 0) + (n.h || 1.7) * (FX.WS || 1) * (n.state === 'sitting' || n.state === 'eating' ? .78 : 1) + .38, z = a.z;
      const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (cw < .1) { b.el.style.opacity = 0; continue; } const sx = (cx / cw * .5 + .5) * innerWidth, sy = (1 - (cy / cw * .5 + .5)) * innerHeight;
      b.el.style.left = sx.toFixed(1) + 'px'; b.el.style.top = sy.toFixed(1) + 'px'; b.el.style.opacity = b.t > b.ms - .35 ? Math.max(0, (b.ms - b.t) / .35) : 1;
    }
  };
  FX.clearBubbles = () => { for (const b of live) { b.el.remove(); spare.push(b.el); } live.length = 0; };
})(typeof window !== 'undefined' ? window : globalThis);
