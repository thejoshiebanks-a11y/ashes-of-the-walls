/* Ashes of the Walls — the arrival (v0.9.67c).
   The cinematic that plays right after character creation: black, the sky over Wall Maria at first light, "YEAR 845" struck onto the screen,
   then five connected shots across the waking district (the Wall, the keep, the canal quay, the market roofs, the street home) under the
   title score, ending on a push-in to your own front door and a cut to black — the room opens right after (main.js enterStory).
   Everything on screen is the real world: its sky and clouds, its civilians (the crowd manager runs while we film), its light as the hour climbs.
   Pure part (unit tested): SHOTS, AR.pose, AR.homeShot. Anything that fails falls back to the old straight-to-the-room flow. Tap to skip. */
(function (root) {
  'use strict';
  const S = root.STORY, AR = S.arrival = {};
  const doc = root.document, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, sleep = ms => new Promise(r => setTimeout(r, ms));

  const SHOTS = AR.SHOTS = [
    { id: 'wall', hour: 5.3, dur: 9.5, anchor: [0, -60], a: { p: [0, 2, -68], t: [0, 12, 0], f: 1.02 }, b: { p: [0, 21, -46], t: [0, 38, 0], f: .84 }, sway: .06, title: true,
      cap: ['壁に守られた街。', 'A town held in the shadow of the Wall.'] },
    { id: 'keep', hour: 5.8, dur: 6.6, anchor: [-33, -369], a: { p: [-33, 14, -372], t: [-33, 22, -250], f: .92 }, b: { p: [-33, 19, -350], t: [-33, 25, -250], f: .8 }, sway: .05,
      cap: ['百年の平和。', 'A hundred years of peace.'] },
    { id: 'canal', hour: 6.2, dur: 6.4, anchor: [150, -56], a: { p: [135, 9, -95], t: [150, 1, -56], f: .9 }, b: { p: [165, 11, -101], t: [150, 4, -58], f: .78 }, sway: .08,
      cap: ['誰もが、明日も同じ朝が来ると信じていた。', 'And everyone believed tomorrow would dawn the same.'] },
    { id: 'market', hour: 6.6, dur: 6.0, anchor: [132, -262], a: { p: [118, 17, -306], t: [132, 4, -262], f: .95 }, b: { p: [96, 12, -292], t: [132, 5, -262], f: .8 }, sway: .06 }
  ];
  AR.pose = function (sh, k, t) {                                   // k 0..1 along the shot; t seconds for the hand-held breath. Pure.
    const e = ease(clamp(k, 0, 1)), q = (a, b) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)], w = sh.sway || .05, tt = t || 0;
    const p = q(sh.a.p, sh.b.p), tg = q(sh.a.t, sh.b.t);
    p[0] += Math.sin(tt * .9) * w + Math.sin(tt * 2.3) * w * .3; p[1] += Math.sin(tt * .7 + 1) * w * .7; tg[1] += Math.sin(tt * .8 + 2) * w * .6;
    return { pos: p, target: tg, fov: lerp(sh.a.f, sh.b.f, e) };
  };
  AR.homeShot = function (sx, sz, hx, hz, gy) {                      // the last shot: from the street, a slow push toward your own door. Pure.
    const dx = hx - sx, dz = hz - sz, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, g = gy || 0, px = -uz, pz = ux;
    return { id: 'home', hour: 7.0, dur: 9, anchor: [sx, sz], sway: .04, last: true,
      a: { p: [sx - ux * 12 + px * 3.5, g + 2.1, sz - uz * 12 + pz * 3.5], t: [hx, g + 2.4, hz], f: .95 },
      b: { p: [sx + ux * (L - 6.5) + px * .3, g + 1.65, sz + uz * (L - 6.5) + pz * .3], t: [hx, g + 1.7, hz], f: .72 },
      cap: ['そして、今日が始まる。', 'And so, the day begins.'] };
  };

  let styled = false;
  function css() {
    if (styled || !doc) return; styled = true; const st = doc.createElement('style'); st.textContent =
      'body.ar-on #odm,body.ar-on #stick,body.ar-on #tr,body.ar-on #stats,body.ar-on #cross,body.ar-on #bot,body.ar-on #ctl,body.ar-on #sv-root>*:not(.ar):not(.sv-fade){visibility:hidden!important}' +
      '.ar{position:absolute;inset:0;z-index:5;pointer-events:auto;overflow:hidden;background:transparent;touch-action:manipulation}' +
      '.ar-dip{position:absolute;inset:0;background:#000;opacity:1;transition:opacity .8s ease}.ar-dip.off{opacity:0}.ar-dip.fast{transition-duration:.4s}' +
      '.ar-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(0,0,0,.55) 100%)}' +
      '.ar-bar{position:absolute;left:0;right:0;height:12%;background:#000;transition:transform 1.4s cubic-bezier(.2,.7,.2,1)}.ar-bt{top:0;transform:translateY(-100%)}.ar-bb{bottom:0;transform:translateY(100%)}.ar.lb .ar-bt,.ar.lb .ar-bb{transform:none}' +
      '.ar canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
      '.ar-ttl{position:absolute;left:0;right:0;top:50%;transform:translateY(-52%);text-align:center;pointer-events:none;opacity:0;color:#f3ead2}.ar-ttl.on{opacity:1}' +
      '.ar-y{display:block;font:600 calc(2.2*var(--u,8px)) "Cinzel","Noto Serif JP",serif;letter-spacing:1.1em;margin-right:-1.1em;opacity:0;text-shadow:0 2px 12px #000}' +
      '.ar-n{display:block;font:700 calc(17*var(--u,8px)) "Cinzel","Noto Serif JP",serif;line-height:1.02;letter-spacing:.1em;margin-right:-.1em;color:#d9b866;opacity:0;filter:blur(18px);transform:scale(1.35);' +
        'background:linear-gradient(100deg,#9c7a3a 0%,#e8cf8a 38%,#fff6d8 50%,#e8cf8a 62%,#9c7a3a 100%);background-size:300% 100%;background-position:100% 0;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 4px 18px #000)}' +
      '.ar-ttl.on .ar-n{animation:arStamp .9s cubic-bezier(.12,.9,.2,1) forwards,arShine 2.6s .9s ease-in-out forwards}.ar-ttl.on .ar-y{animation:arFade 1.6s .5s ease forwards}' +
      '.ar-r{display:block;height:1px;width:0;margin:calc(1.2*var(--u,8px)) auto calc(1.4*var(--u,8px));background:linear-gradient(90deg,transparent,#d9b866,transparent)}.ar-ttl.on .ar-r{animation:arRule 1.6s .7s ease forwards}' +
      '.ar-p{display:block;font:600 calc(1.7*var(--u,8px)) "Cinzel","Noto Serif JP",serif;letter-spacing:.5em;margin-right:-.5em;opacity:0;text-shadow:0 2px 10px #000}.ar-ttl.on .ar-p{animation:arFade 1.6s 1.3s ease forwards}' +
      '.ar-j{display:block;font:500 calc(1.6*var(--u,8px)) "Noto Serif JP",serif;letter-spacing:.7em;margin-right:-.7em;margin-top:calc(.6*var(--u,8px));opacity:0;text-shadow:0 2px 10px #000}.ar-ttl.on .ar-j{animation:arFade 1.6s 1.6s ease forwards}' +
      '.ar-cap{position:absolute;left:0;right:0;bottom:calc(5.4*var(--u,8px));text-align:center;pointer-events:none;color:#f3ead2;opacity:0;transition:opacity 1.1s ease;text-shadow:0 2px 10px #000}.ar-cap.on{opacity:1}' +
      '.ar-cap b{display:block;font:500 calc(2.4*var(--u,8px)) "Noto Serif JP",serif;letter-spacing:.22em}.ar-cap i{display:block;font:italic 500 calc(1.8*var(--u,8px)) "Cinzel",serif;letter-spacing:.08em;margin-top:calc(.5*var(--u,8px));opacity:.85}' +
      '@keyframes arStamp{0%{opacity:0;filter:blur(18px) drop-shadow(0 4px 18px #000);transform:scale(1.35)}60%{opacity:1;filter:blur(0) drop-shadow(0 4px 18px #000)}100%{opacity:1;filter:blur(0) drop-shadow(0 4px 18px #000);transform:scale(1)}}' +
      '@keyframes arShine{from{background-position:100% 0}to{background-position:0% 0}}@keyframes arFade{to{opacity:.92}}@keyframes arRule{to{width:calc(36*var(--u,8px))}}';
    doc.head.appendChild(st);
  }

  AR.state = { on: false };
  AR.play = async function (H, o) {
    o = o || {}; const AU = S.audio, UI = S.ui;
    if (!doc || !H || !H.has3D || !UI || !UI.R || AR.state.on) return false;
    css(); AR.state.on = true; const host = doc.createElement('div'); host.className = 'ar';
    host.innerHTML = '<div class="ar-dip"></div><canvas></canvas><div class="ar-vig"></div><div class="ar-bar ar-bt"></div><div class="ar-bar ar-bb"></div>' +
      '<div class="ar-ttl"><span class="ar-y">YEAR</span><span class="ar-n">845</span><span class="ar-r"></span><span class="ar-p">WALL MARIA · SHIGANSHINA DISTRICT</span><span class="ar-j" lang="ja">シガンシナ区</span></div><div class="ar-cap"></div>';
    UI.R.appendChild(host); doc.body.classList.add('ar-on');
    const dip = host.querySelector('.ar-dip'), ttl = host.querySelector('.ar-ttl'), cap = host.querySelector('.ar-cap'), cv = host.querySelector('canvas');
    const run = { dead: false, t0: performance.now() }, safe = f => { try { return f(); } catch (e) { } };
    const black = async (on, ms, fast) => { dip.classList.toggle('fast', !!fast); dip.classList.toggle('off', !on); await sleep(ms == null ? 800 : ms); };
    const say = c => { if (!c) { cap.classList.remove('on'); return; } cap.innerHTML = '<b lang="ja">' + c[0] + '</b><i>' + c[1] + '</i>'; cap.classList.add('on'); try { if (S.voice) { S.voice.speak('narr', c[0], { g: 'm', age: 'adult' }); setTimeout(() => { if (!S.voice._real && !run.dead && cap.classList.contains('on') && cap.querySelector('b') && cap.querySelector('b').textContent === c[0]) S.voice.speak('narr', c[0], { g: 'm', age: 'adult' }); }, 2600); } } catch (e) { } };            // the narrator speaks the Japanese caption
    host.addEventListener('pointerdown', () => { if (performance.now() - run.t0 > 1500) run.dead = true; try { S.voice && S.voice.stop(); } catch (e) { } });
    // drifting ash and dust (the world's own motes), with a little parallax so the air has depth
    const ctx = cv.getContext && cv.getContext('2d'), parts = []; for (let i = 0; i < 70; i++) parts.push({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .9, s: Math.random() * 6 });
    const dust = (dt, t) => { if (!ctx) return; const w = cv.width = cv.clientWidth || 640, h = cv.height = cv.clientHeight || 360; ctx.clearRect(0, 0, w, h);
      for (const p of parts) { p.x += (.018 + .012 * Math.sin(t * .4 + p.s)) * p.z * dt; p.y += (-.006 + .01 * Math.sin(t * .6 + p.s * 2)) * p.z * dt; if (p.x > 1.05) p.x = -.05; if (p.y < -.05) p.y = 1.05; if (p.y > 1.05) p.y = -.05;
        const r = (.7 + p.z * 1.6) * (h / 360); ctx.globalAlpha = .18 + .3 * p.z; ctx.fillStyle = p.s > 3 ? '#ffd9a0' : '#e8e2d2'; ctx.beginPath(); ctx.arc(p.x * w, p.y * h, r, 0, 6.3); ctx.fill(); } };
    let cam = null, last = performance.now();
    const loop = now => {                                              // the camera and the town carry on every frame while we film
      if (run.dead && !run.done) { /* the director notices on its next wait */ }
      const dt = Math.min(.1, (now - last) / 1000); last = now; const t = (now - run.t0) / 1000;
      if (cam) { const P = AR.pose(cam.sh, clamp((now - cam.t0) / 1000 / cam.sh.dur, 0, 1), t); safe(() => { const g = H.gh(P.pos[0], P.pos[2]) || 0; if (P.pos[1] < g + 1.65) P.pos[1] = g + 1.65; }); H.cineOn(P.pos, P.target, P.fov); }
      safe(() => { if (S.crowd && S.crowd.on) S.crowd.update(dt); }); dust(dt, t);
      if (!run.done) run.raf = requestAnimationFrame(loop);
    };
    run.raf = requestAnimationFrame(loop);
    const wait = async ms => { const e = performance.now() + ms; while (!run.dead && performance.now() < e) await sleep(60); };
    const hz = h => { H.setHour(h); };
    let ok = true;
    try {
      safe(() => AU.stopMusic && AU.stopMusic()); safe(() => AU.wind(.1)); await UI.fadeTo(false, 120);           // the story fade is lifted; our own black holds the screen
      // 0. black: wind rising, a far bell, then the Wall emerges
      const sh0 = SHOTS[0]; H.teleport(sh0.anchor[0], sh0.anchor[1]); hz(sh0.hour); cam = { sh: sh0, t0: performance.now() + 99999 }; const P0 = AR.pose(sh0, 0, 0); H.cineOn(P0.pos, P0.target, P0.fov);
      await wait(900); safe(() => AU.bell(98)); safe(() => AU.riser(3.2)); await wait(1200);
      host.classList.add('lb'); cam.t0 = performance.now(); await black(false, 1500); safe(() => AU.music('title'));
      const list = SHOTS.concat([AR.homeShot.apply(null, o.home || [-179.5, -185, -176, -186, 0])]);
      for (let i = 0; i < list.length && !run.dead; i++) {
        const sh = list[i];
        if (i > 0) {
          say(null); await black(true, 700, true); if (run.dead) break; safe(() => AU.whoosh(.9));
          H.teleport(sh.anchor[0], sh.anchor[1]); if (sh.last) { const g = H.gh(sh.anchor[0], sh.anchor[1]) || 0; sh.a.p[1] = Math.max(sh.a.p[1], g + 2.1); }
          cam = { sh, t0: performance.now() + 99999 }; const P = AR.pose(sh, 0, 0); H.cineOn(P.pos, P.target, P.fov); hz(sh.hour); await wait(1100);
          if (run.dead) break; cam.t0 = performance.now(); await black(false, 500, true);
        }
        const T0 = performance.now(), hr0 = sh.hour, hr1 = (list[i + 1] || sh).hour;
        if (sh.title) { setTimeout(() => { if (run.dead) return; safe(() => AU.stampHit()); ttl.classList.add('on'); setTimeout(() => { try { !run.dead && S.voice && S.voice.speak('narr', '八百四十五年。シガンシナ区。', { g: 'm', age: 'adult' }); } catch (e) { } }, 900); }, 2600); setTimeout(() => ttl.classList.remove('on'), 8200); }
        if (sh.cap) setTimeout(() => !run.dead && say(sh.cap), sh.title ? 8600 : 900); if (sh.cap) setTimeout(() => say(null), (sh.dur - .7) * 1000);
        if (i % 2 === 0) safe(() => AU.gust(3)); if (i === 1) safe(() => AU.bell(147)); if (i === 3) safe(() => AU.crow && AU.crow());
        while (!run.dead && performance.now() - T0 < sh.dur * 1000) { hz(lerp(hr0, hr1, clamp((performance.now() - T0) / (sh.dur * 1000), 0, 1))); await sleep(120); }
        if (sh.last && !run.dead) { safe(() => AU.door ? AU.door() : AU.step && AU.step()); }
      }
    } catch (e) { ok = false; console.error('[arrival]', e); }
    // the cut: to black, the title card down, and hand over to the room
    ttl.classList.remove('on'); say(null); run.done = true; cancelAnimationFrame(run.raf);
    await black(true, run.dead ? 350 : 900, true);
    try { await UI.fadeTo(true, 60); } catch (e) { }                // hand the black back to the story fade, then drop ours: no flash between
    safe(() => { root.__cine.on = false; }); safe(() => host.remove()); doc.body.classList.remove('ar-on'); AR.state.on = false; safe(() => { root.ODM.hour = S.state.clock.hour; });
    return ok;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AR;
})(typeof window !== 'undefined' ? window : globalThis);
