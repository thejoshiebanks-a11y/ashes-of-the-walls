/* Ashes of the Walls — calendar and weather (v0.9.67).
   The calendar counts real days of play: every midnight of the game clock (ODM.hour wrapping, or a sleep carrying you past it) moves the date on by one.
   Day 1 of the story is the 28th of November, year 845; the date, weekday, month and season all follow from it, and the story days (1-3) are the first three of them.
   Weather is a pure function of (day, six-hour block): the same day always has the same sky, so the forecast in the menu is true, nothing needs saving, and it continues after the three days.
   Kinds: clear, cloudy, rain, storm, fog, snow. They are weighted by season (summer warm with storms, autumn damp and foggy, winter snow, spring showers), the temperature follows the month and the hour,
   and rain turns to snow when it is cold. Blending between kinds is slow (about half a minute) so the sky never pops.
   What the weather does: clouds in the sky shader, grey / darker light, fog in the engine, rain / snow streaks on a canvas over the world (parallaxed with the camera), lightning + thunder, a rain bed that is muffled indoors and under water. */
(function (root) {
  'use strict';
  const S = root.STORY, W = S.weather = {}, C = S.cal = {}; const doc = root.document;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ================= calendar (pure) ================= */
  C.START = { y: 845, m: 10, d: 28 };                                       // m is 0-based: November
  C.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  C.DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  C.START_WD = 2;                                                            // 28 Nov 845 is a Wednesday in the calendar of the Walls
  const ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  C.mlen = (y, m) => ML[m] + (m === 1 && ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 1 : 0);
  C.date = n => {                                                            // n = days since Day 1 (0-based); negative allowed
    let y = C.START.y, m = C.START.m, d = C.START.d + n;
    while (d > C.mlen(y, m)) { d -= C.mlen(y, m); m++; if (m > 11) { m = 0; y++; } }
    while (d < 1) { m--; if (m < 0) { m = 11; y--; } d += C.mlen(y, m); }
    return { y, m, d, wd: (((C.START_WD + n) % 7) + 7) % 7, season: C.season(m), n };
  };
  C.season = m => (m === 11 || m <= 1) ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn';
  C.label = dt => C.DAYS[dt.wd].slice(0, 3) + ' ' + dt.d + ' ' + C.MONTHS[dt.m].slice(0, 3) + ' ' + dt.y;
  C.long = dt => C.DAYS[dt.wd] + ', ' + dt.d + ' ' + C.MONTHS[dt.m] + ' ' + dt.y;
  C.n = () => { const s = S.state; if (!s) return 0; if (!s.cal) s.cal = { n: Math.max(0, (s.day || 1) - 1), last: null }; return s.cal.n; };
  C.today = () => C.date(C.n());
  C.grid = (y, m) => {                                                       // the month as weeks (Monday first); cells are {d, n} or null
    const first = C.START; const base = C.nOf(y, m, 1); const wd0 = C.date(base).wd, len = C.mlen(y, m), cells = [];
    for (let i = 0; i < wd0; i++) cells.push(null); for (let d = 1; d <= len; d++) cells.push({ d, n: base + d - 1 }); while (cells.length % 7) cells.push(null);
    const rows = []; for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7)); return rows;
  };
  C.nOf = (y, m, d) => {                                                     // days from Day 1 to a date
    let n = 0, yy = C.START.y, mm = C.START.m, dd = C.START.d;
    if (y > yy || (y === yy && (m > mm || (m === mm && d >= dd)))) { while (yy !== y || mm !== m) { n += C.mlen(yy, mm) - dd + 1; dd = 1; mm++; if (mm > 11) { mm = 0; yy++; } } return n + d - dd; }
    while (yy !== y || mm !== m) { mm--; if (mm < 0) { mm = 11; yy--; } n -= C.mlen(yy, mm); } return n + d - dd;
  };

  /* ================= weather (pure) ================= */
  W.KINDS = ['clear', 'cloudy', 'rain', 'storm', 'fog', 'snow'];
  const WEIGHTS = {
    spring: { clear: .34, cloudy: .30, rain: .24, storm: .04, fog: .08, snow: 0 },
    summer: { clear: .52, cloudy: .20, rain: .10, storm: .12, fog: .06, snow: 0 },
    autumn: { clear: .24, cloudy: .30, rain: .20, storm: .04, fog: .22, snow: 0 },
    winter: { clear: .22, cloudy: .30, rain: .06, storm: 0, fog: .12, snow: .30 }
  };
  const STORY_SKY = [['clear', 'clear', 'clear', 'cloudy'], ['fog', 'cloudy', 'cloudy', 'rain'], ['cloudy', 'clear', 'clear', 'clear']];   // the three days of the story: a gentle first, a wet second, a bright last
  const rnd = (a, b) => { let h = (a * 374761393 + b * 668265263 + 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = h ^ (h >>> 16); return ((h >>> 0) % 100000) / 100000; };
  const MT = [-1, 1, 5, 10, 15, 19, 22, 21, 17, 11, 5, 1];                   // mean °C by month
  W.baseTemp = (dt, hour) => {                                                // before weather: season + time of day
    const nx = C.date(dt.n + 1), f = (dt.d - 1) / C.mlen(dt.y, dt.m), m0 = MT[dt.m], m1 = MT[nx.m], mean = m0 + (m1 - m0) * f;
    return mean + 4.5 * Math.cos((hour - 15) / 24 * Math.PI * 2);
  };
  W.kindAt = (n, b, depth) => {
    depth = depth == null ? 3 : depth; const dt = C.date(n);
    if (n >= 0 && n < 3 && STORY_SKY[n]) return STORY_SKY[n][b];
    if (depth > 0 && rnd(n, b + 91) < .45) { const pb = b === 0 ? [n - 1, 3] : [n, b - 1]; return W.kindAt(pb[0], pb[1], depth - 1); }
    const w = WEIGHTS[dt.season]; let u = rnd(n, b * 7 + 3), acc = 0, pick = 'clear'; for (const k of W.KINDS) { acc += w[k]; if (u < acc) { pick = k; break; } } return pick;
  };
  W.at = (n, hour) => {                                                       // the weather at a moment: {kind, power 0..1, temp}
    const b = Math.floor(((hour % 24) + 24) % 24 / 6), dt = C.date(n); let kind = W.kindAt(n, b), pw = [.45, .8, 1][Math.floor(rnd(n, b + 17) * 3)];
    let t = W.baseTemp(dt, hour);
    t += { clear: 1.5 * Math.max(0, Math.cos((hour - 14) / 24 * Math.PI * 2)) - 1.5 * Math.max(0, -Math.cos((hour - 14) / 24 * Math.PI * 2)), cloudy: -.5, rain: -1.5, storm: -2, fog: -1, snow: -2.5 }[kind];
    if ((kind === 'rain' || kind === 'storm') && t < .4) kind = 'snow'; else if (kind === 'snow' && t > 3.5) kind = 'rain';
    if (kind === 'clear' || kind === 'cloudy' || kind === 'fog') pw = kind === 'fog' ? .5 + pw * .5 : kind === 'cloudy' ? .5 + pw * .5 : 1;
    return { kind, power: pw, temp: Math.round(t * 10) / 10 };
  };
  const TGT = { clear: { cloud: .12, rain: 0, snow: 0, fog: 0, storm: 0 }, cloudy: { cloud: .62, rain: 0, snow: 0, fog: 0, storm: 0 }, rain: { cloud: .8, rain: 1, snow: 0, fog: .12, storm: 0 }, storm: { cloud: 1, rain: 1, snow: 0, fog: .1, storm: 1 }, fog: { cloud: .5, rain: 0, snow: 0, fog: 1, storm: 0 }, snow: { cloud: .78, rain: 0, snow: 1, fog: .3, storm: 0 } };
  W.target = wx => { const t = TGT[wx.kind], p = wx.power, o = {}; for (const k in t) o[k] = (k === 'cloud' || k === 'fog') ? t[k] : t[k] * (wx.kind === 'storm' ? Math.max(.8, p) : p); if (wx.kind === 'clear') o.cloud = .1 + .15 * rnd(1, 2); return o; };
  W.label = k => ({ clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', storm: 'Thunderstorm', fog: 'Fog', snow: 'Snow' })[k] || k;
  W.phase = hour => hour < 5 || hour >= 20.5 ? 'Night' : hour < 7.5 ? 'Sunrise' : hour < 11.5 ? 'Morning' : hour < 15.5 ? 'Midday' : hour < 17.5 ? 'Afternoon' : hour < 20.5 ? 'Sunset' : 'Night';
  W.fmtHour = hr => { hr = ((hr % 24) + 24) % 24; const hh = Math.floor(hr), mm = Math.floor((hr - hh) * 60); return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };

  /* ================= runtime ================= */
  const cur = { cloud: .1, rain: 0, snow: 0, fog: 0, storm: 0 }; W.cur = cur; W.now = { kind: 'clear', power: 1, temp: 8 }; let forced = null, lastHour = null, lightT = 8, flashV = 0, thunderQ = [], lastYaw = null;
  W.force = (kind, power) => { forced = kind ? { kind, power: power == null ? 1 : power, temp: W.now.temp } : null; };
  W.snap = () => { const t = W.target(W.now); for (const k in cur) cur[k] = t[k]; };   // jump straight to the current weather (loading a game)
  const hourNow = () => (root.ODM && typeof root.ODM.hour === 'number') ? root.ODM.hour : 8;
  /* the three story days are driven by the story (a finished day moves the calendar on, see main.js 'day:change'); the clock passing midnight must not skip one */
  const storyLock = () => { const s = S.state; return !!(s && (s.day || 1) <= 3 && !(s.quests && s.quests.d3_last && s.quests.d3_last.status === 'done') && S.mode !== 'free'); };
  S.on('day:change', v => { const s = S.state; C.n(); s.cal.n = Math.max(0, (v | 0) - 1); s.cal.skip = true; });
  S.on('quest:complete', e => { if (e && e.id === 'd3_last') { const s = S.state; C.n(); if (s.cal.n < 3) { s.cal.n = 3; s.day = Math.max(s.day || 1, 4); S.emit('day:new', { n: 3, date: C.today() }) } } });
  C.advance = () => { const s = S.state; C.n(); s.cal.n++; s.day = Math.max(s.day || 1, s.cal.n + 1); S.emit('day:new', { n: s.cal.n, date: C.today() }); };
  W.update = dt => {
    const hr = hourNow();
    if (lastHour != null && hr < lastHour - 6) { const s_ = S.state; if (s_.cal && s_.cal.skip) s_.cal.skip = false; else if (!storyLock()) C.advance() }                  // the clock went past midnight (running time or a sleep)
    lastHour = hr; const n = C.n(); S.state.cal.last = hr;
    const wx = forced || W.at(n, hr); W.now = wx; const tg = W.target(wx), k = Math.min(1, dt / 30);
    for (const key in cur) cur[key] += (tg[key] - cur[key]) * k;
    /* lightning in a storm: a flash of the sky, thunder a moment later (nearer = sooner and louder) */
    if (cur.storm > .5) { lightT -= dt; if (lightT <= 0) { lightT = 5 + Math.random() * 11; flashV = 1; const dist = Math.random(); thunderQ.push({ t: .3 + dist * 2.2, d: dist }); } } else lightT = Math.max(lightT, 4);
    flashV = Math.max(0, flashV - dt * 3.2); for (let i = thunderQ.length - 1; i >= 0; i--) { thunderQ[i].t -= dt; if (thunderQ[i].t <= 0) { try { S.audio.thunder(thunderQ[i].d); } catch (e) { } thunderQ.splice(i, 1); } }
    ambience(dt);
  };
  const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11, mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  /* called by tod() in game.js with the light about to be used: grey, dim and thicken it for the weather */
  W.light = (L, hour) => {
    const E = root.__E; const oc = clamp(cur.cloud * .5 + cur.rain * .55 + cur.snow * .45 + cur.storm * .5 + cur.fog * .35, 0, 1), dark = clamp(cur.storm * .45 + cur.rain * .2 + cur.cloud * .1, 0, .6);
    if (oc > .005) {
      for (const k of ['skyH', 'skyZ', 'cl0', 'cl1', 'fogC', 'halo']) { const g = lum(L[k]); let tgt = [g * .96, g * .985, g * 1.04]; if (cur.snow > .05) tgt = mix(tgt, [g * 1.06, g * 1.08, g * 1.14], cur.snow * .5); L[k] = mix(L[k], tgt, Math.min(.88, oc * .9)).map(x => x * (1 - dark)); }
      L.sunC = L.sunC.map(x => x * (1 - oc * .72 - cur.storm * .18)); const am = 1 + oc * .12; L.ambS = L.ambS.map(x => x * am * (1 - dark * .5)); L.ambG = L.ambG.map(x => x * (1 - dark * .35));
    }
    if (cur.fog > .02) { const fc = mix(L.fogC, [lum(L.fogC) * .98, lum(L.fogC) * 1.0, lum(L.fogC) * 1.03], .6); L.fogC = mix(L.fogC, fc, cur.fog); L.skyH = mix(L.skyH, L.fogC, cur.fog * .8); L.skyZ = mix(L.skyZ, L.fogC, cur.fog * .55); }
    if (flashV > .01) { const f = flashV * flashV; L.sunC = L.sunC.map((x, j) => x + f * [2.2, 2.2, 2.6][j]); L.ambS = L.ambS.map((x, j) => x + f * [.55, .55, .65][j]); for (const k of ['skyH', 'skyZ', 'cl0', 'cl1']) L[k] = mix(L[k], [.95, .95, 1], f * .7); }
    if (E) { E.cov = clamp(cur.cloud * .55 + cur.rain * .45 + cur.snow * .4 + cur.storm * .4 + cur.fog * .3, 0, 1); E.wxFog = (cur.fog * .0062 + cur.rain * .0009 + cur.snow * .0018 + cur.storm * .0010); }
  };
  root.__wxLight = (L, hour) => { try { W.light(L, hour); } catch (e) { if (!W._e) { W._e = 1; console.warn('[weather]', e); } } };

  /* ---- sound ---- */
  let rainLv = -1, rainMu = -1, gustT = 6;
  function ambience(dt) {
    const A = S.audio; if (!A || !A.rain) return; const I = clamp(root.__interior || 0, 0, 1), E = root.__E, uw = E && E.uwFog > .0005 ? 1 : 0, mu = Math.max(I * .9, uw);
    const lv = Math.round(clamp(cur.rain * (cur.storm > .5 ? 1 : .75), 0, 1) * 20) / 20, m = Math.round(mu * 10) / 10;
    if (lv !== rainLv || m !== rainMu) { rainLv = lv; rainMu = m; try { A.rain(lv, m); } catch (e) { } }
    if (cur.snow > .4 || cur.storm > .3) { gustT -= dt; if (gustT <= 0) { gustT = 9 + Math.random() * 14; try { A.gust(2.5); } catch (e) { } } }
  }

  /* ---- precipitation canvas ---- */
  let cv = null, cx = null, drops = [], flakes = [], cw = 0, ch = 0, lastT = 0, raf = 0;
  function ensure() {
    if (cv || !doc) return; cv = doc.createElement('canvas'); cv.id = 'wx-fx'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;opacity:1'; doc.body.appendChild(cv); cx = cv.getContext('2d');
  }
  function size() { const w = Math.max(2, Math.round(root.innerWidth * .75)), h = Math.max(2, Math.round(root.innerHeight * .75)); if (w !== cw || h !== ch) { cw = cv.width = w; ch = cv.height = h; } }
  function frame(t) {
    raf = root.requestAnimationFrame(frame); if (!cv) return; const dt = Math.min(.05, (t - lastT) / 1000 || .016); lastT = t;
    const story = doc.body.classList.contains('sv-story'), I = clamp(root.__interior || 0, 0, 1), E = root.__E, uw = E && E.uwFog > .0005;
    const r = cur.rain, s = cur.snow; if (!story || (r < .02 && s < .02) || I > .7 || uw || root.__freeze === 'x') { if (cx && cv._on) { cx.clearRect(0, 0, cw, ch); cv._on = false; } return; }
    size(); cv._on = true; cx.clearRect(0, 0, cw, ch); cv.style.opacity = String(1 - I * 1.2);
    let dyaw = 0; const yaw = root.__st ? root.__st.wyaw : 0; if (lastYaw != null) { dyaw = yaw - lastYaw; if (dyaw > 3.14) dyaw -= 6.283; if (dyaw < -3.14) dyaw += 6.283; } lastYaw = yaw; const px = -dyaw * ch * 1.1;
    const q = root.GFX && root.GFX.tier === 'low' ? .55 : 1, wind = (cur.storm * 70 + 18 + (s > .1 ? 10 : 0));
    const wantR = Math.round(320 * r * q), wantS = Math.round(200 * s * q);
    while (drops.length < wantR) drops.push({ x: Math.random() * cw, y: Math.random() * ch, z: .3 + Math.random() * .7 }); if (drops.length > wantR) drops.length = wantR;
    while (flakes.length < wantS) flakes.push({ x: Math.random() * cw, y: Math.random() * ch, z: .3 + Math.random() * .7, p: Math.random() * 6.28 }); if (flakes.length > wantS) flakes.length = wantS;
    cx.lineCap = 'round';
    for (const d of drops) {
      const sp = (620 + d.z * 700) * (1 + cur.storm * .25), len = 8 + d.z * 26; d.y += sp * dt; d.x += (wind * d.z) * dt + px * d.z; if (d.y > ch + 20) { d.y = -20 - Math.random() * 40; d.x = Math.random() * cw; } if (d.x < -40) d.x += cw + 80; else if (d.x > cw + 40) d.x -= cw + 80;
      cx.strokeStyle = 'rgba(205,220,238,' + (.12 + d.z * .3) + ')'; cx.lineWidth = .6 + d.z * 1.3; cx.beginPath(); cx.moveTo(d.x, d.y); cx.lineTo(d.x - wind * d.z * len / sp, d.y - len); cx.stroke();
    }
    for (const f of flakes) {
      f.p += dt * (1 + f.z); f.y += (38 + f.z * 70) * dt; f.x += (Math.sin(f.p) * 24 + wind * .35) * dt * f.z + px * f.z; if (f.y > ch + 6) { f.y = -6; f.x = Math.random() * cw; } if (f.x < -10) f.x += cw + 20; else if (f.x > cw + 10) f.x -= cw + 20;
      cx.fillStyle = 'rgba(246,249,255,' + (.35 + f.z * .55) + ')'; cx.beginPath(); cx.arc(f.x, f.y, .8 + f.z * 2.1, 0, 6.283); cx.fill();
    }
  }

  /* ---- driver ---- */
  let iv = 0;
  W.start = () => { if (iv || !root.setInterval) return; ensure(); let last = performance.now(); W.snap0 = true; iv = setInterval(() => { const n = performance.now(), dt = Math.min(.5, (n - last) / 1000); last = n; try { if (S.state && !(root.__freeze)) { if (W.snap0 && S.state) { W.now = W.at(C.n(), hourNow()); W.snap(); W.snap0 = false; } W.update(dt); } } catch (e) { if (!W._e2) { W._e2 = 1; console.warn('[weather]', e); } } }, 100); if (!raf && root.requestAnimationFrame) raf = root.requestAnimationFrame(frame); };
  if (S.on) { S.on('state:loaded', () => { lastHour = null; W.snap0 = true; }); S.on('state:reset', () => { lastHour = null; W.snap0 = true; }); }
  if (doc) { if (doc.readyState !== 'loading') setTimeout(W.start, 0); else doc.addEventListener('DOMContentLoaded', () => W.start()); }

  /* ---- icons for the menu / HUD ---- */
  const SV = (b) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + b + '</svg>';
  const CLOUD = '<path d="M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 9.5 4.3 4.3 0 0 0 7 18z"/>';
  W.icon = k => ({
    clear: SV('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>'),
    cloudy: SV(CLOUD), rain: SV('<path d="M7 14h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 5.5 4.3 4.3 0 0 0 7 14z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>'),
    storm: SV('<path d="M7 13h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 4.5 4.3 4.3 0 0 0 7 13z"/><path d="M12.5 13l-2.5 4h3l-2 4"/>'),
    fog: SV('<path d="M4 9h16M3 13h18M6 17h12"/>'), snow: SV('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M9.5 4.7L12 6.5l2.5-1.8M9.5 19.3L12 17.5l2.5 1.8"/>'),
    night: SV('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>')
  })[k] || '';
  if (typeof module !== 'undefined' && module.exports) module.exports = { C, W };
})(typeof window !== 'undefined' ? window : globalThis);
