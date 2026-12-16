/* Ashes of the Walls — gameplay HUD (story mode).
   Top-left: emblem, your portrait, name, level, health and stamina. Under it: the tracked quest with the distance to its place. Top-right: coins, the clock, the menu button and the district minimap.
   Bottom: the joystick and the action button (styled in css/story.css). A gold waypoint hovers over the objective in the world.
   Everything shown is real: health and gas come from the game (window.__hudData), the level from items.js, the quest from S.quests, the clock from ODM.hour, the coins from the story.
   Stamina is a real mechanic added here: running (the sprint pace) drains it, walking and standing refill it, and an empty bar holds you to a jog until it recovers.
   The old pieces of the game's HUD are hidden by CSS while the story runs; the game's own HUD is untouched outside story mode. */
(function (root) {
  'use strict';
  const S = root.STORY, HUD = S.hud = {}; const doc = root.document; if (!doc) return;
  const meAt = () => (S.house && S.house.inside && S.houseCfg) ? { x: S.houseCfg.ext.x, y: 0, z: S.houseCfg.ext.z } : S.debug.G.pos();   // in your room the tracker measures from your front door
  const h = (tag, p, ...kids) => { const e = doc.createElement(tag); if (p) for (const k in p) { if (k === 'text') e.textContent = p[k]; else if (k === 'class') e.className = p[k]; else if (k === 'html') e.innerHTML = p[k]; else if (p[k] != null) e.setAttribute(k, p[k]); } for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : doc.createTextNode(c)); return e; };
  const EMBLEM = (S.uikit && S.uikit.emblem) ? S.uikit.emblem() : '<svg viewBox="0 0 48 48"><path d="M24 3 42 9v14c0 11-7.600 18.400-18 22C13.600 41.400 6 34 6 23V9z" fill="#10161c" stroke="#c9a45c" stroke-width="2.200"/></svg>';
  const ICO = { hp: '<svg viewBox="0 0 24 24"><path d="M12 20.5C5 15.4 3 12 3 8.6 3 6 5 4 7.500 4c1.800 0 3.400 1 4.500 2.600C13.100 5 14.700 4 16.500 4 19 4 21 6 21 8.600c0 3.400-2 6.800-9 11.900z" fill="#d8584a"/></svg>', sp: '<svg viewBox="0 0 24 24"><path d="M13.500 2 5 13.500h6L10 22l9-12h-6z" fill="#e8c35a"/></svg>', coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#c9a45c" stroke="#f1dc9a" stroke-width="1.600"/><path d="M12 7v10M9.500 9.500h4a1.800 1.800 0 0 1 0 3.600h-3a1.800 1.800 0 0 0 0 3.600h4" fill="none" stroke="#4a3a14" stroke-width="1.500" stroke-linecap="round"/></svg>', pin: '<svg viewBox="0 0 24 24"><path d="M12 21s6.500-6 6.500-11.500a6.500 6.500 0 0 0-13 0C5.500 15 12 21 12 21z" fill="#c9a45c"/><circle cx="12" cy="9.500" r="2.300" fill="#1a130c"/></svg>', gas: '<svg viewBox="0 0 24 24"><path d="M9 3h6v3l1.500 2v12.500h-9V8L9 6z" fill="#9fb4c4"/></svg>', sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.200" fill="#f0c860"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100" stroke="#f0c860" stroke-width="1.800" stroke-linecap="round"/></svg>', moon: '<svg viewBox="0 0 24 24"><path d="M19 14.500A8 8 0 0 1 9.500 5 8 8 0 1 0 19 14.500z" fill="#cfd8e8"/></svg>' };
  let el = null, refs = {}, sp = 100, spMax = 100, exhausted = false, lastSpd = 0, lastCall = 0, wrapped = null, lastQ = '', css = false;

  HUD.sp = () => sp;
  HUD.drain = (dt, running, idle) => {                       // exported so the rule can be tested without a browser
    const V = typeof S !== 'undefined' ? S.vit : null, SM = typeof spMax === 'number' ? spMax : 100, ef = V ? V.effort(V.attr('end')) : 1, rc = V ? V.recover(V.attr('end')) : 1, k = SM / 100;
    if (running && !exhausted) sp = Math.max(0, sp - 16 * ef * dt); else if (idle) sp = Math.min(SM, sp + 24 * rc * k * dt); else sp = Math.min(SM, sp + 11 * rc * k * dt);
    if (sp <= 0) exhausted = true; if (exhausted && sp >= 25) exhausted = false; return exhausted;
  };
  HUD.restore = (a) => { sp = Math.min(spMax, sp + (a || 0)); if (sp >= 25) exhausted = false; };
  HUD.spend = (a) => { sp = Math.max(0, sp - (a || 0)); if (sp <= 0) exhausted = true; };   // swimming, the gear, a blade swing, a horse at the gallop
  HUD.exh = () => exhausted;
  HUD.max = () => spMax;
  HUD.setMax = m => { m = Math.max(50, m | 0); if (m === spMax) return; sp = Math.min(m, sp * m / spMax); spMax = m; };
  HUD.setSp = v => { sp = Math.max(0, Math.min(spMax, v)); exhausted = sp < 25 && sp <= 0; if (sp >= 25) exhausted = false; };
  /* wrap the game's speed mapping: the request is the stick's / keys' asked speed (2.5 = jog, above = running). Only in the story. */
  function wrapSpeed() {
    if (root.__spdMap === wrapped && wrapped) return; const orig = root.__spdMap; if (!orig) return;
    wrapped = root.__spdMap = v => {
      if (!doc.body.classList.contains('sv-story')) return orig(v);
      const now = (root.performance || Date).now(), dt = Math.min(.1, Math.max(0, (now - lastCall) / 1000));
      if (now - lastCall > 4) { HUD.drain(dt, v > 2.6, v < .05); lastCall = now; lastSpd = v; }
      return orig((exhausted ? Math.min(v, 2.5) : v) * (v > .5 ? (root.__vitSpd || 1) : 1));
    };
  }
  const fmtTime = hr => { hr = ((hr % 24) + 24) % 24; const hh = Math.floor(hr), mm = Math.floor((hr - hh) * 60); return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
  const pointById = id => (S.world && S.world.points().find(p => p.id === id)) || null;

  function build() {
    if (el) return;
    if (!css) { const st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st); css = true; }
    const bar = (cls, ico) => h('div', { class: 'hd-row ' + cls }, h('span', { class: 'hd-ic', html: ico }), h('div', { class: 'hd-bar' }, h('b'), h('span', { class: 'hd-n' })));
    refs.name = h('div', { class: 'hd-name' }); refs.lv = h('div', { class: 'hd-lv' }); refs.pf = h('div', { class: 'hd-pf' });
    refs.hp = bar('hp', ICO.hp); refs.sp = bar('sp', ICO.sp); refs.gas = bar('gas', ICO.gas); refs.gas.hidden = true; refs.blade = h('div', { class: 'hd-blades', hidden: '' });
    refs.qk = h('div', { class: 'hd-qk' }); refs.qt = h('div', { class: 'hd-qt' }); refs.qo = h('div', { class: 'hd-qo' }); refs.qd = h('div', { class: 'hd-qd' });
    refs.coins = h('span', { class: 'hd-pill hd-coins' }, h('i', { html: ICO.coin }), h('b', { text: '0' }));
    refs.date = h('em', { class: 'hd-date', text: '' }); refs.clock = h('span', { class: 'hd-pill hd-clock' }, h('i', { html: ICO.sun }), refs.date, h('b', { text: '07:00' }));
    refs.loc = h('span', { class: 'hd-pill hd-loc' }, h('i', { html: ICO.pin }), h('span', { class: 'hd-l1' }, h('b', { text: 'Shiganshina District' }), h('em', { text: '' })));
    refs.way = h('div', { class: 'hd-way', hidden: '' }, h('i'), h('span'));
    refs.menu = h('button', { type: 'button', class: 'hd-menu', 'aria-label': 'Open the menu', html: EMBLEM });
    let lastOpen = 0; const openIt = ev => { if (ev) { ev.preventDefault(); ev.stopPropagation(); } const now = Date.now(); if (now - lastOpen < 450) return; lastOpen = now; if (root.__hudAct) root.__hudAct('pause'); };   // pointer, touch and click all lead here; one opening per tap
    ['pointerdown', 'touchstart', 'click'].forEach(t => refs.menu.addEventListener(t, openIt, { passive: false }));
    refs.n = h('span', { class: 'hd-n-badge', text: 'N' });
    el = h('div', { id: 'sv-hud', 'aria-hidden': 'false' },
      h('div', { class: 'hd-col' }, h('div', { class: 'hd-status' }, refs.pf, h('div', { class: 'hd-info' }, h('div', { class: 'hd-line' }, refs.name, refs.lv), refs.hp, refs.sp, refs.gas, refs.blade)),
      h('div', { class: 'hd-quest', hidden: '' }, refs.qk, refs.qt, refs.qo, refs.qd)),
      h('div', { class: 'hd-top' }, refs.loc, refs.clock, refs.coins), refs.menu, refs.n, refs.way);
    doc.body.appendChild(el);
  }
  function setBar(r, v, max, txt) { const b = r.querySelector('b'); b.style.width = Math.max(0, Math.min(100, v / max * 100)).toFixed(1) + '%'; r.querySelector('.hd-n').textContent = txt; r.classList.toggle('lo', v / max < .3); }
  function questInfo() {
    const t = S.quests && S.state ? S.quests.tracked() : null; if (!t) return null; const def = S.quests.def(t.quest);
    let dist = null, pos = null; const pt = t.marker && pointById(t.marker);
    if (pt) { pos = S.world.pos(pt); const me = root.__E && root.__st && S.debug && S.debug.G && S.debug.G.ready() ? meAt() : null; if (me) dist = Math.hypot(pos.x - me.x, pos.z - me.z); }
    return { kind: def.kind === 'main' ? 'MAIN QUEST' : 'SIDE QUEST', title: def.title.replace(/^Day \d+:\s*/, ''), text: S.fmt(t.text), dist, pos, marker: t.marker };
  }
  function waypoint(info) {
    const w = refs.way; if (!info || !info.pos || !root.__E || !root.__E.vp || !S.debug || !S.debug.G || !S.debug.G.ready()) { w.hidden = true; return; }
    const gy = S.debug.G.gh(info.pos.x, info.pos.z); const p = S.debug.G.project(info.pos.x, (isFinite(gy) ? gy : 0) + 3.4, info.pos.z); if (!p || !(p.cw > .1)) { w.hidden = true; return; }
    let nx = p.cx / p.cw, ny = p.cy / p.cw; if (Math.abs(nx) > 1.05 || Math.abs(ny) > 1.05) { w.hidden = true; return; }       // only shown while the place is in view
    w.hidden = false; w.style.left = ((nx * .5 + .5) * 100).toFixed(2) + '%'; w.style.top = ((1 - (ny * .5 + .5)) * 100).toFixed(2) + '%'; w.lastChild.textContent = info.dist != null ? Math.round(info.dist) + ' m' : '';
  }
  /* environment polish, modest: in the story the air is a touch clearer so the district's depth and the Wall read further (the game's own default is restored outside the story) */
  let fog0 = null;
  const air = on => { const E = root.__E; if (!E || typeof E.fogK !== 'number') return; if (fog0 == null) fog0 = E.fogK; const w = on ? fog0 * .82 : fog0; if (E.fogK !== w) E.fogK = w; };
  HUD.update = () => {
    air(doc.body.classList.contains('sv-story'));
    if (!el || !S.state || !doc.body.classList.contains('sv-story')) return;
    wrapSpeed();
    const pl = S.state.player || {}, D = root.__hudData ? root.__hudData() : { hp: 100, hpMax: 100 }, I = S.items;
    refs.name.textContent = (pl.name || 'You').toUpperCase(); refs.lv.textContent = 'Lv ' + (I ? I.level() : 1);
    const pp = root.__hudPortrait || ''; if (refs.pfCur !== pp) { refs.pfCur = pp; refs.pf.style.backgroundImage = pp ? 'url("' + pp + '")' : ''; refs.pf.textContent = pp ? '' : (pl.name || '?')[0]; }
    setBar(refs.hp, D.hp, D.hpMax, Math.ceil(D.hp) + ' / ' + D.hpMax); setBar(refs.sp, sp, spMax, Math.ceil(sp) + ' / ' + spMax); refs.sp.classList.toggle('ex', exhausted);
    if (I) refs.coins.lastChild.textContent = Number(I.coins()).toLocaleString('en-US');
    const showGas = D.gas != null && (D.gas < 99 || (D.dur != null && D.dur < 99)); refs.gas.hidden = !showGas; if (showGas) setBar(refs.gas, D.gas, 100, Math.ceil(D.gas) + ' / 100');
    refs.blade.hidden = !(showGas && D.blades != null); if (!refs.blade.hidden) { const k = D.blades + '|' + Math.round(D.dur || 0); if (refs.bk !== k) { refs.bk = k; refs.blade.textContent = ''; refs.blade.append(h('span', { text: 'Blades' })); for (let i = 0; i < Math.max(D.blades, 0); i++) refs.blade.append(h('i')); refs.blade.append(h('em', { text: Math.round(D.dur || 0) + '%' })); } }
    { const me = root.__E && S.debug && S.debug.G && S.debug.G.ready() ? meAt() : null; let pl = ''; if (me && S.data && S.data.world) { let bd = 90; for (const w of S.data.world.places || []) { const d = Math.hypot(w.x - me.x, w.z - me.z); if (d < bd) { bd = d; pl = w.name; } } } if (refs.plc !== pl) { refs.plc = pl; refs.loc.querySelector('em').textContent = pl; } }
    const O = root.ODM, hr = O && typeof O.hour === 'number' ? O.hour : 12; refs.clock.lastChild.textContent = fmtTime(hr); const day = hr >= 6 && hr < 18;
    { const C = S.cal, Wx = S.weather; if (C && Wx && S.state) { const k = (!day && Wx.now.kind === 'clear') ? 'night' : Wx.now.kind, key = k + '|' + C.n(); if (refs.dk !== key) { refs.dk = key; refs.clock.firstChild.innerHTML = Wx.icon(k) || (day ? ICO.sun : ICO.moon); refs.clock.firstChild.style.color = '#e8c35a'; refs.date.textContent = C.label(C.today()).replace(/ \d{3}$/, ''); } } else if (refs.day !== day) { refs.day = day; refs.clock.firstChild.innerHTML = day ? ICO.sun : ICO.moon; } }
    const q = doc.body.classList.contains('sv-s-play') ? questInfo() : null, box = el.querySelector('.hd-quest');
    if (!q) { box.hidden = true; refs.way.hidden = true; return; }
    const key = q.kind + q.title + q.text; if (key !== lastQ) { lastQ = key; refs.qk.textContent = q.kind; refs.qk.className = 'hd-qk ' + (q.kind[0] === 'M' ? 'main' : 'side'); refs.qt.textContent = q.title; refs.qo.textContent = q.text; }
    refs.qd.textContent = q.dist != null ? Math.round(q.dist) + ' m' : ''; box.hidden = false; waypoint(q);
  };
  /* what you receive is announced once, with the real item */
  if (S.on) S.on('item:got', d => { try { const I = S.items, names = Object.keys(d.items || {}).map(id => (d.items[id] > 1 ? d.items[id] + ' × ' : '') + I.CAT[id].name); if (names.length && S.ui && S.ui.toast) S.ui.toast('Received: ' + names.join(', ') + (d.from ? ' — from ' + d.from : '')); } catch (e) { } });
  if (S.on) S.on('level', l => { try { S.ui && S.ui.toast && S.ui.toast('Level ' + l); } catch (e) { } });
  if (S.on) S.on('coins', () => { });
  HUD.init = () => { build(); if (root.setInterval) setInterval(() => { try { HUD.update(); } catch (e) { if (!HUD._err) { HUD._err = 1; console.warn('[hud]', e); } } }, 100); };
  const CSS = `
body.sv-story{--u:clamp(3.4px,1.3vh,8px)}
#sv-hud{position:fixed;inset:0;z-index:30;pointer-events:none;font-family:'Spectral',Georgia,serif;color:#f3ead2;text-shadow:0 1px 3px #000c;-webkit-user-select:none;user-select:none}
body.sv-hud-off #sv-hud,body.sv-hud-off.sv-story #odm .mm,body:not(.sv-story) #sv-hud,body.sv-hidehud #sv-hud,body:not(.sv-s-play) #sv-hud{display:none!important}
#sv-hud [hidden]{display:none!important}
#sv-hud .hd-col{position:absolute;left:calc(env(safe-area-inset-left,0px) + calc(1.6*var(--u)));top:calc(env(safe-area-inset-top,0px) + calc(1.4*var(--u)));display:flex;flex-direction:column;align-items:flex-start;gap:calc(1*var(--u))}#sv-hud .hd-status{position:relative;display:flex;align-items:center;gap:calc(1*var(--u));padding:calc(.8*var(--u)) calc(1.8*var(--u)) calc(.8*var(--u)) calc(1*var(--u));border-radius:calc(5*var(--u)) calc(1.6*var(--u)) calc(1.6*var(--u)) calc(5*var(--u));background:linear-gradient(90deg,rgba(30,21,13,.9),rgba(20,14,9,.72));border:calc(.2*var(--u)) solid #c9a45c99;box-shadow:0 calc(.5*var(--u)) calc(1.6*var(--u)) #000a;min-width:calc(34*var(--u))}
#sv-hud .hd-emb{position:absolute;left:-calc(.6*var(--u));top:-calc(1*var(--u));width:calc(4*var(--u));height:calc(4*var(--u));filter:drop-shadow(0 calc(.3*var(--u)) calc(.5*var(--u)) #000)}#sv-hud .hd-emb svg,#sv-hud .hd-menu svg{width:100%;height:100%;display:block}
#sv-hud .hd-pf{flex:0 0 calc(9*var(--u));height:calc(9*var(--u));border-radius:50%;border:calc(.35*var(--u)) solid #c9a45c;background:#141a20 center/cover no-repeat;display:grid;place-items:center;font:700 calc(4*var(--u)) 'Cinzel',serif;box-shadow:0 calc(.4*var(--u)) calc(1.2*var(--u)) #000b}
#sv-hud .hd-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:calc(.5*var(--u))}
#sv-hud .hd-line{display:flex;align-items:baseline;justify-content:space-between;gap:calc(1*var(--u))}
#sv-hud .hd-name{font:700 calc(2.1*var(--u)) 'Cinzel',Georgia,serif;letter-spacing:.1em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sv-hud .hd-lv{font:600 calc(1.8*var(--u)) 'Cinzel',serif;color:#e8c35a;white-space:nowrap}
#sv-hud .hd-row{display:flex;align-items:center;gap:calc(.8*var(--u))}#sv-hud .hd-ic{flex:0 0 calc(2.4*var(--u));height:calc(2.4*var(--u))}#sv-hud .hd-ic svg{width:100%;height:100%;display:block}
#sv-hud .hd-bar{position:relative;flex:1 1 auto;height:calc(2.1*var(--u));border-radius:calc(1.1*var(--u));background:#000a;border:calc(.15*var(--u)) solid #ffffff44;overflow:hidden}
#sv-hud .hd-bar b{position:absolute;left:0;top:0;bottom:0;border-radius:calc(1.1*var(--u));transition:width .18s linear}
#sv-hud .hd-row.hp b{background:linear-gradient(#ee7a64,#b02c22)}#sv-hud .hd-row.hp.lo b{background:linear-gradient(#ff5448,#8c1410);animation:hdp .9s ease-in-out infinite}
#sv-hud .hd-row.sp b{background:linear-gradient(#f2d36e,#c28f1c)}#sv-hud .hd-row.sp.ex b{background:linear-gradient(#a99a6a,#6b5e3c)}
#sv-hud .hd-n{position:absolute;inset:0;display:grid;place-items:center;font:700 calc(1.45*var(--u)) system-ui,sans-serif;letter-spacing:.04em;text-shadow:0 1px 2px #000}
@keyframes hdp{50%{opacity:.55}}
#sv-hud .hd-quest{position:relative;width:calc(34*var(--u));padding:calc(1*var(--u)) calc(1.6*var(--u)) calc(1.1*var(--u));border-radius:calc(1.4*var(--u));background:linear-gradient(90deg,rgba(30,21,13,.88),rgba(20,14,9,.6));border:calc(.2*var(--u)) solid #c9a45c77;box-shadow:0 calc(.5*var(--u)) calc(1.4*var(--u)) #0009;border-left:calc(.5*var(--u)) solid #c9a45c}
#sv-hud .hd-qk{font:700 calc(1.45*var(--u)) 'Cinzel',serif;letter-spacing:.2em;color:#e8c35a}#sv-hud .hd-qk.side{color:#8ec97a}
#sv-hud .hd-qt{font:700 calc(2*var(--u)) 'Cinzel',serif;letter-spacing:.04em;margin-top:calc(.3*var(--u))}#sv-hud .hd-qo{font:italic 500 calc(1.85*var(--u))/1.25 'Spectral',serif;color:#e7ddc4;margin-top:calc(.5*var(--u))}
#sv-hud .hd-qd{font:700 calc(1.7*var(--u)) system-ui,sans-serif;color:#e8c35a;margin-top:calc(.4*var(--u));text-align:right}
#sv-hud .hd-top{position:absolute;right:calc(env(safe-area-inset-right,0px) + calc(10.2*var(--u)));top:calc(env(safe-area-inset-top,0px) + calc(1.8*var(--u)));display:flex;gap:calc(1*var(--u))}
#sv-hud .hd-pill{display:flex;align-items:center;gap:calc(.8*var(--u));padding:calc(.6*var(--u)) calc(1.6*var(--u)) calc(.6*var(--u)) calc(1*var(--u));border-radius:calc(3*var(--u));background:rgba(24,17,10,.85);border:calc(.2*var(--u)) solid #c9a45c88;box-shadow:0 calc(.4*var(--u)) calc(1.2*var(--u)) #0009}
#sv-hud .hd-pill i{width:calc(2.6*var(--u));height:calc(2.6*var(--u));display:block}#sv-hud .hd-pill i svg{width:100%;height:100%;display:block}#sv-hud .hd-pill b{font:700 calc(2*var(--u)) 'Cinzel',serif;letter-spacing:.06em;min-width:calc(4.4*var(--u))}
#sv-hud .hd-menu{position:absolute;pointer-events:auto;right:calc(env(safe-area-inset-right,0px) + calc(1.6*var(--u)));top:calc(env(safe-area-inset-top,0px) + calc(1*var(--u)));width:calc(7.6*var(--u));height:calc(7.6*var(--u));min-width:40px;min-height:40px;border-radius:50%;border:calc(.3*var(--u)) solid #c9a45c;background:radial-gradient(circle at 50% 35%,#3a2c1c,#120c07);padding:calc(.7*var(--u));z-index:5;box-shadow:0 calc(.5*var(--u)) calc(1.4*var(--u)) #000b;touch-action:manipulation;-webkit-tap-highlight-color:transparent;cursor:pointer}
#sv-hud .hd-n-badge{position:absolute;right:calc(env(safe-area-inset-right,0px) + calc(1.6*var(--u)) + calc(29*var(--u)));top:calc(env(safe-area-inset-top,0px) + calc(11.2*var(--u)));width:calc(3.2*var(--u));height:calc(3.2*var(--u));border-radius:50%;background:#0b1016;border:calc(.2*var(--u)) solid #c9a45c;display:grid;place-items:center;font:700 calc(1.8*var(--u)) 'Cinzel',serif;color:#e8c35a;z-index:2}
#sv-hud .hd-way{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:calc(.2*var(--u));filter:drop-shadow(0 calc(.3*var(--u)) calc(.6*var(--u)) #000)}
#sv-hud .hd-way i{width:calc(3.4*var(--u));height:calc(3.4*var(--u));background:linear-gradient(135deg,#f6dc8c,#c9a45c);border:calc(.25*var(--u)) solid #fff3c8;transform:rotate(45deg);border-radius:calc(.5*var(--u));animation:hdw 1.6s ease-in-out infinite}
#sv-hud .hd-way span{font:700 calc(1.7*var(--u)) system-ui,sans-serif;color:#fff0c0}@keyframes hdw{50%{transform:rotate(45deg) scale(1.14)}}
/* the game's own HUD pieces are replaced while the story runs; the minimap and the action buttons stay and are restyled */
body.sv-story #odm .pf,body.sv-story #odm .lv,body.sv-story #odm .bars,body.sv-story #odm .bl,body.sv-story #odm .sq,body.sv-story #odm .ms,body.sv-story #odm .ck,body.sv-story #odm .cp,body.sv-story #odm .sd,body.sv-story #odm .bg{display:none!important}
#sv-hud .hd-loc{max-width:calc(34*var(--u))}#sv-hud .hd-date{font:600 calc(1.45*var(--u)) 'Cinzel',serif;font-style:normal;letter-spacing:.04em;color:#d9cdb0;white-space:nowrap}#sv-hud .hd-l1{display:flex;flex-direction:column;line-height:1.05;min-width:0}#sv-hud .hd-l1 b{font:600 calc(1.9*var(--u)) 'Cinzel',serif;letter-spacing:.04em;min-width:0;white-space:nowrap}#sv-hud .hd-l1 em{font:italic 500 calc(1.6*var(--u)) 'Spectral',serif;color:#d9cdb0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#sv-hud .hd-l1 em:empty{display:none}
#sv-hud .hd-row.gas b{background:linear-gradient(#cfe0ee,#7f9bb0)}#sv-hud .hd-blades{display:flex;align-items:center;gap:calc(.6*var(--u));font:600 calc(1.6*var(--u)) 'Cinzel',serif;color:#d9cdb0;margin-left:calc(3.2*var(--u))}#sv-hud .hd-blades i{width:calc(.7*var(--u));height:calc(2*var(--u));background:linear-gradient(#f0f4f8,#8a96a2);transform:skewX(-14deg);border-radius:calc(.2*var(--u))}#sv-hud .hd-blades em{font-style:normal;margin-left:auto;color:#e8c46a}
body.sv-story #odm .mm{right:calc(env(safe-area-inset-right,0px) + calc(1.6*var(--u)))!important;top:calc(env(safe-area-inset-top,0px) + calc(9.6*var(--u)))!important;width:calc(30*var(--u))!important;height:calc(22*var(--u))!important;border:calc(.3*var(--u)) solid #c9a45c!important;border-radius:calc(1.6*var(--u))!important;box-shadow:0 calc(.5*var(--u)) calc(1.6*var(--u)) #000b!important}
body.sv-story.odm #stick{opacity:.92!important;border:calc(.3*var(--u)) solid #f3ead2cc!important;box-shadow:0 0 0 calc(.3*var(--u)) #c9a45c66,0 calc(.6*var(--u)) calc(1.8*var(--u)) #0009,inset 0 0 calc(2.4*var(--u)) #0009!important;background:radial-gradient(circle,#ffffff10 0,#0b101699 100%),
 url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><g fill='none' stroke='%23f3ead2' stroke-width='3.500' stroke-linecap='round' stroke-linejoin='round' opacity='.85'><path d='M43 14l7-7 7 7M43 86l7 7 7-7M14 43l-7 7 7 7M86 43l7 7-7 7'/></g></svg>") center/100% 100% no-repeat!important}
body.sv-story.odm #stick i{background:radial-gradient(circle at 35% 30%,#fff,#bfc4c8 60%,#8a9096)!important;border:calc(.3*var(--u)) solid #c9a45c!important}
body.sv-story #odm .bt button[data-j]{border:calc(.45*var(--u)) solid #c9a45c!important;background:radial-gradient(circle at 50% 35%,#2a3440,#0b1016)!important;color:#f3ead2!important;box-shadow:0 calc(.6*var(--u)) calc(1.8*var(--u)) #000b,inset 0 0 calc(1.6*var(--u)) #c9a45c33!important}
body.sv-story #odm .bt button[data-j] span{font:700 calc(2.1*var(--u)) 'Cinzel',serif!important;letter-spacing:.14em!important;color:#f3ead2}body.sv-story #odm .bt button[data-j] svg{display:block}
`;
  if (typeof module !== 'undefined' && module.exports) module.exports = HUD;
})(typeof window !== 'undefined' ? window : globalThis);
