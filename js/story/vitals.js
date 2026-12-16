/* Ashes of the Walls — vitals: health, stamina, swimming and drowning, injury, rest, attributes (v0.9.67).
   The game (js/game.js) owns the real health number and calls window.__vit.tick(dt, state) every frame; this file decides what that means:
   - Stamina (kept in hud.js) drains by sprinting, swimming (more under water), flying on the gear and swinging a blade; it refills at rest. An empty bar means exhaustion: a jog, slow swimming, no diving.
   - Under water the stamina drains first; once it is empty the lungs give out and health drains until you surface (or you die). At the surface nothing hurts.
   - Falls hurt (a roll or the gas brake softens them); a bad one leaves you INJURED: slower, no natural recovery until a bandage, a tonic or a sleep.
   - Health recovers by itself after a quiet while (faster standing still, faster when rested).
   - Five attributes (vigor, stamina, endurance, strength, agility) rise by doing what they are about. They raise maximum health / stamina, make endurance cheaper and agility quicker, and always stay modest.
   Pure rules are exported (S.vit.*) so they can be tested without a browser. */
(function (root) {
  'use strict';
  const S = root.STORY, V = S.vit = {}; const doc = root.document;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------------- pure rules ---------------- */
  V.ATTRS = [['vig', 'Vigor', 'Maximum health'], ['sta', 'Stamina', 'Stamina pool'], ['end', 'Endurance', 'Cheaper effort, faster recovery'], ['str', 'Strength', 'Heavier blows'], ['agi', 'Agility', 'Quicker on foot and in the water']];
  V.MAXLV = 10;
  V.need = lv => 30 + 22 * (lv - 1);                                       // xp to climb from level lv to lv+1
  V.hpMaxFor = (level, vig) => Math.round(320 * (1 + .035 * ((vig || 1) - 1)) * (1 + .02 * ((level || 1) - 1)));
  V.spMaxFor = (sta, level) => Math.round(100 + 5 * ((sta || 1) - 1) + 1 * ((level || 1) - 1));
  V.effort = end => clamp(1 - .045 * ((end || 1) - 1), .6, 1);             // multiplier on stamina costs
  V.recover = end => 1 + .05 * ((end || 1) - 1);                           // multiplier on stamina / health recovery
  V.speedK = agi => 1 + .012 * ((agi || 1) - 1);
  V.fallDamage = (imp, soft, hpMax) => {                                   // imp = landing speed m/s. Below 22 nothing, 34+ is dangerous, 60+ is lethal
    if (!(imp > 22)) return 0; let d = (imp - 22) * .0135 * (hpMax || 320) * 1.0; if (soft) d *= .3; return Math.round(Math.min(d, (hpMax || 320) * 1.2));
  };
  V.swimCost = (surface, moving, exhausted) => surface ? (exhausted ? 0 : (moving ? 4.2 : 1.6)) : 8.5;   // stamina per second
  V.drownRate = hpMax => (hpMax || 320) * .045;                            // health per second once the stamina is gone under water
  V.surfaceRegen = still => still ? 9 : 2;                                 // stamina per second floating at the surface
  V.seasonless = true;

  /* ---------------- state ---------------- */
  const st = () => {
    const s = S.state; if (!s.vit) s.vit = {};
    const v = s.vit; if (!v.a) v.a = {}; for (const [k] of V.ATTRS) if (!v.a[k]) v.a[k] = { lv: 1, xp: 0 };
    if (v.injured == null) v.injured = 0; if (v.rested == null) v.rested = 0; if (v.deaths == null) v.deaths = 0; return v;
  };
  V.attr = k => st().a[k].lv;
  V.state = st;
  V.train = (k, n) => {
    const a = st().a[k]; if (!a || a.lv >= V.MAXLV || !(n > 0)) return; a.xp += n;
    while (a.lv < V.MAXLV && a.xp >= V.need(a.lv)) {
      a.xp -= V.need(a.lv); a.lv++; V.apply(true);
      const nm = V.ATTRS.find(x => x[0] === k)[1];
      if (S.ui && S.ui.toast) S.ui.toast(nm + ' ' + a.lv + ' — ' + V.ATTRS.find(x => x[0] === k)[2].toLowerCase() + ' improved');
      if (S.audio && S.audio.levelUp) S.audio.levelUp();
    }
  };
  let lastCap = '';
  V.apply = () => {                                                         // push the attribute / level effects into the game and HUD
    const lv = S.items ? S.items.level() : 1, hm = V.hpMaxFor(lv, V.attr('vig')), sm = V.spMaxFor(V.attr('sta'), lv), key = hm + '|' + sm;
    if (key === lastCap) return; lastCap = key;
    if (root.__setMaxHp) root.__setMaxHp(hm); if (S.hud && S.hud.setMax) S.hud.setMax(sm);
  };
  V.rest = kind => {                                                        // sleeping / a proper rest: wounds close, the body is fresh
    const v = st(); v.injured = 0; if (kind === 'sleep') { v.rested = 600; V.train('vig', 3); } else v.rested = Math.max(v.rested, 180);
    if (root.__heal) root.__heal(kind === 'sleep' ? 9999 : 60, 0); if (S.hud && S.hud.restore) S.hud.restore(999);
  };
  V.injure = sec => { const v = st(); v.injured = Math.max(v.injured, sec); };
  V.isInjured = () => st().injured > 0;
  V.status = () => {
    const o = []; if (rt.drowning) o.push(['drown', 'DROWNING']); else if (rt.under) o.push(['swim', 'UNDER WATER']); else if (rt.swim) o.push(['swim', 'SWIMMING']);
    if (S.hud && S.hud.exh && S.hud.exh()) o.push(['exh', 'EXHAUSTED']); if (V.isInjured()) o.push(['inj', 'INJURED']); if (st().rested > 0) o.push(['rest', 'RESTED']); if (rt.riding) o.push(['ride', 'MOUNTED']); return o;
  };

  /* ---------------- runtime ---------------- */
  const rt = { hp: null, sinceHurt: 99, swim: false, under: false, drowning: false, acc: 0, bub: 0, gasp: 0, breath: 0, wasUnder: 0, flash: 0, exh: 0, regAcc: 0, slash: false, xpAcc: {}, swimT: 0, riding: false };
  V.rt = rt;
  const story = () => !!(doc && doc.body.classList.contains('sv-story'));
  const au = (n, a, b) => { try { const A = S.audio; if (A && A[n]) A[n](a, b); } catch (e) { } };
  const gain = (k, n) => { rt.xpAcc[k] = (rt.xpAcc[k] || 0) + n; if (rt.xpAcc[k] >= 1) { const w = Math.floor(rt.xpAcc[k]); rt.xpAcc[k] -= w; V.train(k, w); } };

  V.fall = (imp, soft) => {
    if (!story()) return; const hm = (root.__hudData ? root.__hudData().hpMax : 320), d = V.fallDamage(imp, soft, hm); if (!d) return;
    if (root.__hurt) root.__hurt(d, 'fall'); if (d >= hm * .16) V.injure(90 + Math.min(120, d)); au('hurt', Math.min(1.5, d / (hm * .2)));
    if (S.ui && S.ui.toast && d >= hm * .16) S.ui.toast('A hard landing — you are injured. Rest, or use a bandage.');
  };
  V.onHurt = (n, why) => { rt.sinceHurt = 0; gain('vig', n * .04); };
  V.onDie = why => {
    const v = st(); v.deaths++; rt.drowning = false; showDefeat(why); au('hurt', 1.4);
  };
  V.onRespawn = why => {
    const v = st(); v.injured = Math.max(v.injured, 75); hideDefeat(); if (S.hud && S.hud.setSp) S.hud.setSp(35);
    return { hp: .6 };
  };

  V.tick = (dt, I) => {
    if (!story() || !st()) return; dt = Math.min(.1, dt); const v = st(), H = S.hud; if (!H) return;
    V.apply();
    const hm = I.hpMax, end = V.attr('end'), eff = V.effort(end), rec = V.recover(end) * (v.rested > 0 ? 1.35 : 1);
    if (rt.hp == null) rt.hp = I.hp; const drop = rt.hp - I.hp; if (drop > .4) { feedback(drop, hm); } rt.hp = I.hp; rt.sinceHurt += dt;
    if (v.injured > 0) v.injured = Math.max(0, v.injured - dt); if (v.rested > 0) v.rested = Math.max(0, v.rested - dt);
    root.__vitSpd = (V.isInjured() ? .88 : 1) * V.speedK(V.attr('agi'));
    const moving = I.sp > .6;
    /* ---- swimming ---- */
    const sw = !!I.sw && !I.dead, under = sw && I.dv > .55;
    if (sw && !rt.swim) { au('splash', 1.4); }
    if (!sw && rt.swim && rt.wasUnder > 1.2) { au('gasp', .9); }
    rt.swim = sw; rt.under = under; root.__vitNoDive = false; root.__vitSwim = 1; root.__vitSurface = false;
    let drowning = false;
    if (sw) {
      const exh = H.exh ? H.exh() : false, spNow = H.sp();
      H.spend(V.swimCost(!under, I.sp > .3, exh) * eff * dt);
      if (exh) { root.__vitSwim = .55; root.__vitNoDive = true; }
      if (under) {
        rt.wasUnder += dt; rt.bub += dt; if (rt.bub > 1.5) { rt.bub = 0; au('bubbles'); }
        if (spNow <= 0) {                                                   // out of air: the lungs fail
          drowning = true; rt.acc += V.drownRate(hm) * dt; root.__vitSurface = true;
          if (rt.acc >= hm * .018) { const d = rt.acc; rt.acc = 0; if (root.__hurt) root.__hurt(d, 'drowning'); au('drown'); }
        } else if (spNow < 25) { rt.gasp += dt; if (rt.gasp > 1.4) { rt.gasp = 0; au('drown'); } }
      } else {
        rt.wasUnder = Math.max(0, rt.wasUnder - dt * 3);
        if (!moving) H.restore(V.surfaceRegen(true) * rec * dt); else H.restore(V.surfaceRegen(false) * rec * dt);
      }
      rt.swimT += dt; gain('end', dt * (under ? .7 : .45)); if (moving) gain('agi', dt * .08);
    } else { rt.wasUnder = Math.max(0, rt.wasUnder - dt); rt.acc = 0; rt.bub = 0; }
    rt.drowning = drowning;
    /* ---- effort off the ground ---- */
    if (!sw) {
      if (I.gas && !I.gr) H.spend(2.2 * eff * dt); else if (I.hooked && !I.gr) H.spend(.9 * eff * dt);
      if (I.slash && !rt.slash) { H.spend(5 * eff); gain('str', .5); } rt.slash = !!I.slash;
      if (I.hooked && !I.gr) gain('agi', dt * .5);
      if (I.gr && I.sp > 3.1 && H.sp() > 0 && !(H.exh && H.exh())) gain('sta', dt * .55);
    }
    if (rt.riding) { /* the horse module spends stamina through V.ride */ }
    /* ---- natural recovery ---- */
    if (!I.dead && !drowning && !V.isInjured() && rt.sinceHurt > 9 && I.hp < hm && H.sp() > 20 && !(sw && under)) {
      rt.regAcc += hm * (moving ? .0035 : .009) * rec * dt; if (rt.regAcc >= 1) { const w = Math.floor(rt.regAcc); rt.regAcc -= w; if (root.__heal) root.__heal(w, 0); }
    }
    /* ---- exhaustion feel ---- */
    const exh2 = H.exh ? H.exh() : false; rt.exh += ((exh2 ? 1 : 0) - rt.exh) * Math.min(1, dt * 3);
    if (exh2 && !I.dead) { rt.breath += dt; if (rt.breath > 2.3) { rt.breath = 0; au('gasp', .7); } } else rt.breath = 0;
    paint(dt, I);
  };

  /* ---------------- feedback ---------------- */
  let el = null, fl = null, dm = null, df = null, chips = null, xpb = null, lastKey = '', css = false;
  function ensure() {
    if (el || !doc) return; const h = (t, c) => { const e = doc.createElement(t); if (c) e.className = c; return e; };
    if (!css) { const s = doc.createElement('style'); s.textContent = CSS; doc.head.appendChild(s); css = true; }
    el = h('div', 'vt-root'); fl = h('div', 'vt-flash'); const ex = h('div', 'vt-exh'); const wt = h('div', 'vt-water'); dm = h('div', 'vt-dmg'); df = h('div', 'vt-defeat'); df.innerHTML = '<b></b><i></i>';
    el.append(fl, ex, wt, dm, df); doc.body.appendChild(el); el._ex = ex; el._wt = wt;
    chips = h('div', 'vt-chips'); xpb = h('div', 'vt-xp'); xpb.innerHTML = '<b></b>';
    const mount = () => { const inf = doc.querySelector('#sv-hud .hd-info'); if (inf && !chips.parentNode) { inf.appendChild(xpb); inf.appendChild(chips); } };
    mount(); V._mount = mount;
  }
  function feedback(d, hm) {
    ensure(); const k = clamp(d / (hm * .22), .15, 1); rt.flash = Math.max(rt.flash, k);
    const n = doc.createElement('span'); n.textContent = '-' + Math.max(1, Math.round(d)); dm.appendChild(n); setTimeout(() => { try { n.remove(); } catch (e) { } }, 1300);
    if (k > .3) au('hurt', k);
  }
  function showDefeat(why) {
    ensure(); const t = { drowning: 'YOU DROWNED', fall: 'YOU FELL' }[why] || 'DEFEATED'; df.firstChild.textContent = t; df.lastChild.textContent = why === 'drowning' ? 'The canal takes the unwary.' : 'You are carried back to the gate.'; df.classList.add('on');
  }
  function hideDefeat() { if (df) df.classList.remove('on'); }
  function paint(dt, I) {
    ensure(); if (V._mount) V._mount();
    rt.flash = Math.max(0, rt.flash - dt * 1.6); fl.style.opacity = (rt.flash * .85 + (I.hp / I.hpMax < .25 ? .12 + .08 * Math.sin(performance.now() * .008) : 0)).toFixed(3);
    el._ex.style.opacity = (rt.exh * .55).toFixed(3); el._wt.style.opacity = rt.under ? (rt.drowning ? '.55' : '.22') : '0';
    const stt = V.status(), key = stt.map(x => x[1]).join('|'); if (key !== lastKey && chips) { lastKey = key; chips.textContent = ''; for (const [c, t] of stt) { const b = doc.createElement('span'); b.className = 'vt-c ' + c; b.textContent = t; chips.appendChild(b); } }
    if (xpb && S.items) { const sp = S.items.levelSpan(); xpb.firstChild.style.width = clamp(sp.at / sp.need * 100, 0, 100).toFixed(1) + '%'; }
  }
  const CSS = `
.vt-root{position:fixed;inset:0;z-index:29;pointer-events:none}body:not(.sv-story) .vt-root{display:none}
.vt-flash{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 50%,rgba(150,0,0,0) 38%,rgba(190,12,8,.55) 78%,rgba(110,0,0,.85) 100%);transition:opacity .08s linear}
.vt-exh{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 50%,rgba(20,30,48,0) 45%,rgba(14,22,38,.75) 100%)}
.vt-water{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 50%,rgba(10,70,90,0) 30%,rgba(8,60,80,.8) 100%);transition:opacity .5s}
.vt-dmg{position:absolute;left:calc(env(safe-area-inset-left,0px) + 6.4vh);top:calc(env(safe-area-inset-top,0px) + 7.4vh);font:700 3vh 'Cinzel',serif;color:#ff6a5a;text-shadow:0 1px 3px #000}
.vt-dmg span{position:absolute;left:0;top:0;white-space:nowrap;animation:vtd 1.2s ease-out forwards}
@keyframes vtd{0%{opacity:0;transform:translateY(0) scale(.8)}12%{opacity:1;transform:translateY(-.8vh) scale(1.15)}100%{opacity:0;transform:translateY(-5vh) scale(1)}}
.vt-defeat{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2vh;background:radial-gradient(ellipse at center,rgba(40,0,0,.55),rgba(0,0,0,.94));opacity:0;transition:opacity 1.1s ease}
.vt-defeat.on{opacity:1}.vt-defeat b{font:700 7vh 'Cinzel',serif;letter-spacing:.22em;color:#d8c9a2;text-shadow:0 0 2vh #000}.vt-defeat i{font:italic 2.6vh 'Spectral',serif;color:#b9ac8e}
.vt-xp{height:calc(.45*var(--u,8px));margin:calc(.2*var(--u,8px)) 0 calc(.1*var(--u,8px)) calc(3.2*var(--u,8px));border-radius:4px;background:#0008;overflow:hidden}.vt-xp b{display:block;height:100%;background:linear-gradient(90deg,#7ea8d8,#cfe3ff);transition:width .4s}
.vt-chips{display:flex;flex-wrap:wrap;gap:calc(.5*var(--u,8px));margin-left:calc(3.2*var(--u,8px))}
.vt-c{font:700 calc(1.3*var(--u,8px)) 'Cinzel',serif;letter-spacing:.1em;padding:calc(.25*var(--u,8px)) calc(.9*var(--u,8px));border-radius:calc(1*var(--u,8px));background:#000a;border:1px solid #fff4;color:#e8dcc0}
.vt-c.swim{color:#9fdcf0;border-color:#4aa6c4}.vt-c.drown{color:#fff;background:#8c1410;border-color:#ff5448;animation:hdp .7s ease-in-out infinite}.vt-c.exh{color:#d8c88c;border-color:#9a8a4a}.vt-c.inj{color:#ff9a8a;border-color:#c0483a}.vt-c.rest{color:#a9e29a;border-color:#5c9a4a}.vt-c.ride{color:#e8c35a;border-color:#c9a45c}
`;
  /* ---------------- wiring ---------------- */
  if (S.on) {
    S.on('level', () => { V.apply(); if (root.__heal) root.__heal(60, 0); });
    S.on('quest:complete', () => { for (const [k] of V.ATTRS) V.train(k, 4); });
    S.on('item:use', d => { try { const id = d && d.id; if (id === 'bandage' || id === 'tonic_red') st().injured = 0; } catch (e) { } });
    S.on('state:loaded', () => { lastCap = ''; rt.hp = null; });
    S.on('state:reset', () => { lastCap = ''; rt.hp = null; });
  }
  root.__vit = V;
  if (typeof module !== 'undefined' && module.exports) module.exports = V;
})(typeof window !== 'undefined' ? window : globalThis);
