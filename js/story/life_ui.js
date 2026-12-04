/* Ashes of the Walls — the Life & Relationships menu (EIRS interface).
   Left: the people who know you, sorted by closeness. Right: the selected person's profile — mood, personality, what you have learned they like, the five dimensions of your bond,
   your shared memories and the events of your life so far. Opens from the pause menu, the HUD heart button, or the L key. One self-contained overlay, built only when opened. */
(function (root) {
  'use strict';
  const S = root.STORY, LU = S.lifeUI = {}; const doc = root.document; if (!doc) return;
  let el = null, sel = null, back = null, css = false;
  const h = (tag, p, ...kids) => { const e = doc.createElement(tag); if (p) for (const k in p) { if (k === 'text') e.textContent = p[k]; else if (k === 'class') e.className = p[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), p[k]); else if (p[k] != null) e.setAttribute(k, p[k]); } for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : doc.createTextNode(c)); return e; };
  const CSS = `
#sv-life{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:radial-gradient(120% 90% at 50% 0,#1b2430 0,#0c1118 70%);color:#eadfc8;font-family:'Spectral',Georgia,serif;padding:max(env(safe-area-inset-top),1.4vh) max(env(safe-area-inset-right),2.4vh) max(env(safe-area-inset-bottom),1.4vh) max(env(safe-area-inset-left),2.4vh)}
#sv-life[hidden]{display:none}
#sv-life .lf-top{display:flex;align-items:center;gap:2vh;flex:0 0 auto;padding-bottom:1vh;border-bottom:1px solid #c9a45c55}
#sv-life h2{font:600 3.4vh/1 'Cinzel',Georgia,serif;letter-spacing:.1em;margin:0;color:#f0e6d0;flex:1 1 auto}
#sv-life .lf-day{font:500 2vh 'Cinzel',serif;color:#c9a45c;letter-spacing:.14em}
#sv-life .lf-back{font:600 2.2vh 'Cinzel',serif;color:#f0e6d0;background:#ffffff14;border:1px solid #c9a45c88;border-radius:1vh;padding:1vh 2.4vh;cursor:pointer}
#sv-life .lf-pack{display:flex;gap:1vh;flex-wrap:wrap;padding:.9vh 0;font-size:1.8vh;color:#cdbf9f}
#sv-life .lf-pack b{background:#ffffff10;border:1px solid #c9a45c44;border-radius:2vh;padding:.3vh 1.4vh;font-weight:500}
#sv-life .lf-main{display:flex;gap:2vh;flex:1 1 auto;min-height:0}
#sv-life .lf-list{flex:0 0 34%;overflow:auto;display:flex;flex-direction:column;gap:.8vh;padding-right:.8vh}
#sv-life .lf-p{display:flex;align-items:center;gap:1.4vh;padding:1vh 1.4vh;border:1px solid #ffffff1a;border-radius:1.2vh;background:#ffffff0a;cursor:pointer;text-align:left;color:inherit;font:inherit}
#sv-life .lf-p.on{border-color:#c9a45c;background:#c9a45c1f}
#sv-life .lf-seal{flex:0 0 5.2vh;height:5.2vh;border-radius:50%;display:grid;place-items:center;font:700 2.6vh 'Cinzel',serif;color:#10161c;background:#c9a45c}
#sv-life .lf-pn{font-size:2.1vh;font-weight:700;line-height:1.1}#sv-life .lf-ps{font-size:1.6vh;color:#b9ad92}
#sv-life .lf-det{flex:1 1 auto;overflow:auto;padding:0 .6vh 1vh 1vh;border-left:1px solid #ffffff14}
#sv-life .lf-hd{display:flex;gap:2vh;align-items:center;margin-bottom:1vh}
#sv-life .lf-hd .lf-seal{flex-basis:8vh;height:8vh;font-size:4vh}
#sv-life .lf-name{font:700 3.2vh 'Cinzel',serif;color:#f0e6d0}#sv-life .lf-sub{font-size:1.9vh;color:#cdbf9f}
#sv-life .lf-badge{display:inline-block;margin:.4vh 1vh .4vh 0;padding:.3vh 1.3vh;border-radius:2vh;border:1px solid #c9a45c88;font-size:1.7vh;color:#f0e6d0}
#sv-life .lf-badge.m-happy{background:#5a8a4a55}#sv-life .lf-badge.m-sad{background:#4a6a9a55}#sv-life .lf-badge.m-irritated{background:#9a4a4a55}#sv-life .lf-badge.st{background:#c9a45c33}
#sv-life h3{font:600 1.9vh 'Cinzel',serif;letter-spacing:.14em;color:#c9a45c;margin:1.4vh 0 .6vh;text-transform:uppercase}
#sv-life .lf-bar{display:grid;grid-template-columns:15vh 1fr 5vh;align-items:center;gap:1vh;font-size:1.8vh;margin:.5vh 0}
#sv-life .lf-bar i{display:block;height:1.2vh;border-radius:1vh;background:#ffffff18;overflow:hidden}#sv-life .lf-bar i b{display:block;height:100%;border-radius:1vh;background:linear-gradient(90deg,#c9a45c,#f0d891)}
#sv-life .lf-bar.aff i b{background:linear-gradient(90deg,#b4566a,#e88aa0)}#sv-life .lf-bar.lock{opacity:.5}
#sv-life .lf-note{font-size:1.7vh;color:#b9ad92;font-style:italic}
#sv-life ul{margin:.4vh 0;padding-left:2.4vh;font-size:1.9vh;line-height:1.35}#sv-life li small{color:#9c917a}
#sv-life .lf-empty{padding:3vh;font-size:2vh;color:#b9ad92;font-style:italic}
@media (max-height:420px){#sv-life .lf-name{font-size:2.8vh}}`;
  const bar = (label, v, cls, lock) => h('div', { class: 'lf-bar ' + (cls || '') + (lock ? ' lock' : '') }, h('span', { text: label }), h('i', null, h('b', { style: 'width:' + Math.round(v) + '%' })), h('span', { text: lock ? '—' : String(Math.round(v)) }));
  function detail(e) {
    const L = S.life, P = L.profile(e), k = L.stageOf(e), m = L.moodNow(e), rom = L.romanceOpen(e);
    const d = h('div', null,
      h('div', { class: 'lf-hd' }, h('span', { class: 'lf-seal', text: (e.first || e.name || '?')[0] }), h('div', null, h('div', { class: 'lf-name', text: e.name }),
        h('div', { class: 'lf-sub', text: [e.age === 'child' ? 'Child' : e.age === 'elder' ? 'Elder' : 'Adult', e.occ ? e.occ.replace(/^./, c => c.toUpperCase()) : '', P.trait].filter(Boolean).join(' · ') }))),
      h('span', { class: 'lf-badge st', text: L.stageLabel(e) }), h('span', { class: 'lf-badge m-' + m, text: L.moodLabel(e) }), h('p', { class: 'lf-note', text: P.blurb }),
      h('h3', { text: 'Your bond' }), L.DIMS.map(([id, lb]) => id === 'aff' ? bar(lb, e.aff, 'aff', !rom) : bar(lb, e[id], '', false)),
      h('p', { class: 'lf-note', text: rom ? (e.status === 'none' ? 'Affection can grow here, in time.' : '') : (e.age === 'adult' && !L.adult() ? 'Romance and family come later in life.' : e.age === 'adult' ? '' : '') }),
      h('p', { class: 'lf-note', text: L.nextHint(e) }),
      h('h3', { text: 'What you know of them' }),
      h('p', { class: 'lf-note', text: 'Likes: ' + (e.known.likes.length ? e.known.likes.map(x => L.ITEMS[x].name).join(', ') : 'not yet known') + '.   Dislikes: ' + (e.known.bad.length ? e.known.bad.map(x => L.ITEMS[x].name).join(', ') : 'not yet known') + '.' }),
      h('h3', { text: 'Shared memories' }),
      e.mem.length ? h('ul', null, e.mem.slice().reverse().slice(0, 9).map(x => h('li', null, x.t, ' ', h('small', { text: '· day ' + x.d })))) : h('p', { class: 'lf-note', text: 'Nothing yet. Talk, share a meal, train together.' }),
      h('h3', { text: 'History' }), h('p', { class: 'lf-note', text: ['talked ' + (e.n.talk || 0), 'trained ' + (e.n.train || 0), 'meals ' + (e.n.eat || 0), 'time together ' + (e.n.spend || 0), 'outings ' + (e.n.invite || 0), 'gifts ' + (e.n.gift || 0)].join(' · ') }));
    return d;
  }
  function render() {
    const L = S.life, list = L.list(), pk = L.pack(), keys = Object.keys(pk).filter(k => pk[k] > 0);
    el.querySelector('.lf-day').textContent = 'DAY ' + L.day();
    const pack = el.querySelector('.lf-pack'); pack.textContent = ''; pack.append(h('span', { text: 'Pouch:' }), keys.length ? keys.map(k => h('b', { text: L.ITEMS[k].name + ' ×' + pk[k] })) : h('b', { text: 'empty — you gather something new each day' }));
    const lst = el.querySelector('.lf-list'), det = el.querySelector('.lf-det'); lst.textContent = ''; det.textContent = '';
    if (!list.length) { det.append(h('div', { class: 'lf-empty', text: 'No one knows you yet. Talk to the people of the district, a little each day. Choose “Do something together…” in a conversation to share a meal, train, take a walk or give a gift.' })); return; }
    if (!sel || !list.some(e => e.id === sel)) sel = list[0].id;
    list.forEach(e => lst.append(h('button', { type: 'button', class: 'lf-p' + (e.id === sel ? ' on' : ''), onclick: () => { sel = e.id; render(); } }, h('span', { class: 'lf-seal', text: (e.first || e.name || '?')[0] }), h('span', null, h('div', { class: 'lf-pn', text: e.name }), h('div', { class: 'lf-ps', text: L.stageLabel(e) + ' · ' + L.moodLabel(e) })))));
    det.append(detail(L.get(sel)));
    const log = L.all().length ? null : null; const lg = (S.state.life && S.state.life.log) || [];
    if (lg.length) det.append(h('h3', { text: 'Your life so far' }), h('ul', null, lg.slice().reverse().slice(0, 8).map(x => h('li', null, x.t, ' ', h('small', { text: '· day ' + x.d })))));
  }
  LU.open = onBack => {
    if (!css) { const st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st); css = true; }
    if (!el) { el = h('div', { id: 'sv-life', role: 'dialog', 'aria-label': 'Life and relationships', hidden: '' }, h('div', { class: 'lf-top' }, h('h2', { text: 'LIFE & RELATIONSHIPS' }), h('span', { class: 'lf-day' }), h('button', { type: 'button', class: 'lf-back', text: 'Back', onclick: () => LU.close(true) })),
      h('div', { class: 'lf-pack' }), h('div', { class: 'lf-main' }, h('div', { class: 'lf-list' }), h('div', { class: 'lf-det' }))); doc.body.appendChild(el); }
    back = onBack; el.hidden = false; render(); const b = el.querySelector('.lf-back'); if (b) b.focus({ preventScroll: true });
  };
  LU.close = call => { if (el) el.hidden = true; const b = back; back = null; if (call && b) b(); };
  LU.isOpen = () => !!(el && !el.hidden);
  LU.step = dir => { const l = S.life.list(); if (!l.length) return; let i = l.findIndex(e => e.id === sel); i = (i + dir + l.length) % l.length; sel = l[i].id; render(); };
  doc.addEventListener('keydown', e => { if (!LU.isOpen()) return; if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyL') { e.preventDefault(); e.stopPropagation(); LU.close(true); } else if (e.code === 'ArrowDown') { e.preventDefault(); LU.step(1); } else if (e.code === 'ArrowUp') { e.preventDefault(); LU.step(-1); } }, true);
  if (typeof module !== 'undefined' && module.exports) module.exports = LU;
})(typeof window !== 'undefined' ? window : globalThis);
