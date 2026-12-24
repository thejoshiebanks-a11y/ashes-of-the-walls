/* Ashes of the Walls — the stable keeper and your own horse.
   Horses are not free to borrow: the keeper at the farm sells them for a price you save for. A bought horse is yours: you name it, choose its coat and saddle,
   and call it from anywhere (the Call button or the H key). All the rules live in horse.js (Hs.buy / rename / setCoat / setTack / callHorse); this file is the keeper, his
   counter (a dark-leather and gold panel like the rest of the menus) and the call button.
   0.9.74: the keeper (Wendel) is a person: he keeps his post from 07:00 to 19:00, moves about his work, turns to you, and talks like everyone else in the district (chat.js).
   You can RENT the one plain horse by the block of riding time (it walks home when the time is up), or buy; and work for him in four ranks, each with its own jobs and pay. */
(function (root) {
  'use strict';
  const S = root.STORY, St = S.stable = {}, doc = root.document;
  const KEEPER = { x: -102.6, z: -251.4, yaw: 2.4, name: 'Wendel', open: 7, close: 19 };
  let actor = null, spawned = false, ui = null, open = false, sel = 'rent', callBtn = null, rentN = 1, task = null;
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
.st-card.rent .st-dot{background:radial-gradient(circle at 35% 30%,#d9c08a,#8a6a30)}
.st-bar{height:14px;border:1px solid rgba(201,164,92,.55);background:#0a0705;margin:8px 0 12px;position:relative}.st-bar i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#8b2a20,#d8a34a);transition:width .08s}
.st-big{min-height:64px;width:100%;font-size:20px}
.st-task{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 12px;margin-bottom:7px;border:1px solid rgba(201,164,92,.28);background:rgba(255,255,255,.03)}
.st-task b{font:600 16px 'Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;display:block}
.st-task.lock{opacity:.5}.st-talk{margin-right:10px;min-height:30px;padding:0 12px;font-size:13px}
@media (max-height:420px){.st-panel{height:94vh}.st-det h3{font-size:21px}.st-btn{min-height:38px}}`;
  const swatch = (b, h) => 'radial-gradient(circle at 35% 30%,rgb(' + [b[0], b[1], b[2]].map(x => Math.min(255, Math.round(x * 255 * 1.18))).join(',') + '),rgb(' + [b[0], b[1], b[2]].map(x => Math.round(x * 255 * .8)).join(',') + '))';
  function coatBody(name) { const C = root.__horse && root.__horse.COAT_COLORS; return (C && C[name]) || [.6, .4, .25]; }
  function build() {
    if (ui) return; const st = doc.createElement('style'); st.textContent = css; doc.head.appendChild(st);
    ui = el('div', 'st-wrap'); const p = el('div', 'st-panel'), top = el('div', 'st-top'); top.append(el('h2', '', 'THE STABLE')); const purse = el('div', 'st-purse'); purse.innerHTML = '<b></b><span></span>'; top.append(purse);
    const x = el('button', 'st-x', '\u00d7'); x.type = 'button'; x.onclick = () => St.close(); const tk = el('button', 'st-btn alt st-talk', 'Talk'); tk.type = 'button'; tk.onclick = () => St.talk(); top.insertBefore(tk, purse); p.append(top, x);
    const list = el('div', 'st-list'), det = el('div', 'st-det'); p.append(list, det); ui.append(p); doc.body.appendChild(ui); ui._l = list; ui._d = det; ui._p = purse.querySelector('span');
    ui.addEventListener('click', e => { if (e.target === ui) St.close(); });
  }
  const msg = t => { const m = ui && ui.querySelector('.st-msg'); if (m) m.textContent = t || ''; };
  const hourNow = () => { const c = S.state && S.state.clock; return c && c.hour != null ? c.hour % 24 : 12; };
  St.onDuty = () => { const h = hourNow(); return h >= KEEPER.open && h < KEEPER.close; };
  const tap = () => { try { S.audio && S.audio.menuTick && S.audio.menuTick(); } catch (e) { } };
  const fmt = sec => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
  /* ---------- the stable work: four ranks, each with its own jobs and pay; every job is a few real chores you do with your own hands ---------- */
  St.RANKS = [
    { n: 'Stable hand', xp: 0, jobs: [
      { id: 'muck', n: 'Muck out the stalls', pay: 16, steps: [['Rake out the soiled straw', 10, 'Rake'], ['Barrow it to the dung heap', 8, 'Push'], ['Spread fresh straw', 10, 'Spread']] },
      { id: 'hay', n: 'Carry hay to the racks', pay: 15, steps: [['Fork hay from the loft', 10, 'Fork'], ['Carry it down', 8, 'Carry'], ['Fill the racks', 8, 'Fill']] }] },
    { n: 'Groom', xp: 40, jobs: [
      { id: 'brush', n: 'Brush and rug the horses', pay: 28, steps: [['Curry out the mud', 12, 'Curry'], ['Brush the coat to a shine', 12, 'Brush'], ['Comb mane and tail', 8, 'Comb'], ['Fit the rugs', 6, 'Buckle']] },
      { id: 'water', n: 'Water and feed round', pay: 26, steps: [['Draw water at the trough', 10, 'Pump'], ['Fill every bucket', 8, 'Pour'], ['Measure out the oats', 10, 'Scoop']] }] },
    { n: 'Farrier’s mate', xp: 120, jobs: [
      { id: 'hooves', n: 'Clean and check the hooves', pay: 44, steps: [['Lift and pick out each hoof', 12, 'Pick'], ['Rasp the edges level', 14, 'Rasp'], ['Check every shoe', 8, 'Check']] },
      { id: 'tack', n: 'Mend and oil the tack', pay: 46, steps: [['Strip the saddles', 8, 'Strip'], ['Stitch the worn straps', 16, 'Stitch'], ['Oil the leather', 12, 'Oil'], ['Hang it in the tack room', 6, 'Hang']] }] },
    { n: 'Head ostler', xp: 260, jobs: [
      { id: 'exercise', n: 'Exercise a horse round the paddock', pay: 68, steps: [['Saddle and bridle', 10, 'Cinch'], ['Walk it out', 14, 'Walk'], ['Trot the circle', 18, 'Trot'], ['Cool it down and rub it dry', 12, 'Rub']] },
      { id: 'school', n: 'Break in the young colt', pay: 74, steps: [['Gentle it with a halter', 14, 'Soothe'], ['Lead it round', 14, 'Lead'], ['Lunge on the long line', 18, 'Lunge'], ['Weigh the saddle on its back', 12, 'Settle']] }] }];
  const jobSv = () => { const s = S.state; if (!s.stableJob) s.stableJob = { xp: 0, day: 0, n: 0, done: 0 }; const j = s.stableJob; if (j.day !== (s.day | 0)) { j.day = s.day | 0; j.n = 0; } return j; };
  St.rank = () => { const xp = jobSv().xp; let r = 0; for (let i = 0; i < St.RANKS.length; i++) if (xp >= St.RANKS[i].xp) r = i; return r; };
  St.jobsLeft = () => 5 - jobSv().n;
  /* pay: the rank's rate, +25% for a clean fast job (each chore finished inside its par time) */
  St.pay = (job, fast) => Math.round(job.pay * (fast ? 1.25 : 1));
  St.finishJob = function (job, fast) {
    const j = jobSv(), s = S.state, before = St.rank(), pay = St.pay(job, fast), rk = St.RANKS[before]; j.n++; j.done++; j.xp += 8 + before * 2 + (fast ? 4 : 0); s.stamina = Math.max(0, (s.stamina == null ? 100 : s.stamina) - 12);
    I().addCoins(pay); if (I().addXp) I().addXp(3, 'stable'); try { if (S.vit && S.vit.train) S.vit.train('vig', 2); } catch (e) { }
    const after = St.rank(); S.emit('stable:job', { id: job.id, pay, rank: after }); return { pay, up: after > before ? St.RANKS[after].n : null, rank: rk.n };
  };
  function renderTask(d) {
    const job = task.job, st = job.steps[task.i], left = task.t; d.textContent = ''; d.append(el('h3', '', job.n), el('p', '', 'Step ' + (task.i + 1) + ' of ' + job.steps.length + ' — ' + st[0] + '.'));
    const bar = el('div', 'st-bar'), fill = el('i'); bar.append(fill); fill.style.width = Math.round(task.k / st[1] * 100) + '%'; d.append(bar);
    const b = el('button', 'st-btn st-big', st[2] + '  (' + task.k + '/' + st[1] + ')'); b.type = 'button';
    b.onpointerdown = e => { e.preventDefault(); task.k++; tap(); if (task.k >= st[1]) { task.par += Math.max(0, st[1] * .55 - (performance.now() - task.t0) / 1000); task.i++; task.k = 0; task.t0 = performance.now(); if (task.i >= job.steps.length) return finishTask(); } renderTask(d); };
    d.append(b, el('div', 'st-sub', 'Tap steadily — a clean, quick job pays a quarter more.'), el('div', 'st-msg'));
    const c = el('button', 'st-btn alt', 'Stop for now'); c.type = 'button'; c.style.marginTop = '12px'; c.onclick = () => { task = null; msg(''); render(); }; d.append(c);
  }
  async function finishTask() {
    const job = task.job, fast = task.par >= 0 && (performance.now() - task.start) / 1000 <= job.steps.reduce((a, x) => a + x[1] * .55, 0) * 1.0; task = null; St.busy = true; let res;
    try {
      const U = S.ui; if (U && U.fadeTo) await U.fadeTo(true, 450); const h = ((root.ODM.hour || hourNow()) + 1) % 24; root.ODM.hour = h; if (S.state.clock) S.state.clock.hour = h; res = St.finishJob(job, fast);
      await new Promise(r => setTimeout(r, 450)); if (U && U.fadeTo) await U.fadeTo(false, 500);
    } finally { St.busy = false; }
    render(); msg((fast ? 'Done, and done well. ' : 'Done. ') + '+' + res.pay + ' coins' + (res.up ? ' — Wendel makes you ' + res.up + '!' : '.'));
  }
  St.startJob = function (id) {
    if (St.busy) return 'Wait.'; const rk = St.RANKS[St.rank()], job = rk.jobs.find(x => x.id === id) || St.RANKS.flatMap(r => r.jobs).find(x => x.id === id); if (!job) return '';
    if (St.jobsLeft() <= 0) return 'Wendel has no more work for you today.'; if (hourNow() >= KEEPER.close - 1) return 'It is too late to start a job; Wendel is locking up.';
    if ((S.state.stamina == null ? 100 : S.state.stamina) < 25) return 'You are too tired. Rest first.';
    task = { job, i: 0, k: 0, par: 0, start: performance.now(), t0: performance.now(), t: 0 }; render(); return '';
  };
  /* kept for older callers: the first job of your rank, done in one go */
  St.work = async function () { const rk = St.RANKS[St.rank()]; const r = St.startJob(rk.jobs[0].id); return r || 'Do the chores at the counter.'; };

  function render() {
    if (!ui) return; const H = Hs(), items = H.horses.filter(h => !h.npc), own = H.sv().owned; ui._p.textContent = I().coins() + ' coins'; ui._l.textContent = '';
    const entries = []; if (H.rentable && H.rentable()) entries.push({ id: 'rent' }); entries.push({ id: 'work' }); for (const h of items) entries.push({ id: h.id, h });
    if (!entries.some(e => e.id === sel)) sel = entries[0].id;
    for (const e of entries) {
      const c = el('div', 'st-card' + (e.id === sel ? ' sel' : '') + (e.id === 'rent' ? ' rent' : '')), dot = el('div', 'st-dot'), mid = el('div');
      if (e.id === 'rent') { const rl = H.rentLeft(); mid.append(el('div', 'st-nm', 'Rent a horse'), el('div', 'st-sub', rl > 0 ? 'Riding time left ' + fmt(rl) : H.RENT.coins + ' coins · ' + Math.round(H.RENT.secs / 60) + ' min')); c.append(dot, mid, el('div', 'st-price', 'RENT')); }
      else if (e.id === 'work') { const rk = St.RANKS[St.rank()]; dot.style.background = 'radial-gradient(circle at 35% 30%,#b9c8a0,#4f6a3c)'; mid.append(el('div', 'st-nm', 'Stable work'), el('div', 'st-sub', rk.n + ' · ' + St.jobsLeft() + ' jobs left today')); c.append(dot, mid, el('div', 'st-price', 'EARN')); }
      else { const h = e.h, r = own[h.id], coat = r ? r.coat : h.name; dot.style.background = swatch(coatBody(coat)); mid.append(el('div', 'st-nm', h.name), el('div', 'st-sub', (H.COAT_LABEL[coat] || '') + (r ? ' · your horse' : ' · for sale'))); c.append(dot, mid, r ? el('div', 'st-own', 'OWNED') : el('div', 'st-price', H.PRICE[h.id] + ' c')); }
      c.onclick = () => { if (task) return; sel = e.id; msg(''); render(); }; ui._l.append(c);
    }
    const d = ui._d; d.textContent = '';
    if (task) { renderTask(d); return; }
    if (sel === 'rent') {
      const R = H.RENT, rl = H.rentLeft(), n = Math.min(rentN, R.max); d.append(el('h3', '', 'Rent the stable’s plain horse'));
      d.append(el('p', '', 'One horse only is let out: the plainest, slowest mare of the stable, saddled with the old tack. You pay for the riding time. When it runs out she leaves you and walks back to her stall, wherever you are.'));
      const row = el('div', 'st-row'), mi = el('button', 'st-btn alt', '−'), pl = el('button', 'st-btn alt', '+'), lab = el('div', 'st-nm', n * Math.round(R.secs / 60) + ' minutes · ' + n * R.coins + ' coins'); lab.style.margin = '0 12px'; mi.type = pl.type = 'button';
      mi.onclick = () => { rentN = Math.max(1, n - 1); render(); }; pl.onclick = () => { rentN = Math.min(R.max, n + 1); render(); }; row.append(mi, lab, pl); d.append(row);
      const b = el('button', 'st-btn', rl > 0 ? 'Add the time' : 'Rent for ' + n * R.coins + ' coins'); b.type = 'button'; b.style.marginTop = '12px'; b.onclick = () => { const res = H.rent(n); render(); msg(res.msg); }; d.append(b);
      d.append(el('p', 'st-sub', rl > 0 ? 'Time left on your rental: ' + fmt(rl) + '. Whistle (H) and she comes.' : I().coins() >= n * R.coins ? 'You can afford it.' : 'You are ' + (n * R.coins - I().coins()) + ' coins short. Work for Wendel to earn some.'));
    } else if (sel === 'work') {
      const j = jobSv(), rk = St.RANKS[St.rank()], nx = St.RANKS[St.rank() + 1]; d.append(el('h3', '', rk.n));
      d.append(el('p', '', nx ? 'Honest work, honest coin. Do your chores well and Wendel will trust you with harder, better-paid jobs: next rank ' + nx.n + ' at ' + nx.xp + ' experience (you have ' + j.xp + ').' : 'You run the yard with Wendel now. The best-paid jobs are yours.'));
      const bar = el('div', 'st-bar'), fill = el('i'); bar.append(fill); fill.style.width = nx ? Math.round(Math.max(0, Math.min(1, (j.xp - rk.xp) / (nx.xp - rk.xp))) * 100) + '%' : '100%'; d.append(bar);
      for (const job of rk.jobs) { const row = el('div', 'st-task'), t = el('div'); t.append(el('b', '', job.n), el('span', 'st-sub', job.steps.length + ' chores · ' + job.pay + ' coins')); const b = el('button', 'st-btn', 'Start'); b.type = 'button'; b.disabled = St.jobsLeft() <= 0; b.onclick = () => { const r = St.startJob(job.id); if (r) msg(r); }; row.append(t, b); d.append(row); }
      if (nx) { const row = el('div', 'st-task lock'), t = el('div'); t.append(el('b', '', nx.n + ' jobs'), el('span', 'st-sub', 'Locked until ' + nx.xp + ' experience · pays up to ' + Math.max(...nx.jobs.map(x => x.pay)) + ' coins')); row.append(t); d.append(row); }
      d.append(el('p', 'st-sub', St.jobsLeft() + ' of 5 jobs left today · each takes an hour and tires you · Wendel is at the yard from 07:00 to 19:00.'));
    } else {
      const h = items.find(x => x.id === sel) || items[0]; if (!h) return; sel = h.id; const r = own[h.id]; d.append(el('h3', '', h.name));
      if (!r) {
        d.append(el('p', '', 'A sound, well-schooled horse of the stable. Once you buy it, it is yours alone: you can name it, dress it and call it from anywhere in the district.'));
        const price = H.PRICE[h.id], row = el('div', 'st-row'), b = el('button', 'st-btn', 'Buy for ' + price + ' coins'); b.type = 'button'; b.onclick = () => { const res = H.buy(h.id); render(); msg(res.msg); }; row.append(b); d.append(row);
        d.append(el('p', 'st-sub', I().coins() >= price ? 'You can afford it.' : 'You are ' + (price - I().coins()) + ' coins short. Sell produce at the farm stall, work for Wendel, or rent the plain mare meanwhile.'));
      } else {
        d.append(el('p', '', 'Your horse. It answers when you whistle, wherever you are.'));
        d.append(el('div', 'st-lab', 'NAME')); const row = el('div', 'st-row'), inp = el('input', 'st-in'); inp.value = r.name; inp.maxLength = 16; inp.autocomplete = 'off'; const rb = el('button', 'st-btn alt', 'Rename'); rb.type = 'button'; rb.onclick = () => { msg(H.rename(h.id, inp.value) ? 'Renamed.' : 'Choose a name.'); render(); }; row.append(inp, rb); d.append(row);
        d.append(el('div', 'st-lab', 'COAT  ·  ' + H.RECOAT_PRICE + ' coins to change')); const cs = el('div', 'st-sw');
        for (const n of H.COAT_NAMES) { const b = el('button', n === r.coat ? 'on' : ''); b.type = 'button'; b.title = H.COAT_LABEL[n]; b.style.background = swatch(coatBody(n)); b.onclick = () => { const res = H.setCoat(h.id, n); render(); msg(res.msg); }; cs.append(b); } d.append(cs);
        d.append(el('div', 'st-lab', 'SADDLE  ·  ' + H.TACK_PRICE + ' coins to change')); const ts = el('div', 'st-sw');
        H.TACKS.forEach((t, i) => { const b = el('button', (r.tack | 0) === i ? 'on' : ''); b.type = 'button'; b.title = t.n; b.style.background = t.c ? swatch(t.c) : 'linear-gradient(135deg,#7a4a2a,#3a2414)'; b.onclick = () => { const res = H.setTack(h.id, i); render(); msg(res.msg); }; ts.append(b); }); d.append(ts);
        const row2 = el('div', 'st-row'); row2.style.marginTop = '14px'; const act = H.sv().active === h.id, ab = el('button', 'st-btn' + (act ? ' alt' : ''), act ? 'This is the horse you call' : 'Call this horse'); ab.type = 'button'; ab.disabled = act; ab.onclick = () => { H.sv().active = h.id; render(); msg(h.name + ' will come when you whistle.'); }; row2.append(ab); d.append(row2);
      }
    }
    d.append(el('div', 'st-msg'));
  }
  St.open = function () {
    if (open || !Hs() || !Hs().ready()) return; if (!St.onDuty()) { try { S.ui && S.ui.toast && S.ui.toast('The yard is shut. ' + KEEPER.name + ' is at his post from 07:00 to 19:00.', 3200); } catch (e) { } return; }
    build(); open = true; task = null; if (!['rent', 'work'].includes(sel) && !Hs().horses.some(h => h.id === sel && !h.npc)) sel = 'work'; S.fsm.push('paused'); ui.classList.add('on'); render();
    try { S.audio && S.audio.menuTick && S.audio.menuTick(); } catch (e) { }
  };
  St.close = function () { if (!open) return; open = false; task = null; ui.classList.remove('on'); S.fsm.pop('play'); try { S.emit('stable:close'); } catch (e) { } };
  St.isOpen = () => open;
  /* the keeper as a person in the district: the same conversation engine as everyone else (chat.js), asked the way he would answer */
  St.person = () => ({ id: 'stable_keeper', name: KEEPER.name + ' the stablemaster', first: KEEPER.name, g: 'm', age: 'adult', occ: 'stablehand', pers: 'gruff', actor, x: actor ? actor.x : KEEPER.x, z: actor ? actor.z : KEEPER.z, yaw: actor ? actor.yaw : KEEPER.yaw });
  St.talk = function () {
    if (!actor || St.busy) return false; if (open) St.close(); const n = St.person();
    setTimeout(() => { try { if (S.chat && S.chat.open && S.chat.open(n)) { St.talkAt = performance.now(); return; } } catch (e) { console.warn('[stable] talk', e); } try { S.ui && S.ui.toast && S.ui.toast('“Mind the hay. And the mare’s hooves.”', 2600); } catch (e) { } }, 30); return true;
  };
  /* ---------- the keeper at his post ---------- */
  const IDLE = ['N:relaxed', 'N:arms_folded', 'N:idle'], CHORE = ['N:interact', 'N:repair'], B = { mode: 'idle', t: 3, clip: 'N:relaxed', wx: 0, wz: 0, face: 0 };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function setClip(c, rate) { if (!actor || B.clip === c) return; B.clip = c; actor.forceClip = [c, rate || 1]; actor.clipBlend = 0; actor.clipT = null; actor.fade = .3; }
  function keeperStep(dt) {
    if (!actor || !S.state || !S.fsm) return; const G = S.debug && S.debug.G; if (!G || !G.pos) return; const p = G.pos(), d = Math.hypot(p.x - actor.x, p.z - actor.z), on = St.onDuty();
    actor.hidden = !on || d > 150; if (actor.hidden) return; const dlgNow = S.fsm.is('dialogue');
    if (dlgNow && St.talkAt && performance.now() - St.talkAt < 600000) {                       // in conversation: face the player, talk with the head, hands easy
      actor.yaw += wrap(Math.atan2(p.x - actor.x, p.z - actor.z) - actor.yaw) * Math.min(1, dt * 4); setClip(actor.speakOn ? 'N:talk' : 'N:relaxed'); B.mode = 'idle'; B.t = 2; return;
    }
    if (!dlgNow) St.talkAt = 0; B.t -= dt; const near = d < 6;
    if (B.mode === 'walk') {
      const dx = B.wx - actor.x, dz = B.wz - actor.z, dd = Math.hypot(dx, dz); actor.yaw += wrap(Math.atan2(dx, dz) - actor.yaw) * Math.min(1, dt * 6); setClip('N:walk', 1);
      if (dd < .25 || B.t <= 0 || near) { B.mode = 'idle'; B.t = 3 + Math.random() * 4; setClip(IDLE[Math.floor(Math.random() * 2)]); } else { const sp = 1.15 * dt; actor.x += dx / dd * sp; actor.z += dz / dd * sp; actor.gy = root.__world.gh(actor.x, actor.z); }
      return;
    }
    if (near) {                                                                              // someone is by: he looks to them, easy and attentive
      actor.yaw += wrap(Math.atan2(p.x - actor.x, p.z - actor.z) - actor.yaw) * Math.min(1, dt * 2.2); if (B.mode === 'chore' && B.t > 0) return; if (B.mode !== 'idle' || B.t <= 0) { B.mode = 'idle'; B.t = 4 + Math.random() * 5; setClip(IDLE[Math.floor(Math.random() * 2)]); } return;
    }
    actor.yaw += wrap(B.face - actor.yaw) * Math.min(1, dt * 1.5);
    if (B.t > 0) return; const r = Math.random();
    if (r < .38) { B.mode = 'idle'; B.t = 6 + Math.random() * 8; setClip(IDLE[Math.floor(Math.random() * IDLE.length)]); B.face = KEEPER.yaw + (Math.random() - .5) * .8; }
    else if (r < .66) { B.mode = 'chore'; B.t = 4 + Math.random() * 4; setClip(CHORE[Math.floor(Math.random() * CHORE.length)]); B.face = KEEPER.yaw + (Math.random() - .5) * 1.2; }
    else { const a = Math.random() * 6.283, rr = 1.2 + Math.random() * 1.6; B.wx = KEEPER.x + Math.cos(a) * rr; B.wz = KEEPER.z + Math.sin(a) * rr; B.mode = 'walk'; B.t = 9; }
  }
  let lastT = 0;
  function loop(t) { try { const dt = Math.min(.1, lastT ? (t - lastT) / 1000 : .016); lastT = t; keeperStep(dt); } catch (e) { } if (root.requestAnimationFrame) root.requestAnimationFrame(loop); }
  if (root.requestAnimationFrame && doc) root.requestAnimationFrame(loop);
  St.spawn = async function () {
    if (spawned) return; spawned = true;
    try {
      await S.actors.ensure(['npc_farmer']); const A = root.__actors, G = S.debug.G, s = G.snap(KEEPER.x, KEEPER.z), key = 'npc_farmer';
      actor = A.add({ key, kind: 'fuse', x: s.x, z: s.z, yaw: KEEPER.yaw, scale: S.actors.scaleFor((A.bodyHeight && A.bodyHeight(key)) || 1.75, .76), npcId: 'stable_keeper', idle: 'N:relaxed' }); actor.live = true; actor.gy = root.__world.gh(s.x, s.z); KEEPER.x = s.x; KEEPER.z = s.z; B.face = KEEPER.yaw; B.clip = ''; setClip('N:relaxed');
    } catch (e) { console.warn('[stable] keeper', e); spawned = false; }
  };
  St.clear = function () { if (actor) { try { root.__actors.remove(actor.id); } catch (e) { } } actor = null; spawned = false; };
  St.prompt = function (me) {
    if (!actor || !me || open || actor.hidden) return null; const d = Math.hypot(me.x - actor.x, me.z - actor.z); if (d > 2.9) return null;
    return { label: 'Speak to ' + KEEPER.name + '  ·  rent or buy a horse · work', run: () => St.open() };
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
