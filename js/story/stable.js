/* Ashes of the Walls — the stable keeper and your own horse.
   Horses are not free to borrow: the keeper at the farm sells them for a price you save for. A bought horse is yours: you name it, choose its coat and saddle,
   and call it from anywhere (the Call button or the H key). All the rules live in horse.js (Hs.buy / rename / setCoat / setTack / callHorse); this file is the keeper, his
   counter (a dark-leather and gold panel like the rest of the menus) and the call button. */
(function (root) {
  'use strict';
  const S = root.STORY, St = S.stable = {}, doc = root.document;
  const KEEPER = { x: -102.6, z: -251.4, yaw: 2.4 };
  let actor = null, spawned = false, ui = null, open = false, sel = 'h0', callBtn = null;
  const Hs = () => S.horse, I = () => S.items;
  const el = (t, c, x) => { const e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const css = `
.st-wrap{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 40%,rgba(30,20,12,.78),rgba(6,4,3,.94));font-family:'Barlow Condensed','Barlow',system-ui,sans-serif;color:#e8dcc4;-webkit-user-select:none;user-select:none}
.st-wrap.on{display:flex}
.st-panel{position:relative;width:min(94vw,860px);height:min(88vh,430px);display:grid;grid-template-columns:34% 1fr;background:linear-gradient(180deg,#1b140e,#0f0b08);border:1px solid rgba(201,164,92,.55);box-shadow:0 0 0 1px #000,0 0 0 4px rgba(201,164,92,.12),0 18px 60px #000;overflow:hidden}
.st-panel::before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,transparent,#c9a45c,transparent)}
.st-top{position:absolute;left:0;right:0;top:0;height:46px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;border-bottom:1px solid rgba(201,164,92,.28);background:linear-gradient(180deg,rgba(201,164,92,.1),transparent)}
.st-top h2{margin:0;font:600 20px/1 'Cinzel','Cormorant Garamond',serif;letter-spacing:.2em;color:#f0e2bd}
.st-purse{font:600 16px/1 'Barlow Condensed',sans-serif;letter-spacing:.08em;color:#e5c77a;margin-right:52px}
.st-purse b{display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:7px;vertical-align:-2px;background:radial-gradient(circle at 35% 30%,#ffe9a5,#c9a45c 55%,#7a5a22);box-shadow:0 0 6px rgba(229,199,122,.5)}
.st-list{margin-top:46px;overflow-y:auto;padding:10px 8px 10px 12px;border-right:1px solid rgba(201,164,92,.22);-webkit-overflow-scrolling:touch}
.st-card{display:grid;grid-template-columns:34px 1fr auto;gap:10px;align-items:center;padding:9px 10px;margin-bottom:7px;border:1px solid rgba(201,164,92,.22);background:rgba(255,255,255,.03);cursor:pointer;transition:background .15s,border-color .15s}
.st-card.sel{border-color:#c9a45c;background:linear-gradient(90deg,rgba(150,40,30,.5),rgba(150,40,30,.12))}
.st-dot{width:30px;height:30px;border-radius:50%;border:2px solid rgba(240,226,189,.7);box-shadow:inset 0 -5px 8px rgba(0,0,0,.35)}
.st-nm{font:600 17px/1.1 'Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase}
.st-sub{font:400 12px/1.2 'Barlow',sans-serif;color:#b9a888;margin-top:2px}
.st-price{font:600 15px/1 'Barlow Condensed',sans-serif;color:#e5c77a;white-space:nowrap}
.st-own{font:600 11px/1 'Barlow Condensed',sans-serif;letter-spacing:.14em;padding:3px 6px;border:1px solid #6f9d6a;color:#9bd09a}
.st-det{margin-top:46px;padding:14px 20px 16px;overflow-y:auto;-webkit-overflow-scrolling:touch}
.st-det h3{margin:0 0 2px;font:600 26px/1.1 'Cinzel','Cormorant Garamond',serif;letter-spacing:.08em;color:#f0e2bd}
.st-det p{margin:4px 0 12px;font:400 13px/1.4 'Barlow',sans-serif;color:#c8b896}
.st-lab{margin:12px 0 6px;font:600 12px/1 'Barlow Condensed',sans-serif;letter-spacing:.2em;color:#a58f63}
.st-sw{display:flex;flex-wrap:wrap;gap:8px}
.st-sw button{width:38px;height:38px;border-radius:50%;border:2px solid rgba(240,226,189,.3);cursor:pointer;padding:0;box-shadow:inset 0 -6px 9px rgba(0,0,0,.35)}
.st-sw button.on{border-color:#f0e2bd;box-shadow:0 0 0 2px #c9a45c,inset 0 -6px 9px rgba(0,0,0,.35)}
.st-row{display:flex;gap:8px;align-items:center}
.st-in{flex:1;min-width:0;height:40px;padding:0 12px;background:#0a0705;border:1px solid rgba(201,164,92,.5);color:#f0e2bd;font:500 17px 'Barlow',sans-serif;outline:none}
.st-btn{min-height:42px;padding:0 20px;border:1px solid #c9a45c;background:linear-gradient(180deg,#8b2a20,#5c1a14);color:#fff1d0;font:600 15px 'Barlow Condensed',sans-serif;letter-spacing:.16em;text-transform:uppercase;cursor:pointer}
.st-btn.alt{background:transparent;color:#e8dcc4}
.st-btn[disabled]{opacity:.45}
.st-msg{min-height:18px;margin-top:10px;font:500 13px/1.3 'Barlow',sans-serif;color:#e5c77a}
.st-x{position:absolute;right:12px;top:7px;width:34px;height:32px;border:1px solid rgba(201,164,92,.5);background:transparent;color:#e8dcc4;font-size:20px;cursor:pointer;z-index:2}
.hz-call{position:fixed;left:calc(env(safe-area-inset-left,0px) + 14px);top:46%;z-index:30;width:52px;height:52px;border-radius:50%;border:2px solid rgba(229,199,122,.85);background:radial-gradient(circle at 35% 30%,rgba(90,60,30,.92),rgba(24,16,10,.95));color:#f0e2bd;display:none;align-items:center;justify-content:center;box-shadow:0 3px 12px rgba(0,0,0,.6);-webkit-tap-highlight-color:transparent;touch-action:manipulation;padding:0}
.hz-call.on{display:flex}.hz-call:active{transform:scale(.93)}
.hz-call svg{width:28px;height:28px;fill:none;stroke:#f0e2bd;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.hz-call i{position:absolute;bottom:-15px;left:50%;transform:translateX(-50%);font:600 10px 'Barlow Condensed',sans-serif;letter-spacing:.14em;color:#e5c77a;text-shadow:0 1px 3px #000;font-style:normal}
body.hz-ride .hz-call{display:none!important}
@media (max-height:420px){.st-panel{height:94vh}.st-det h3{font-size:21px}.st-btn{min-height:38px}}`;
  const swatch = (b, h) => 'radial-gradient(circle at 35% 30%,rgb(' + [b[0], b[1], b[2]].map(x => Math.min(255, Math.round(x * 255 * 1.18))).join(',') + '),rgb(' + [b[0], b[1], b[2]].map(x => Math.round(x * 255 * .8)).join(',') + '))';
  function coatBody(name) { const C = root.__horse && root.__horse.COAT_COLORS; return (C && C[name]) || [.6, .4, .25]; }
  function build() {
    if (ui) return; const st = doc.createElement('style'); st.textContent = css; doc.head.appendChild(st);
    ui = el('div', 'st-wrap'); const p = el('div', 'st-panel'), top = el('div', 'st-top'); top.append(el('h2', '', 'THE STABLE')); const purse = el('div', 'st-purse'); purse.innerHTML = '<b></b><span></span>'; top.append(purse);
    const x = el('button', 'st-x', '\u00d7'); x.type = 'button'; x.onclick = () => St.close(); p.append(top, x);
    const list = el('div', 'st-list'), det = el('div', 'st-det'); p.append(list, det); ui.append(p); doc.body.appendChild(ui); ui._l = list; ui._d = det; ui._p = purse.querySelector('span');
    ui.addEventListener('click', e => { if (e.target === ui) St.close(); });
  }
  const msg = t => { const m = ui && ui.querySelector('.st-msg'); if (m) m.textContent = t || ''; };
  function render() {
    if (!ui) return; const H = Hs(), items = H.horses.filter(h => !h.npc), own = H.sv().owned; ui._p.textContent = I().coins() + ' coins'; ui._l.textContent = '';
    for (const h of items) {
      const c = el('div', 'st-card' + (h.id === sel ? ' sel' : '')), dot = el('div', 'st-dot'), r = own[h.id], coat = r ? r.coat : h.name; dot.style.background = swatch(coatBody(coat));
      const mid = el('div'); mid.append(el('div', 'st-nm', h.name), el('div', 'st-sub', (H.COAT_LABEL[coat] || '') + (r ? ' · your horse' : ' · for sale')));
      c.append(dot, mid, r ? el('div', 'st-own', 'OWNED') : el('div', 'st-price', H.PRICE[h.id] + ' c')); c.onclick = () => { sel = h.id; msg(''); render(); }; ui._l.append(c);
    }
    const h = items.find(x => x.id === sel) || items[0]; if (!h) return; sel = h.id; const r = own[h.id], d = ui._d; d.textContent = '';
    d.append(el('h3', '', h.name));
    if (!r) {
      d.append(el('p', '', 'A sound, well-schooled horse of the stable. Once you buy it, it is yours alone: you can name it, dress it and call it from anywhere in the district.'));
      const price = H.PRICE[h.id], row = el('div', 'st-row'), b = el('button', 'st-btn', 'Buy for ' + price + ' coins'); b.type = 'button'; b.onclick = () => { const res = H.buy(h.id); render(); msg(res.msg); }; row.append(b); d.append(row);
      d.append(el('p', 'st-sub', I().coins() >= price ? 'You can afford it.' : 'You are ' + (price - I().coins()) + ' coins short. Sell produce at the farm stall and take stable shifts to save.'));
    } else {
      d.append(el('p', '', 'Your horse. It answers when you whistle, wherever you are.'));
      d.append(el('div', 'st-lab', 'NAME')); const row = el('div', 'st-row'), inp = el('input', 'st-in'); inp.value = r.name; inp.maxLength = 16; inp.autocomplete = 'off'; const rb = el('button', 'st-btn alt', 'Rename'); rb.type = 'button'; rb.onclick = () => { msg(H.rename(h.id, inp.value) ? 'Renamed.' : 'Choose a name.'); render(); }; row.append(inp, rb); d.append(row);
      d.append(el('div', 'st-lab', 'COAT  ·  ' + H.RECOAT_PRICE + ' coins to change')); const cs = el('div', 'st-sw');
      for (const n of H.COAT_NAMES) { const b = el('button', n === r.coat ? 'on' : ''); b.type = 'button'; b.title = H.COAT_LABEL[n]; b.style.background = swatch(coatBody(n)); b.onclick = () => { const res = H.setCoat(h.id, n); render(); msg(res.msg); }; cs.append(b); } d.append(cs);
      d.append(el('div', 'st-lab', 'SADDLE  ·  ' + H.TACK_PRICE + ' coins to change')); const ts = el('div', 'st-sw');
      H.TACKS.forEach((t, i) => { const b = el('button', (r.tack | 0) === i ? 'on' : ''); b.type = 'button'; b.title = t.n; b.style.background = t.c ? swatch(t.c) : 'linear-gradient(135deg,#7a4a2a,#3a2414)'; b.onclick = () => { const res = H.setTack(h.id, i); render(); msg(res.msg); }; ts.append(b); }); d.append(ts);
      const row2 = el('div', 'st-row'); row2.style.marginTop = '14px'; const act = H.sv().active === h.id, ab = el('button', 'st-btn' + (act ? ' alt' : ''), act ? 'This is the horse you call' : 'Call this horse'); ab.type = 'button'; ab.disabled = act; ab.onclick = () => { H.sv().active = h.id; render(); msg(h.name + ' will come when you whistle.'); }; row2.append(ab); d.append(row2);
    }
    d.append(St.shiftRow()); d.append(el('div', 'st-msg'));
  }
  /* honest work for coins: up to three shifts a day at the stable (two hours each, costs stamina) */
  St.shiftsLeft = () => { const s = S.state, k = s.day | 0; if (!s.shifts || s.shifts.day !== k) s.shifts = { day: k, n: 0 }; return 3 - s.shifts.n; };
  St.shiftRow = function () {
    const row = el('div', 'st-row'); row.style.marginTop = '16px'; const left = St.shiftsLeft(), b = el('button', 'st-btn alt', 'Work a shift  ·  +30 coins'); b.type = 'button'; b.disabled = left <= 0;
    b.onclick = async () => { const res = await St.work(); render(); msg(res); }; row.append(b); const w = el('div', 'st-sub', left > 0 ? left + ' shift' + (left > 1 ? 's' : '') + ' left today' : 'No more work today'); w.style.marginLeft = '10px'; row.append(w); return row;
  };
  St.work = async function () {
    if (St.busy || St.shiftsLeft() <= 0) return 'No more work today.'; const s = S.state; if ((s.stamina == null ? 100 : s.stamina) < 35) return 'You are too tired. Rest first.';
    St.busy = true; try {
      const U = S.ui; if (U && U.fadeTo) await U.fadeTo(true, 500); const h = ((root.ODM.hour || 8) + 2) % 24; root.ODM.hour = h; s.clock.hour = h; s.stamina = Math.max(0, (s.stamina == null ? 100 : s.stamina) - 35); s.shifts.n++;
      I().addCoins(30); if (I().addXp) I().addXp(3, 'stable'); try { if (S.vit && S.vit.train) S.vit.train('vig', 2); } catch (e) { }
      await new Promise(r => setTimeout(r, 700)); if (U && U.fadeTo) await U.fadeTo(false, 600); return 'Two hours of honest work. +30 coins.';
    } finally { St.busy = false; }
  };
  St.open = function () {
    if (open || !Hs() || !Hs().ready()) return; build(); open = true; if (!Hs().horses.some(h => h.id === sel && !h.npc)) sel = 'h0'; S.fsm.push('paused'); ui.classList.add('on'); render();
    try { S.audio && S.audio.menuTick && S.audio.menuTick(); } catch (e) { }
  };
  St.close = function () { if (!open) return; open = false; ui.classList.remove('on'); S.fsm.pop('play'); try { S.emit('stable:close'); } catch (e) { } };
  St.isOpen = () => open;
  /* the keeper stands at the paddock and faces whoever comes near */
  St.spawn = async function () {
    if (spawned) return; spawned = true;
    try {
      await S.actors.ensure(['npc_farmer']); const A = root.__actors, G = S.debug.G, s = G.snap(KEEPER.x, KEEPER.z), key = 'npc_farmer';
      actor = A.add({ key, kind: 'fuse', x: s.x, z: s.z, yaw: KEEPER.yaw, scale: S.actors.scaleFor((A.bodyHeight && A.bodyHeight(key)) || 1.75, .76), npcId: 'stable_keeper', idle: 'N:idle' }); actor.forceClip = ['N:idle', 1]; actor.live = true; actor.gy = root.__world.gh(s.x, s.z); KEEPER.x = s.x; KEEPER.z = s.z;
    } catch (e) { console.warn('[stable] keeper', e); spawned = false; }
  };
  St.clear = function () { if (actor) { try { root.__actors.remove(actor.id); } catch (e) { } } actor = null; spawned = false; };
  St.prompt = function (me) {
    if (!actor || !me || open) return null; const d = Math.hypot(me.x - KEEPER.x, me.z - KEEPER.z); actor.hidden = d > 150; if (d > 9) return null;
    if (d < 6) { const want = Math.atan2(me.x - KEEPER.x, me.z - KEEPER.z); let dy = want - actor.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); actor.yaw += dy * .08; }
    if (d > 2.7) return null; return { label: 'Speak to the stable keeper  ·  buy a horse', run: () => St.open() };
  };
  /* the call button + the H key */
  function ensureBtn() {
    if (callBtn || !doc) return; callBtn = el('button', 'hz-call'); callBtn.type = 'button'; callBtn.setAttribute('aria-label', 'Call your horse');
    callBtn.innerHTML = '<svg viewBox="0 0 32 32"><path d="M9 25c-2-7-1-14 5-19 3-2 7-1 9 2l3 4-4 1-2 4c2 3 2 6 1 8"/><path d="M13 12l3 2"/><circle cx="19" cy="9" r=".9" fill="#f0e2bd"/></svg><i>CALL</i>';
    const go = e => { e.preventDefault(); e.stopPropagation(); if (S.horse) S.horse.callHorse(); };
    callBtn.addEventListener('pointerdown', go); doc.body.appendChild(callBtn);
  }
  function refreshBtn() {
    ensureBtn(); if (!callBtn) return; const H = Hs(), show = !!(H && H.ready() && H.ownedList().length && S.fsm && S.fsm.is('play') && !root.__interior && !H.mounted() && doc.body.classList.contains('sv-story'));
    callBtn.classList.toggle('on', show);
  }
  if (root.setInterval && doc) { root.setInterval(() => { try { refreshBtn(); } catch (e) { } }, 500); }
  if (doc) doc.addEventListener('keydown', e => { if (e.repeat || !S.fsm || !S.fsm.is('play') || /^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName || '')) return; if ((e.key === 'h' || e.key === 'H') && S.horse) S.horse.callHorse(); });
  S.on('state:reset', () => { St.clear(); });
  if (typeof module !== 'undefined' && module.exports) module.exports = St;
})(typeof window !== 'undefined' ? window : globalThis);
