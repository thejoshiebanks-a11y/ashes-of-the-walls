/* Ashes of the Walls — story UI (DOM). Screens, dialogue plate, HUD pieces. */
(function (root) {
  'use strict';
  const S = root.STORY, UI = S.ui = {};
  const doc = root.document;

  const h = (tag, props, ...kids) => {
    const e = doc.createElement(tag);
    for (const k in props || {}) {
      const v = props[k];
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) { if (typeof v === 'function') e.addEventListener(k.slice(2), v); }
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : doc.createTextNode(String(c))); }
    return e;
  };
  UI.h = h;
  const fmtTime = s => { s = Math.round(s || 0); const m = Math.floor(s / 60); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min'; };
  const fmtDate = t => { try { return new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return ''; } };

  /* ---------- settings ---------- */
  UI.settings = { textSpeed: 'normal', shake: true, camSens: 1, hud: true };
  const SPEED = { slow: 24, normal: 48, fast: 110, instant: 0 };
  try { Object.assign(UI.settings, JSON.parse(root.localStorage.getItem('ashes_settings') || '{}')); } catch (e) {}
  UI.saveSettings = () => { try { root.localStorage.setItem('ashes_settings', JSON.stringify(UI.settings)); } catch (e) {} };

  /* ---------- root + screens ---------- */
  let R, screens = {}, cur = null;
  UI.mount = function () {
    R = h('div', { id: 'sv-root' });
    doc.body.appendChild(R);
    UI.R = R;
    build(); buildScreens();
  };
  function screen(id, cls, ...kids) { const s = h('section', { class: 'sv-screen ' + (cls || ''), id: 'sv-' + id, hidden: true }, ...kids); R.appendChild(s); screens[id] = s; return s; }
  UI.show = function (id) { UI.hideAll(); const s = screens[id]; if (s) { s.hidden = false; cur = id; const f = s.querySelector('[data-focus]'); if (f) setTimeout(() => f.focus && f.focus({ preventScroll: true }), 30); } };
  UI.hideAll = function () { for (const k in screens) screens[k].hidden = true; cur = null; };
  UI.current = () => cur;
  const btn = (text, onclick, props) => h('button', Object.assign({ type: 'button', onclick }, props || {}), text);

  /* ---------- build static pieces ---------- */
  function build() {
    // HUD / overlay pieces
    UI.tap = h('div', { class: 'sv-tap', hidden: true }); R.appendChild(UI.tap);
    UI.marks = h('div', { class: 'sv-marks' }); R.appendChild(UI.marks);
    UI.track = h('div', { class: 'sv-track', hidden: true, 'aria-live': 'polite' }, h('span', { class: 'sv-track-q' }), h('span', { class: 'sv-track-o' })); R.appendChild(UI.track);
    UI.talk = h('button', { class: 'sv-talk', type: 'button', hidden: true, onclick: () => UI._talkCb && UI._talkCb() }, h('span', { class: 'sv-talk-k', 'aria-hidden': 'true' }), h('span', { class: 'sv-talk-t' })); R.appendChild(UI.talk);
    UI.btns = h('div', { class: 'sv-hudbtns', hidden: true },
      btn(h('span', { class: 'sv-ico sv-ico-pause' }), () => UI._cb('pause'), { 'aria-label': 'Menu', class: 'sv-hb sv-hb-pause' }),
      btn(h('span', { class: 'sv-ico sv-ico-book' }), () => UI._cb('journal'), { 'aria-label': 'Journal', class: 'sv-hb sv-hb-book' }),
      btn(h('span', { class: 'sv-ico sv-ico-life' }), () => UI._cb('life'), { 'aria-label': 'Life and relationships (L)', class: 'sv-hb sv-hb-life' }),
      btn(h('span', { class: 'sv-ico sv-ico-map' }), () => UI._cb('map'), { 'aria-label': 'Map', class: 'sv-hb sv-hb-map' }));
    R.appendChild(UI.btns);
    UI.toastBox = h('div', { class: 'sv-toasts', 'aria-live': 'polite' }); R.appendChild(UI.toastBox);
    UI.bars = h('div', { class: 'sv-bars' }, h('i'), h('i')); R.appendChild(UI.bars);
    UI.flashEl = h('div', { class: 'sv-flash' }); R.appendChild(UI.flashEl);
    UI.cardEl = h('div', { class: 'sv-card', hidden: true }, h('h2'), h('p')); R.appendChild(UI.cardEl);
    UI.fade = h('div', { class: 'sv-fade' }); R.appendChild(UI.fade);
    UI.emberCv = h('canvas', { class: 'sv-embers', hidden: true, 'aria-hidden': 'true' }); R.insertBefore(UI.emberCv, R.firstChild);
    UI.tickerEl = h('p', { class: 'sv-ticker', 'aria-live': 'off' }); R.appendChild(UI.tickerEl);
    UI.stampEl = h('div', { class: 'sv-stamp', hidden: true }, h('h1'), h('p')); R.appendChild(UI.stampEl);

    // dialogue plate
    UI.dlg = h('div', { class: 'sv-dlg', hidden: true, role: 'dialog', 'aria-label': 'Conversation' },
      h('div', { class: 'sv-plate' },
        h('div', { class: 'sv-who' }, h('span', { class: 'sv-seal' }), h('span', { class: 'sv-name' })),
        h('p', { class: 'sv-line', 'aria-live': 'polite' }, h('span', { class: 'sv-vis' }), h('span', { class: 'sv-hid' })),
        h('div', { class: 'sv-sayrow', hidden: true }),
        h('span', { class: 'sv-more', 'aria-hidden': 'true' })),
      h('div', { class: 'sv-choices' }));
    { const UK = S.uikit, hx = (cls, html) => { const e = h('span', { class: cls }); e.innerHTML = html || ''; return e; }; if (UK && !document.getElementById('uk-css')) { const st = document.createElement('style'); st.id = 'uk-css'; st.textContent = UK.CSS; document.head.appendChild(st); }
      UI.dlg.insertBefore(h('div', { class: 'sv-dtop' }, h('div', { class: 'sv-dl' }, hx('sv-dem', UK ? UK.emblem() : ''), h('b', { text: 'Conversation' })), h('div', { class: 'sv-dr' }, h('span', { class: 'sv-dloc' }, hx('uk-i', UK ? UK.ico.pin : ''), h('span', { class: 'sv-dlt', text: 'Shiganshina District' })), h('span', { class: 'sv-dcoin' }, hx('uk-i', UK ? UK.ico.coin : ''), h('b', { text: '0' })))), UI.dlg.firstChild);
      UI.dlg.appendChild(h('div', { class: 'sv-dfoot' }, h('span', { class: 'sv-dp' }, hx('dp', UK ? UK.dpad : ''), 'Select'), h('button', { type: 'button', class: 'sv-dp sv-dgo', onclick: () => UI.dialogue.tap() }, hx('uk-ps', UK ? UK.ps('cross') : ''), 'Continue'))); }
    R.appendChild(UI.dlg);
    UI.dlg.querySelector('.sv-plate').addEventListener('pointerdown', e => { if (e.target.closest('.sv-choices,.sv-sayrow')) return; UI.dialogue.tap(); });
    UI.tap.addEventListener('pointerdown', () => { if (!UI.dlg.hidden) UI.dialogue.tap(); });
  }
  UI._cb = n => UI.handlers && UI.handlers[n] && UI.handlers[n]();
  window.__hudAct = n => UI._cb(n);          // the game's own HUD icons (pause, journal, map) call back into the story layer

  /* ---------- dialogue plate ---------- */
  let typer = null;
  /* the four answer marks, drawn like a console's face buttons: triangle, square, circle, cross — each in its own colour */
  const PS = [['#5fbf9f', '<path d="M12 6.2 18 16.6H6z"/>'], ['#d98cb4', '<rect x="7" y="7" width="10" height="10" rx="1"/>'], ['#e2685f', '<circle cx="12" cy="12" r="5"/>'], ['#78a6e6', '<path d="M7.5 7.5l9 9M16.5 7.5l-9 9"/>']];
  const psKey = i => { const k = ['triangle', 'square', 'circle', 'cross'][i % 4], e = h('span', { class: 'sv-ck uk-ps' }); e.innerHTML = S.uikit ? S.uikit.ps(k) : ''; return e; };
  const icon = svg => { const e = h('span', { class: 'sv-ck sv-chat-ic' }); e.innerHTML = svg; return e; };
  UI.dialogue = {
    open() { UI.dlg.hidden = false; UI.tap.hidden = false; },
    close() { UI.dlg.hidden = true; UI.tap.hidden = true; if (typer) typer.finish(true); typer = null; },
    /* prep: the name tab changes and the old line / options vanish at once, so a new speaker never shows the previous speaker's words while the voice is starting */
    prep(line) {
      const plate = UI.dlg.querySelector('.sv-plate'), sp = line.speaker, narr = sp.id === 'narr';
      plate.classList.toggle('narr', narr); plate.classList.toggle('prompt', !line.text); plate.classList.remove('choosing');
      plate.style.setProperty('--who', sp.color); plate.dataset.mood = line.mood || '';
      const seal = UI.dlg.querySelector('.sv-seal'); let pic = '', ph = ''; try { const pn = S.state.player && S.state.player.name; if (!narr) { if (pn && sp.name === pn) pic = root.__hudPortrait || ''; else { pic = (S.faces && S.faces.get(sp.name)) || ((S.life && S.life.all().find(e => e.pic && (e.name === sp.name || e.first === sp.name)) || {}).pic || ''); if (!pic && S.faces) { ph = S.faces.ph(sp.name); const who = sp.name; S.faces.watch(() => S.faces.actorOf(line), [who], url => { try { if (UI.dlg.querySelector('.sv-name').textContent !== who) return; seal.style.backgroundImage = 'url("' + url + '")'; seal.textContent = ''; plate.classList.add('pic'); } catch (x) { } }); } } } } catch (x) { }
      seal.style.backgroundImage = (pic || ph) ? 'url("' + (pic || ph) + '")' : ''; seal.textContent = (pic || ph) ? '' : (sp.mono || ''); plate.classList.toggle('pic', !!(pic || ph)); UI.dlg.querySelector('.sv-name').textContent = sp.name;
      try { const I = S.items, G = S.debug && S.debug.G, me = G && G.ready() ? G.pos() : null; let pl = ''; if (me && S.data && S.data.world) { let bd = 90; for (const w of S.data.world.places || []) { const d = Math.hypot(w.x - me.x, w.z - me.z); if (d < bd) { bd = d; pl = w.name; } } } UI.dlg.querySelector('.sv-dlt').textContent = pl ? 'Shiganshina District · ' + pl : 'Shiganshina District'; if (I) UI.dlg.querySelector('.sv-dcoin b').textContent = Number(I.coins()).toLocaleString('en-US'); } catch (x) { }
      UI.dlg.querySelector('.sv-vis').textContent = ''; UI.dlg.querySelector('.sv-hid').textContent = line.text || '';
      UI.dlg.querySelector('.sv-choices').textContent = ''; const sr = UI.dlg.querySelector('.sv-sayrow'); sr.textContent = ''; sr.hidden = true;
      UI.dlg.querySelector('.sv-more').classList.remove('on'); if (typer) typer.finish(true); typer = null;
    },
    /* show(line, {dur}) — types the subtitle; with dur (seconds the voice will take) the text is paced to finish with the voice */
    show(line, info) {
      UI.dialogue.prep(line);
      const plate = UI.dlg.querySelector('.sv-plate'), vis = UI.dlg.querySelector('.sv-vis'), hid = UI.dlg.querySelector('.sv-hid'), box = UI.dlg.querySelector('.sv-choices'), more = UI.dlg.querySelector('.sv-more'), sr = UI.dlg.querySelector('.sv-sayrow');
      const full = line.text || '';
      const showEnd = () => {
        more.classList.toggle('on', !line.choices);
        if (!line.choices) return; try { if (UI.dialogue.onChoices) UI.dialogue.onChoices(); } catch (e) { } plate.classList.add('choosing');
        line.choices.forEach((c, i) => { const b = h('button', { type: 'button', class: 'sv-choice' + (i === 0 ? ' sel' : ''), onclick: () => S.dialogue.choose(i) }, psKey(i), h('span', { class: 'sv-ct', text: c.text })); const pick = () => box.querySelectorAll('.sv-choice').forEach(x => x.classList.toggle('sel', x === b)); b.addEventListener('pointerenter', pick); b.addEventListener('focus', pick); b.addEventListener('pointerdown', pick); box.appendChild(b); });
        if (line.free) {                                           // a chat icon: tap it to type anything in your own words
          const inp = h('input', { type: 'text', class: 'sv-say-in', maxlength: '120', placeholder: 'Say something…', enterkeyhint: 'send', autocomplete: 'off', autocapitalize: 'sentences' });
          const go = () => { const v = inp.value.trim(); if (v) { inp.blur(); S.dialogue.say(v); } };
          inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); go(); } }); inp.addEventListener('keyup', e => e.stopPropagation());
          sr.appendChild(inp); sr.appendChild(h('button', { type: 'button', class: 'sv-say-go', 'aria-label': 'Send', onclick: go, text: 'Send' }));
          const chat = h('button', { type: 'button', class: 'sv-choice sv-chatbtn', 'aria-label': 'Chat: say something in your own words', onclick: () => { sr.hidden = !sr.hidden; box.classList.toggle('typing', !sr.hidden); if (!sr.hidden) inp.focus(); } },
            icon('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>'), h('span', { class: 'sv-ct', text: 'Chat' }));
          box.appendChild(chat);
        }
      };
      let cps = SPEED[UI.settings.textSpeed] || 0;
      if (cps && info && info.dur > .4 && full) cps = Math.max(9, Math.min(60, full.length / (info.dur * .92)));          // the words arrive at the speed they are being spoken
      let i = 0, done = false, raf = 0; const t0 = performance.now();
      const paint = n => { vis.textContent = full.slice(0, n); hid.textContent = full.slice(n); };
      const finish = silent => { if (done) return; done = true; cancelAnimationFrame(raf); paint(full.length); if (!silent) showEnd(); };
      typer = { finish, isDone: () => done };
      if (!cps || !full) { paint(full.length); done = true; showEnd(); return; }
      paint(0);
      const tick = now => { i = Math.floor((now - t0) / 1000 * cps); if (i >= full.length) return finish(); if (i !== tick.l) { tick.l = i; paint(i); } raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    },
    tap() { if (typer && !typer.isDone()) typer.finish(); else S.dialogue.advance(); },
    choose(n) { const b = UI.dlg.querySelectorAll('.sv-choice')[n]; if (b) b.click(); }
  };

  /* ---------- small HUD pieces ---------- */
  UI.toast = function (text, ms) {
    const t = h('div', { class: 'sv-toast' }); t.appendChild(h('i', { class: 'sv-toast-ic' })); t.appendChild(h('span', { text: S.fmt(text) })); UI.toastBox.appendChild(t);
    setTimeout(() => t.classList.add('out'), ms || 2600); setTimeout(() => t.remove(), (ms || 2600) + 500);
  };
  UI.card = function (title, sub, ms) {
    return new Promise(res => {
      const c = UI.cardEl; c.querySelector('h2').textContent = S.fmt(title); c.querySelector('p').textContent = S.fmt(sub || '');
      c.hidden = false; c.classList.remove('out'); void c.offsetWidth; c.classList.add('in');
      setTimeout(() => { c.classList.add('out'); setTimeout(() => { c.hidden = true; c.classList.remove('in', 'out'); res(); }, 700); }, ms || 3200);
    });
  };
  UI.letterbox = on => UI.bars.classList.toggle('on', !!on);
  UI.flash = ms => { const f = UI.flashEl; f.style.transition = 'none'; f.style.opacity = '1'; void f.offsetWidth; f.style.transition = 'opacity ' + (ms || 900) + 'ms ease-out'; f.style.opacity = '0'; };
  UI.shake = ms => { if (!UI.settings.shake) return; const c = doc.getElementById('c'); if (!c) return; c.classList.remove('sv-shake'); void c.offsetWidth; c.classList.add('sv-shake'); setTimeout(() => c.classList.remove('sv-shake'), ms || 900); };
  UI.fadeTo = (on, ms) => new Promise(res => { UI.fade.style.transitionDuration = (ms || 600) + 'ms'; UI.fade.classList.toggle('on', !!on); setTimeout(res, (ms || 600) + 30); });
  UI.setTracker = function (qTitle, text) {
    if (!text) { UI.track.hidden = true; return; }
    UI.track.querySelector('.sv-track-q').textContent = S.fmt(qTitle); UI.track.querySelector('.sv-track-o').textContent = S.fmt(text); UI.track.hidden = false;
  };
  UI.setTalk = function (label, cb) { UI._talkCb = cb; if (!label) { UI.talk.hidden = true; return; } UI.talk.querySelector('.sv-talk-t').textContent = label; UI.talk.hidden = false; };
  UI.setHudButtons = on => { UI.btns.hidden = !on; };

  /* markers: list of {id, label, x, y, vis, edge, ang, dist, main, talk} */
  const markEls = {};
  UI.syncMarkers = function (list) {
    const seen = {};
    for (const m of list) {
      seen[m.id] = 1; let e = markEls[m.id];
      if (!e) { e = markEls[m.id] = h('div', { class: 'sv-mark' }, h('i', { class: 'sv-mk-i' }), h('span', { class: 'sv-mk-t' }), h('span', { class: 'sv-mk-d' })); UI.marks.appendChild(e); }
      e.className = 'sv-mark' + (m.main ? ' main' : '') + (m.talk ? ' talk' : '') + (m.edge ? ' edge' : '');
      e.style.transform = 'translate(' + m.x.toFixed(1) + 'px,' + m.y.toFixed(1) + 'px)';
      e.querySelector('.sv-mk-i').style.transform = m.edge ? 'rotate(' + m.ang.toFixed(2) + 'rad)' : '';
      const t = e.querySelector('.sv-mk-t'); if (t.textContent !== m.label) t.textContent = m.label;
      e.querySelector('.sv-mk-d').textContent = m.dist != null ? Math.round(m.dist) + ' m' : '';
    }
    for (const id in markEls) if (!seen[id]) { markEls[id].remove(); delete markEls[id]; }
  };

  /* ---------- splash: parchment, ash and embers; audio is unlocked by the first tap ---------- */
  UI.addScreen = screen;
  let emberRaf = 0, embers = [];
  UI.embers = function (on) {
    const c = UI.emberCv; if (!c) return; cancelAnimationFrame(emberRaf); c.hidden = !on; if (!on || !c.getContext) return;
    const g = c.getContext('2d'); let W = 0, Hh = 0;
    const fit = () => { const r = c.getBoundingClientRect ? c.getBoundingClientRect() : { width: 800, height: 400 }; W = c.width = Math.max(2, Math.round((r.width || 800) / 2)); Hh = c.height = Math.max(2, Math.round((r.height || 400) / 2)); };
    fit(); embers = Array.from({ length: 46 }, () => ({ x: Math.random() * W, y: Math.random() * Hh, v: 4 + Math.random() * 10, r: 0.6 + Math.random() * 1.8, a: Math.random() * 6.3, ash: Math.random() < 0.6 }));
    let last = performance.now();
    const tick = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; g.clearRect(0, 0, W, Hh);
      for (const e of embers) {
        e.y -= e.v * dt * (e.ash ? 0.5 : 1); e.x += Math.sin(e.a += dt * 0.8) * 6 * dt + 3 * dt; if (e.y < -4) { e.y = Hh + 4; e.x = Math.random() * W; } if (e.x > W + 4) e.x = -4;
        g.globalAlpha = e.ash ? 0.35 : 0.5 + 0.4 * Math.sin(e.a * 2); g.fillStyle = e.ash ? '#cfc8b8' : '#f0a24a'; g.beginPath(); g.arc(e.x, e.y, e.r, 0, 6.3); g.fill();
      }
      emberRaf = requestAnimationFrame(tick);
    };
    emberRaf = requestAnimationFrame(tick);
  };
  UI.splash = {
    gate(cb, legal) {                                       // "Tap to begin": the user gesture that starts audio
      const s = screens.splash, box = s.querySelector('.sv-splash-box'); UI.show('splash'); UI.embers(true); box.classList.remove('in');
      box.textContent = ''; box.append(h('h1', { text: 'Ashes of the Walls' }), h('p', { class: 'sv-splash-tap', text: 'Tap to begin' }), h('p', { class: 'sv-splash-legal', text: legal || '' })); void box.offsetWidth; box.classList.add('in');
      let done = false; const go = () => { if (done) return; done = true; s.onpointerdown = null; s.onkeydown = null; cb(); }; s.onpointerdown = go; s.tabIndex = 0; s.onkeydown = e => { if (e.code === 'Enter' || e.code === 'Space') go(); }; s.focus && s.focus();
    },
    say(text, ms, cls) {                                    // a line that fades in and out on the parchment
      return new Promise(res => { const box = screens.splash.querySelector('.sv-splash-box'); box.classList.remove('in'); box.textContent = ''; box.append(h('p', { class: 'sv-splash-line ' + (cls || ''), text })); void box.offsetWidth; box.classList.add('in'); setTimeout(() => { box.classList.remove('in'); setTimeout(res, 900); }, ms || 2600); });
    }
  };
  UI.stamp = function (text, sub) {                          // the title card slams onto a black screen
    const e = UI.stampEl; e.querySelector('h1').textContent = text; e.querySelector('p').textContent = sub || ''; e.hidden = false; e.classList.remove('slam', 'out'); void e.offsetWidth; e.classList.add('slam');
  };
  UI.unstamp = function () { const e = UI.stampEl; e.classList.add('out'); setTimeout(() => { e.hidden = true; e.classList.remove('slam', 'out'); }, 900); };
  UI.setTicker = function (lines) {
    const t = UI.tickerEl; if (!t) return; clearInterval(UI._tickIv); if (!lines || !lines.length) { t.textContent = ''; return; } let i = 0;
    const show = () => { t.classList.add('out'); setTimeout(() => { t.textContent = lines[i++ % lines.length]; t.classList.remove('out'); }, 500); }; t.textContent = lines[i++ % lines.length]; UI._tickIv = setInterval(show, 4200);
  };

  /* ---------- credits scene ---------- */
  UI.credits = function (cr, onBack) {
    const s = screens.credits, roll = s.querySelector('.sv-roll'); roll.textContent = '';
    roll.append(h('h2', { text: S.data.config.title || 'Ashes of the Walls' }));
    if (cr.director) roll.append(h('p', { class: 'sv-role' }, 'Created by ', h('b', { text: cr.director })));
    for (const sec of cr.sections || []) {
      roll.append(h('h3', { text: sec.title }));
      for (const it of sec.items) roll.append(h('p', { class: 'sv-cr-it' }, h('b', { text: it.what }), h('span', { text: [it.who, it.lic].filter(Boolean).join(', ') })));
    }
    roll.append(h('p', { class: 'sv-cr-note', text: cr.disclaimer }));
    UI.show('credits'); roll.style.animation = 'none'; void roll.offsetWidth;
    const dur = Math.max(30, roll.scrollHeight / 28); roll.style.animation = 'sv-roll ' + dur + 's linear forwards';
    s.querySelector('.sv-back').onclick = onBack;
  };

  /* ---------- title: chiselled stone menu over the dawn district ---------- */
  UI.title = function (info) {
    const s = screens.title, menu = s.querySelector('.sv-menu');
    s.querySelector('.sv-ver').textContent = 'Prototype ' + (info.version || '');
    const cont = s.querySelector('[data-act=continue]'); cont.hidden = !info.latest;
    if (info.latest) cont.querySelector('small').textContent = [info.latest.name, info.latest.quest || 'Prologue', fmtTime(info.latest.playSec)].filter(Boolean).join(', ');
    UI.show('title'); UI.embers(true);
    const first = !cont.hidden ? cont : menu.querySelector('[data-act=new]'); first.setAttribute('data-focus', ''); setTimeout(() => first.focus && first.focus({ preventScroll: true }), 60);
    s.classList.remove('rise'); void s.offsetWidth; s.classList.add('rise');
  };

  /* ---------- the registry: your file, filled in by hand ---------- */
  UI.creator = function (opts, onDone, onCancel, onChange, onRotate) {
    const s = screens.creator, body = s.querySelector('.sv-cr-body'), tabs = s.querySelector('.sv-tabs'), D = S.destiny, cfg = opts.cfg;
    const d = opts.draft; let tab = 0; const TABS = ['Identity', 'Body', 'Face', 'Clothing', 'The file'];
    const touch = () => { onChange && onChange(d); validate(); };
    const sw = (cols, key, label, sub) => h('div', { class: 'sv-chips', role: 'radiogroup', 'aria-label': label }, cols.map((c, i) => h('button', { type: 'button', role: 'radio', class: 'sv-sw', 'aria-label': label + ' ' + (i + 1), 'aria-checked': String((sub ? d.look[key] : d[key]) === i), style: { background: Array.isArray(c) ? 'rgb(' + c.map(x => Math.round(Math.min(1, x) * 255)).join(',') + ')' : c }, onclick: () => { (sub ? d.look : d)[key] = i; touch(); render(); } })));
    const chips = (list, key, sub) => h('div', { class: 'sv-chips', role: 'radiogroup' }, list.map((o, i) => { const id = o.id !== undefined ? o.id : i, label = o.name || o; const cur = sub ? d.look[key] : d[key]; return h('button', { type: 'button', role: 'radio', class: 'sv-chip', 'aria-checked': String(cur === id), onclick: () => { (sub ? d.look : d)[key] = id; touch(); render(); } }, label); }));
    const slider = (key, lo, hi) => h('input', { type: 'range', class: 'sv-range', min: 0, max: 100, step: 1, value: Math.round(d.look[key] * 100), 'aria-label': lo + ' to ' + hi, oninput: e => { d.look[key] = +e.target.value / 100; touch(); } });
    const row = (label, node, note) => h('div', { class: 'sv-row' }, h('label', { text: label }), node, note ? h('small', { class: 'sv-note', text: note }) : null);
    let nextBtn;
    const valid = () => d.name.trim().length > 0;
    function validate() { if (nextBtn) nextBtn.disabled = !valid(); }
    function render() {
      tabs.textContent = ''; TABS.forEach((t, i) => tabs.append(h('button', { type: 'button', role: 'tab', class: 'sv-tab' + (i === tab ? ' on' : ''), 'aria-selected': String(i === tab), onclick: () => { tab = i; render(); }, text: t })));
      body.textContent = '';
      if (tab === 0) body.append(h('h2', { text: 'Who are you?' }), h('p', { class: 'sv-lead', text: 'The registry clerk dips a pen. Every child in the district is written down once.' }),
        row('Name', h('input', { type: 'text', class: 'sv-input', id: 'sv-in-name', maxlength: 16, value: d.name, placeholder: 'Your name', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', oninput: e => { d.name = e.target.value; touch(); } })),
        row('Body', chips(cfg.bodies, 'body')), row('Pronouns', chips(cfg.genders, 'gender')), row('Voice', chips(cfg.voices, 'voice'), 'How you sound when you speak up.'));
      else if (tab === 1) body.append(h('h2', { text: 'Height and build' }), h('p', { class: 'sv-lead', text: 'Children grow at their own pace. Yours is recorded as it stands.' }),
        row('Height', slider('height', 'Shorter', 'Taller')), row('Build', slider('build', 'Slight', 'Sturdy')));
      else if (tab === 2) body.append(h('h2', { text: 'Face' }), h('p', { class: 'sv-lead', text: 'Natural colours only. This is a hard place and a plain face.' }),
        row('Skin', sw(D.SKIN, 'skin', 'Skin tone', true)), row('Hair', sw(D.HAIR, 'hair', 'Hair colour', true)),
        row('Head width', slider('headW', 'Narrow', 'Wide')), row('Head length', slider('headH', 'Short', 'Long')),
        row('Eyes', sw(cfg.eyes.map(e => e[0]), 'eye', 'Eye colour', true), 'Recorded in your file.'), row('Scars', chips(cfg.scars, 'scar', true), 'Recorded now. They are painted onto your face in an upcoming update.'));
      else if (tab === 3) body.append(h('h2', { text: 'Clothing' }), h('p', { class: 'sv-lead', text: 'What your family could afford, and how long you have worn it.' }),
        row('Shirt', sw(D.TOP, 'top', 'Shirt colour', true)), row('Trousers', sw(D.BOTTOM, 'bottom', 'Trouser colour', true)), row('Shoes', sw(D.SHOES, 'shoes', 'Shoe colour', true)),
        row('Wear', h('div', { class: 'sv-chips', role: 'radiogroup' }, cfg.wear.map((w, i) => h('button', { type: 'button', role: 'radio', class: 'sv-chip', 'aria-checked': String(d.wear === i), onclick: () => { d.wear = i; touch(); render(); } }, w)))));
      else {
        const dest = opts.destiny, fam = D.family(dest.family), bl = D.info(dest.bloodline === 'ackerman' ? 'common' : dest.bloodline), an = dest.anchor;
        const relTxt = { sibling: an.gender === 'f' ? 'your sister' : 'your brother', parent: an.gender === 'f' ? 'your mother' : 'your father', friend: 'your closest friend', cousin: 'your cousin' }[an.rel];
        body.append(h('h2', { text: 'The registry has decided the rest' }), h('p', { class: 'sv-lead', text: 'Some things are not chosen. They are written down for you.' }),
          h('dl', { class: 'sv-file' }, h('dt', { text: 'Family' }), h('dd', {}, h('b', { text: fam.name }), h('span', { text: fam.text })),
            h('dt', { text: 'Your Anchor' }), h('dd', {}, h('b', { text: an.name + ', ' + relTxt }), h('span', { text: 'The one person you will not want to lose. What becomes of them is up to you.' }))),
          row('How hard should the world be?', h('div', { class: 'sv-cards' }, cfg.difficulties.map(o => h('button', { type: 'button', role: 'radio', 'aria-checked': String(d.difficulty === o.id), class: 'sv-card-opt', onclick: () => { d.difficulty = o.id; render(); } }, h('b', { text: o.name }), h('span', { text: o.text }))))),
          h('p', { class: 'sv-sum' }, h('b', { text: d.name.trim() || 'You' }), ', of Shiganshina, year 845.'));
      }
      const back = s.querySelector('.sv-cr-back'); nextBtn = s.querySelector('.sv-cr-next'); back.textContent = tab === 0 ? 'Cancel' : 'Back'; nextBtn.textContent = tab === TABS.length - 1 ? 'Stamp the file' : 'Continue'; validate(); body.scrollTop = 0;
    }
    s.querySelector('.sv-cr-back').onclick = () => { if (tab === 0) onCancel(); else { tab--; render(); } };
    s.querySelector('.sv-cr-next').onclick = () => { if (!valid()) { tab = 0; render(); return; } if (tab < TABS.length - 1) { tab++; render(); return; } onDone(d); };
    s.querySelector('.sv-cr-dice').onclick = () => { const r = n => Math.floor(Math.random() * n); d.look = Object.assign(d.look, { skin: r(D.SKIN.length), hair: r(D.HAIR.length), top: r(D.TOP.length), bottom: r(D.BOTTOM.length), shoes: r(D.SHOES.length), height: Math.random(), build: Math.random(), headW: Math.random(), headH: Math.random(), eye: r(cfg.eyes.length) }); touch(); render(); };
    const stage = s.querySelector('.sv-stage'); let px = null;
    stage.onpointerdown = e => { px = e.clientX; try { stage.setPointerCapture(e.pointerId); } catch (x) {} }; stage.onpointermove = e => { if (px != null && onRotate) { onRotate((e.clientX - px) * 0.012); px = e.clientX; } }; stage.onpointerup = stage.onpointercancel = () => { px = null; };
    UI.embers(false); UI.show('creator'); render(); onChange && onChange(d);
  };

  /* ---------- pause / journal / saves ---------- */
  UI.pause = function (items) {
    const s = screens.pause, nav = s.querySelector('.sv-pnav'); nav.textContent = ''; s.querySelector('h2').textContent = 'Paused';
    items.forEach((it, i) => nav.append(h('button', { type: 'button', class: 'sv-pbtn', onclick: it.run, 'data-focus': i === 0 ? '' : null }, it.text, it.hint ? h('small', { text: it.hint }) : null)));
    UI.show('pause');
  };
  UI.settingsPanel = function (back, extra) {
    const s = screens.pause, nav = s.querySelector('.sv-pnav'); nav.textContent = ''; s.querySelector('h2').textContent = 'Settings';
    nav.append(h('div', { class: 'sv-row' }, h('label', { text: 'Text speed' }), h('div', { class: 'sv-chips' }, ['slow', 'normal', 'fast', 'instant'].map(k => h('button', { type: 'button', class: 'sv-chip', role: 'radio', 'aria-checked': String(UI.settings.textSpeed === k), onclick: () => { UI.settings.textSpeed = k; UI.saveSettings(); UI.settingsPanel(back, extra); }, text: k[0].toUpperCase() + k.slice(1) })))));
    if (S.voice && S.voice.supported()) nav.append(h('div', { class: 'sv-row' }, h('label', { text: 'Japanese voices' }), h('div', { class: 'sv-chips' }, [[true, 'On'], [false, 'Off']].map(([v, t]) => h('button', { type: 'button', class: 'sv-chip', role: 'radio', 'aria-checked': String(S.voice.settings.on === v), onclick: () => { S.voice.setOn(v); UI.settingsPanel(back, extra); }, text: t })))));
    nav.append(h('div', { class: 'sv-row' }, h('label', { text: 'Screen shake' }), h('div', { class: 'sv-chips' }, [[true, 'On'], [false, 'Off']].map(([v, t]) => h('button', { type: 'button', class: 'sv-chip', role: 'radio', 'aria-checked': String(UI.settings.shake === v), onclick: () => { UI.settings.shake = v; UI.saveSettings(); UI.settingsPanel(back, extra); }, text: t })))));
    (extra || []).forEach(it => nav.append(h('button', { type: 'button', class: 'sv-pbtn', onclick: it.run }, it.text, it.hint ? h('small', { text: it.hint }) : null)));
    nav.append(h('button', { type: 'button', class: 'sv-pbtn', onclick: back, 'data-focus': '' }, 'Back'));
    const f = nav.querySelector('[data-focus]'); if (f) f.focus({ preventScroll: true });
  };

  UI.optionsPanel = function (back) {
    const s = screens.pause, nav = s.querySelector('.sv-pnav'); nav.textContent = ''; s.querySelector('h2').textContent = 'Settings'; const Au = S.audio;
    const range = (label, key) => h('div', { class: 'sv-row' }, h('label', { text: label }), h('input', { type: 'range', class: 'sv-range', min: 0, max: 100, value: Math.round(Au.settings[key] * 100), 'aria-label': label, oninput: e => Au.setVolume(key, +e.target.value / 100) }));
    nav.append(range('Master volume', 'vol'), range('Music', 'music'), range('Sound effects', 'sfx'));
    nav.append(h('div', { class: 'sv-row' }, h('label', { text: 'Sound' }), h('div', { class: 'sv-chips' }, [[false, 'On'], [true, 'Muted']].map(([v, t]) => h('button', { type: 'button', class: 'sv-chip', role: 'radio', 'aria-checked': String(!!Au.settings.muted === v), onclick: () => { Au.setMuted(v); UI.optionsPanel(back); }, text: t })))));
    nav.append(h('div', { class: 'sv-row' }, h('label', { text: 'Text speed' }), h('div', { class: 'sv-chips' }, ['slow', 'normal', 'fast', 'instant'].map(k => h('button', { type: 'button', class: 'sv-chip', role: 'radio', 'aria-checked': String(UI.settings.textSpeed === k), onclick: () => { UI.settings.textSpeed = k; UI.saveSettings(); UI.optionsPanel(back); }, text: k[0].toUpperCase() + k.slice(1) })))));
    nav.append(h('div', { class: 'sv-row' }, h('label', { text: 'Screen shake' }), h('div', { class: 'sv-chips' }, [[true, 'On'], [false, 'Off']].map(([v, t]) => h('button', { type: 'button', class: 'sv-chip', role: 'radio', 'aria-checked': String(UI.settings.shake === v), onclick: () => { UI.settings.shake = v; UI.saveSettings(); UI.optionsPanel(back); }, text: t })))));
    if (window.GFX && GFX.E) nav.append(h('div', { class: 'sv-row' }, h('label', { text: 'Graphics' }), h('div', { class: 'sv-chips' }, ['auto', 'low', 'medium', 'high', 'ultra'].map(k => h('button', { type: 'button', class: 'sv-chip', role: 'radio', 'aria-checked': String(k === 'auto' ? GFX.auto : (!GFX.auto && GFX.tier === k)), onclick: () => { GFX.set(k); UI.optionsPanel(back); }, text: k[0].toUpperCase() + k.slice(1) })))));
    nav.append(h('button', { type: 'button', class: 'sv-pbtn', onclick: back, 'data-focus': '' }, 'Back')); UI.show('pause'); const f = nav.querySelector('[data-focus]'); if (f) f.focus({ preventScroll: true });
  };

  UI.journal = function (onBack) {
    const s = screens.journal, q = s.querySelector('.sv-j-quests'), b = s.querySelector('.sv-j-bonds'); q.textContent = ''; b.textContent = '';
    const ids = Object.keys(S.state.quests);
    const order = ids.sort((a, c) => (S.quests.def(a).kind === 'main' ? 0 : 1) - (S.quests.def(c).kind === 'main' ? 0 : 1));
    const part = (title, list) => { if (!list.length) return; q.append(h('h3', { text: title })); list.forEach(id => { const d = S.quests.def(id), st = S.state.quests[id];
      q.append(h('article', { class: 'sv-q ' + st.status }, h('h4', { text: d.title }), h('p', { class: 'sv-q-s', text: S.fmt(d.summary || '') }),
        h('ul', {}, d.objectives.map(o => h('li', { class: st.done[o.id] ? 'done' : '' }, S.fmt(o.text)))))); }); };
    part('Active', order.filter(id => S.state.quests[id].status === 'active'));
    part('Finished', order.filter(id => S.state.quests[id].status === 'done'));
    if (!ids.length) q.append(h('p', { class: 'sv-empty', text: 'Nothing in the journal yet. Talk to people and the story will start writing itself.' }));
    const bonds = Object.keys(S.state.bonds);
    b.append(h('h3', { text: 'Bonds' }));
    if (!bonds.length) b.append(h('p', { class: 'sv-empty', text: 'No bonds yet. They grow from what you say and do.' }));
    bonds.forEach(id => { const sp = S.speaker(id), v = S.state.bonds[id]; b.append(h('div', { class: 'sv-bond' }, h('span', { class: 'sv-seal', style: { '--who': sp.color }, text: sp.mono }), h('span', { class: 'sv-bond-n', text: sp.name }), h('span', { class: 'sv-pips', role: 'img', 'aria-label': 'Bond ' + v }, Array.from({ length: 6 }, (_, i) => h('i', { class: i < v ? 'on' : '' }))))); });
    const rl = S.life ? S.life.list() : [];                                  // people of the district who know you: earned over days
    if (rl.length) { b.append(h('h3', { text: 'Friends' })); rl.forEach(e => b.append(h('div', { class: 'sv-bond' }, h('span', { class: 'sv-seal', style: { '--who': '#c9a45c' }, text: (e.name || '?')[0] }), h('span', { class: 'sv-bond-n', text: e.name }),
      h('span', { class: 'sv-bond-s', text: S.life.stageLabel(e) + ' · ' + Math.round(S.life.progress(e) * 100) + '%' }), h('small', { class: 'sv-bond-h', text: S.life.nextHint(e) })))); }
    else b.append(h('p', { class: 'sv-empty', text: 'Talk to the people of the district, a little each day, and some will become friends.' }));
    s.querySelector('.sv-back').onclick = onBack; UI.show('journal');
  };
  UI.saves = function (mode, slots, onPick, onBack) {      // mode: 'save' | 'load'
    const s = screens.saves, save = mode === 'save'; s.querySelector('h2').textContent = save ? 'Save Game' : 'Load Game';
    s.querySelector('.sv-sv-coins b').textContent = (() => { try { return Number(S.items.coins()).toLocaleString('en-US'); } catch (e) { return '0'; } })();
    const hint = s.querySelector('.sv-sv-hint'); hint.textContent = save ? 'Select a slot to save your progress' : 'Select a slot to load your progress';
    const list = s.querySelector('.sv-slots'); list.textContent = '';
    const names = { auto: 'Autosave', slot1: 'Slot 1', slot2: 'Slot 2', slot3: 'Slot 3' }, emb = 'assets/ui/kit/emblem.webp';
    const card = k => {
      const info = slots[k], disabled = (save && k === 'auto') || (!save && !info), auto = k === 'auto';
      const th = info && info.thumb ? h('div', { class: 'sv-sl-th', style: 'background-image:url("' + info.thumb + '")' }) : h('div', { class: 'sv-sl-th ph' }, h('img', { src: emb, alt: '' }));
      return h('button', { type: 'button', class: 'sv-slot' + (auto ? ' auto' : '') + (info ? '' : ' empty'), disabled, onclick: () => onPick(k) },
        th, h('span', { class: 'sv-sl-tx' }, h('b', { text: names[k] }),
          info ? h('span', { class: 'sv-sl-i', text: [info.name, info.quest].filter(Boolean).join(' · ') }) : h('span', { class: 'sv-sl-i sv-empty', text: 'Empty' }),
          info ? h('small', { text: [fmtTime(info.playSec), fmtDate(info.savedAt)].filter(Boolean).join(' · ') }) : null),
        auto ? h('span', { class: 'sv-sl-tag', text: 'Auto' }) : null);
    };
    const side = h('div', { class: 'sv-sl-side' }, card('auto')), col = h('div', { class: 'sv-sl-col' }, card('slot1'), card('slot2'), card('slot3'));
    list.append(side, col);
    s.querySelector('.sv-back').onclick = onBack; UI.show('saves');
  };
  UI.endCard = function (o, buttons) {
    const s = screens.ending; s.querySelector('h2').textContent = S.fmt(o.title); const p = s.querySelector('.sv-end-lines'); p.textContent = '';
    (o.lines || []).forEach(l => p.append(h('p', { text: S.fmt(l) })));
    const bx = s.querySelector('.sv-end-btns'); bx.textContent = ''; const ic = { sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>', moon: '<svg viewBox="0 0 24 24"><path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M16.5 3.5v3M15 5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>' };
    buttons.forEach((b, i) => { const e = h('button', { type: 'button', class: 'sv-ebtn' + (b.primary ? ' primary' : ''), onclick: b.run, 'data-focus': i === 0 ? '' : null }, h('span', { class: 'ei' }), h('span', { class: 'et' }, h('b', { text: b.text }), b.sub ? h('small', { text: b.sub }) : null)); e.querySelector('.ei').innerHTML = ic[b.icon] || ''; bx.append(e); });
    s.classList.toggle('sv-ending-day', !!o.crest);
    UI.show('ending');
  };

  /* ---------- static screens ---------- */
  function buildScreens() {
    screen('splash', 'sv-splash', h('div', { class: 'sv-splash-box' }));
    screen('title', 'sv-title',
      h('div', { class: 'sv-title-block' },
        h('h1', {}, h('span', { text: 'Ashes' }), h('span', { text: 'of the Walls' })), h('p', { class: 'sv-tag', text: 'You were born behind the walls. You will die for what lies beyond them.' }),
        h('nav', { class: 'sv-menu', 'aria-label': 'Main menu' },
          h('button', { type: 'button', class: 'sv-stone', 'data-act': 'continue', hidden: true, onclick: () => UI._cb('continue'), onpointerenter: () => UI._cb('hover'), onfocus: () => UI._cb('hover') }, 'Load file', h('small')),
          h('button', { type: 'button', class: 'sv-stone primary', 'data-act': 'new', onclick: () => UI._cb('new'), onpointerenter: () => UI._cb('hoverBegin'), onfocus: () => UI._cb('hoverBegin') }, 'Begin journey'),
          h('button', { type: 'button', class: 'sv-stone locked', 'data-act': 'train', 'aria-disabled': 'true', onclick: () => UI._cb('locked') }, 'Training grounds', h('small', { text: 'Opens in Act 2' })),
          h('button', { type: 'button', class: 'sv-stone', 'data-act': 'options', onclick: () => UI._cb('options'), onpointerenter: () => UI._cb('hover'), onfocus: () => UI._cb('hover') }, 'Options'),
          h('button', { type: 'button', class: 'sv-stone', 'data-act': 'credits', onclick: () => UI._cb('credits'), onpointerenter: () => UI._cb('hover'), onfocus: () => UI._cb('hover') }, 'Credits'))),
      h('p', { class: 'sv-ver' }));
    screen('creator', 'sv-creator',
      h('div', { class: 'sv-stage', 'aria-label': 'Preview. Drag to turn your character.' }, h('div', { class: 'sv-stage-head' }, h('b', { text: 'Shiganshina District Registry' }), h('span', { text: 'Year 845. Family and civil register.' })), h('p', { class: 'sv-stage-hint', text: 'Drag to turn' })),
      h('div', { class: 'sv-cr-main' }, h('div', { class: 'sv-tabs', role: 'tablist' }), h('div', { class: 'sv-cr-body' }),
        h('div', { class: 'sv-cr-foot' }, btn('Back', null, { class: 'sv-cr-back sv-ghost' }), btn('Randomise look', null, { class: 'sv-cr-dice sv-ghost' }), btn('Continue', null, { class: 'sv-cr-next sv-primary' }))));
    screen('pause', 'sv-pause', h('div', { class: 'sv-panel' }, h('h2', { text: 'Paused' }), h('nav', { class: 'sv-pnav' })));
    screen('journal', 'sv-journal', h('div', { class: 'sv-panel wide' }, h('h2', { text: 'Journal' }), h('div', { class: 'sv-j' }, h('div', { class: 'sv-j-quests' }), h('div', { class: 'sv-j-bonds' })), btn('Back', null, { class: 'sv-back sv-ghost' })));
    screen('saves', 'sv-saves', h('div', { class: 'sv-sv' },
      h('div', { class: 'sv-sv-hd' }, h('img', { class: 'sv-sv-em', src: 'assets/ui/kit/emblem.webp', alt: '' }), h('h2'), h('div', { class: 'sv-sv-coins' }, h('i'), h('b', { text: '0' }))),
      h('div', { class: 'sv-slots' }),
      h('div', { class: 'sv-sv-ft' }, h('span', { class: 'sv-sv-hint' }), h('span', { class: 'sv-sv-k' }, h('i', { class: 'x' }), 'Select'), h('span', { class: 'sv-sv-k' }, h('i', { class: 'x tri' }), 'Confirm'), btn('Back', null, { class: 'sv-back sv-sv-back' }))));
    screen('credits', 'sv-credits', h('div', { class: 'sv-roll-wrap' }, h('div', { class: 'sv-roll' })), btn('Back', null, { class: 'sv-back sv-ghost' }));
    screen('ending', 'sv-ending', h('div', { class: 'sv-panel' }, h('div', { class: 'sv-end-crest' }), h('h2'), h('div', { class: 'sv-end-rule' }), h('div', { class: 'sv-end-lines' }), h('div', { class: 'sv-end-btns' })));
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = UI;
})(typeof window !== 'undefined' ? window : globalThis);
