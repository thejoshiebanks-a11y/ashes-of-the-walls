/* Ashes of the Walls — the unified menu: MAP · MISSIONS · INVENTORY · CHARACTER · RELATIONSHIPS · SYSTEM  (0.9.52 art pass).
   One full-screen HTML/CSS overlay built on first use. The world is frozen while it is open (the story's pause state) and resumes exactly where it was when it closes.
   Every figure is real: the map is drawn from the live district data, missions come from the quest log, the bag from items.js, the character from the profile you created, people and memories from relations.js, the options change the real settings.
   The backdrop is a blurred still of the game's own camera taken as the menu opens; portraits of people and thumbnails of memories are captured the same way (see capture). Where none exists a monogram is shown.
   Look: dark brown translucent panels with engraved gold frames, ivory serif text, hand-drawn icons and item pictures (uikit.js), a footer hint bar with real prompts. Nothing here is a mock-up: every button does what it says. */
(function (root) {
  'use strict';
  const S = root.STORY, GM = S.gmenu = {}; const doc = root.document; if (!doc) return;
  const UK = S.uikit || { ico: {}, i: () => '', item: () => '', ps: () => '', emblem: () => '', scene: () => '', CSS: '', GRAIN: 'none' };
  const TABS = [['map', 'Map'], ['missions', 'Missions'], ['inventory', 'Inventory'], ['character', 'Character'], ['relationships', 'Relationships'], ['system', 'System']];
  const h = (tag, p, ...kids) => { const e = doc.createElement(tag); if (p) for (const k in p) { if (k === 'text') e.textContent = p[k]; else if (k === 'class') e.className = p[k]; else if (k === 'html') e.innerHTML = p[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), p[k]); else if (p[k] != null && p[k] !== false) e.setAttribute(k, p[k] === true ? '' : p[k]); } for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : doc.createTextNode(c)); return e; };
  const ic = (k, cls) => h('span', { class: 'uk-i ' + (cls || ''), html: UK.ico[k] || '' });
  const cap = s => String(s).replace(/^./, x => x.toUpperCase());
  let el = null, body = null, bgEl = null, hintEl = null, primEl = null, tab = 'map', last = 'map', css = false, invCat = 'Consumables', selMission = null, mCat = 'Main', selInv = null, selPerson = null, panelX = null, bgUrl = '', primary = null, pendingFocus = null, sceneUrl = '';
  const API = () => S.sys || {};
  /* a framed panel with the engraved corner marks */
  const pn = (cls, ...kids) => { const e = h('div', { class: 'gm-pn uk-fr ' + (cls || '') }, kids); e.append(UK.corners ? UK.corners() : ''); return e; };
  const title = (t, extra) => h('div', { class: 'gm-ti' }, h('span', { text: t }), extra || null);

  /* ---------------------------------------------------------------- capture: faces, moments and the backdrop from the game's own camera ---------------------------------------------------------------- */
  const CAP = GM.capture = {
    ok: () => !!(root.__E && root.__E.canvas && S.debug && S.debug.G && S.debug.G.ready()),
    face(n, done) {
      try {
        if (!CAP.ok() || !n) return; const G = S.debug.G, cv = root.__E.canvas, W = cv.width, H = cv.height, gy = G.gh(n.x, n.z);
        const hy = (n.a && n.a._hy != null) ? n.a._hy : gy + (n.h || 1.6) * .93, top = G.project(n.x, hy + .17, n.z), bot = G.project(n.x, hy - .2, n.z);
        if (!top || !bot || !(top.cw > .2) || !(bot.cw > .2)) return;
        const px = c => ((c.cx / c.cw) * .5 + .5) * W, py = c => (1 - ((c.cy / c.cw) * .5 + .5)) * H, x = px(top), y = (py(top) + py(bot)) / 2, s = Math.abs(py(bot) - py(top)) * 1.1;
        if (!(s > 30) || s > H * 1.3 || x < s / 2 || x > W - s / 2 || y < s / 2 || y > H - s / 2) return;
        root.__shot = { rect: { x, y, s }, n: 224, cb: url => { if (url) done(url); } };
      } catch (e) { }
    },
    scene(done, w, hh) { try { if (!CAP.ok()) return; const W = root.__E.canvas.width, H = root.__E.canvas.height; root.__shot = { rect: { x: W / 2, y: H / 2, s: W }, n: w || 176, h: hh || Math.round((w || 176) * 9 / 16), cb: url => { if (url) done(url); } }; } catch (e) { } }
  };
  if (S.on) S.on('crowd:talk', d => {
    setTimeout(() => {
      try { const n = S.crowd && S.crowd.byId && S.crowd.byId(d.id), e = n && S.life && S.life.get(n.id); if (!e || e.pic) return; CAP.face(n, url => { e.pic = url; }); } catch (x) { }
    }, 1300);
  });
  const hookSnap = () => { if (S.life && !S.life.snap) S.life.snap = m => { CAP.scene(url => { m.img = url; const e = S.life.all().find(x => x.mem.indexOf(m) >= 0); if (e) e.mem.slice(0, -6).forEach(o => { delete o.img; }); }); }; };
  hookSnap();

  /* ---------------------------------------------------------------- styles ---------------------------------------------------------------- */
  const CSS = `
#sv-gm{--u:clamp(3.6px,1.55vh,9px);--g:#c9a45c;--g2:#e8c46a;--iv:#efe3c6;--dim:#a8987a;--pn:linear-gradient(rgba(38,27,17,.9),rgba(22,15,9,.93));position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;color:var(--iv);font-family:'Spectral',Georgia,serif;font-size:calc(2*var(--u));background:#120c07;-webkit-user-select:none;user-select:none;overflow:hidden;animation:gmIn .26s ease-out}
@keyframes gmIn{from{opacity:0;transform:scale(1.015)}to{opacity:1;transform:none}}@keyframes gmTab{from{opacity:0;transform:translateY(calc(1.2*var(--u)))}to{opacity:1;transform:none}}
#sv-gm[hidden]{display:none}#sv-gm *{box-sizing:border-box}#sv-gm button{font-family:inherit;color:inherit;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
@keyframes gm-envin{from{opacity:.0;transform:scale(1.07)}to{opacity:1;transform:scale(1.02)}}#sv-gm .gm-bg.env{animation:gm-envin .6s ease-out}#sv-gm .gm-bg{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 20%,#3a2a1a,#120c07 75%) center/cover no-repeat;filter:blur(calc(.07*var(--u))) saturate(.9) sepia(.14) contrast(1.08) brightness(1.08);transform:scale(1.02);z-index:0}
#sv-gm .gm-bgs{position:absolute;inset:0;z-index:0;background:linear-gradient(rgba(18,11,5,.34),rgba(18,11,5,.12) 45%,rgba(10,6,3,.62)),radial-gradient(95% 95% at 50% 50%,transparent 50%,rgba(0,0,0,.42));pointer-events:none}
#sv-gm .gm-gr{position:absolute;inset:0;z-index:0;background:var(--grain);opacity:.5;mix-blend-mode:overlay;pointer-events:none}
#sv-gm .gm-hd{position:relative;z-index:3;flex:0 0 auto;height:calc(10.4*var(--u));display:flex;align-items:stretch;padding:0 max(env(safe-area-inset-right),calc(1.6*var(--u))) 0 max(env(safe-area-inset-left),calc(1.6*var(--u)));background:linear-gradient(rgba(18,12,7,.94),rgba(24,16,9,.8));border-bottom:calc(.22*var(--u)) solid rgba(201,164,92,.7);box-shadow:0 calc(.4*var(--u)) calc(1.4*var(--u)) #000a}
#sv-gm .gm-hd::after{content:"";position:absolute;left:0;right:0;bottom:calc(-.8*var(--u));height:calc(.12*var(--u));background:linear-gradient(90deg,transparent,rgba(201,164,92,.5),transparent)}
#sv-gm .gm-logo{flex:0 0 auto;display:flex;align-items:center;gap:calc(1.2*var(--u));padding-right:calc(1.6*var(--u))}#sv-gm .gm-logo svg{height:calc(8.4*var(--u));width:auto;filter:drop-shadow(0 calc(.3*var(--u)) calc(.6*var(--u)) #000)}
#sv-gm .gm-logo b{font:600 calc(2.4*var(--u))/1.05 'Cinzel',serif;letter-spacing:.04em;color:#f2e4bc;text-align:center}#sv-gm .gm-logo b i{display:block;font:italic 500 calc(1.8*var(--u)) 'Spectral',serif;letter-spacing:0;opacity:.9}
#sv-gm .gm-tabs{flex:1 1 auto;display:flex;align-items:stretch;min-width:0;gap:0;position:relative}
#sv-gm .gm-lr{flex:0 0 auto;align-self:center;font:700 calc(1.8*var(--u)) system-ui,sans-serif;color:#efe3c6;background:#17110b;border:calc(.2*var(--u)) solid rgba(239,227,198,.75);border-radius:calc(.7*var(--u));padding:calc(.5*var(--u)) calc(1.1*var(--u));margin:0 calc(.8*var(--u));cursor:pointer;letter-spacing:.04em}
#sv-gm .gm-tab{position:relative;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(.4*var(--u));padding:calc(.6*var(--u)) calc(.4*var(--u));border:0;border-left:calc(.12*var(--u)) solid rgba(201,164,92,.18);background:transparent;color:#cdbf9f;font:500 calc(2*var(--u)) 'Spectral',serif;cursor:pointer;transition:color .18s,background .18s}
#sv-gm .gm-tab .uk-i{width:calc(3.8*var(--u));height:calc(3.8*var(--u));color:#b9a982;transition:color .18s,transform .18s}
#sv-gm .gm-tab.on{color:#fff3cf;background:radial-gradient(90% 100% at 50% 0%,rgba(232,196,106,.5),rgba(201,164,92,.16) 60%,rgba(201,164,92,.05));box-shadow:inset 0 0 0 calc(.2*var(--u)) rgba(232,196,106,.85),0 0 calc(2*var(--u)) rgba(232,196,106,.35)}
#sv-gm .gm-tab.on .uk-i{color:#ffd77a;transform:scale(1.08);filter:drop-shadow(0 0 calc(.6*var(--u)) rgba(255,200,90,.8))}
#sv-gm .gm-tab.on::after{content:"";position:absolute;bottom:calc(-.9*var(--u));left:50%;width:calc(1.4*var(--u));height:calc(1.4*var(--u));background:#ffd77a;transform:translateX(-50%) rotate(45deg);box-shadow:0 0 calc(1*var(--u)) #ffb840}
#sv-gm .gm-coins{flex:0 0 auto;align-self:center;display:flex;align-items:center;gap:calc(1*var(--u));padding:calc(.7*var(--u)) calc(1.8*var(--u));margin-left:calc(.8*var(--u));background:linear-gradient(90deg,rgba(0,0,0,.2),rgba(0,0,0,.55));border-radius:calc(3*var(--u)) 0 0 calc(3*var(--u));font:600 calc(2.5*var(--u)) 'Cinzel',serif;letter-spacing:.04em}#sv-gm .gm-coins .uk-i{width:calc(3.6*var(--u));height:calc(3.6*var(--u))}
#sv-gm .gm-x{flex:0 0 auto;align-self:center;width:calc(5.2*var(--u));height:calc(5.2*var(--u));margin-left:calc(.8*var(--u));border-radius:50%;border:calc(.2*var(--u)) solid rgba(201,164,92,.8);background:#17110b;color:var(--iv);display:grid;place-items:center;cursor:pointer;padding:0}#sv-gm .gm-x .uk-i{width:calc(2.6*var(--u));height:calc(2.6*var(--u))}
#sv-gm .gm-bd{position:relative;z-index:2;flex:1 1 auto;min-height:0;display:flex;gap:calc(1.6*var(--u));padding:calc(1.6*var(--u)) max(env(safe-area-inset-right),calc(2.2*var(--u))) calc(1.2*var(--u)) max(env(safe-area-inset-left),calc(2.2*var(--u)));animation:gmTab .24s ease-out}
#sv-gm .gm-ft{position:relative;z-index:3;flex:0 0 auto;height:calc(5.8*var(--u));display:flex;align-items:center;gap:calc(1.6*var(--u));padding:0 max(env(safe-area-inset-right),calc(2.2*var(--u))) max(env(safe-area-inset-bottom),0px) max(env(safe-area-inset-left),calc(1.6*var(--u)));background:linear-gradient(rgba(14,9,5,.85),rgba(10,6,3,.96));border-top:calc(.2*var(--u)) solid rgba(201,164,92,.6)}
#sv-gm .gm-ft svg.em{height:calc(4.6*var(--u));width:auto;flex:0 0 auto}#sv-gm .gm-hint{flex:1 1 auto;min-width:0;font:italic 400 calc(2*var(--u)) 'Spectral',serif;color:#d9cdb0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sv-gm .gm-pr{flex:0 0 auto;display:flex;align-items:center;gap:calc(.8*var(--u));font:500 calc(2*var(--u)) 'Spectral',serif;color:#e7dcc0;background:none;border:0;padding:calc(.4*var(--u)) calc(.8*var(--u));cursor:default}button.gm-pr{cursor:pointer}button.gm-pr[disabled]{opacity:.4}
#sv-gm .gm-pr .uk-ps{width:calc(3.4*var(--u));height:calc(3.4*var(--u))}#sv-gm .gm-pr .dp{width:calc(3.4*var(--u));height:calc(3.4*var(--u));color:#e7dcc0}#sv-gm .gm-pr .dp svg{width:100%;height:100%}
/* panels */
#sv-gm .gm-pn{background:var(--pn);border-radius:calc(.5*var(--u));padding:calc(1.4*var(--u)) calc(1.8*var(--u));min-width:0;font-size:calc(2*var(--u));line-height:1.3}
#sv-gm .gm-pn::before,#sv-gm .gm-pn::after,#sv-gm .gm-pn>.uk-c1,#sv-gm .gm-pn>.uk-c2{width:calc(2.4*var(--u));height:calc(2.4*var(--u))}
#sv-gm .gm-pn.gr::selection{background:none}
#sv-gm .gm-col{display:flex;flex-direction:column;gap:calc(1.2*var(--u));min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(201,164,92,.55) transparent}#sv-gm .gm-col>*{flex-shrink:0}#sv-gm .gm-col:not(.gm-pn){padding:calc(.4*var(--u)) calc(.6*var(--u)) calc(.4*var(--u)) calc(.4*var(--u))}
#sv-gm .gm-col::-webkit-scrollbar{width:calc(.7*var(--u))}#sv-gm .gm-col::-webkit-scrollbar-thumb{background:rgba(201,164,92,.55);border-radius:calc(.4*var(--u))}
#sv-gm .gm-ti{display:flex;align-items:center;justify-content:space-between;font:600 calc(2.2*var(--u)) 'Cinzel',serif;letter-spacing:.06em;color:var(--g2);text-transform:uppercase;padding-bottom:calc(.8*var(--u));margin-bottom:calc(1*var(--u));border-bottom:calc(.15*var(--u)) solid rgba(201,164,92,.5);position:relative}
#sv-gm .gm-ti::after{content:"";position:absolute;left:0;bottom:calc(-.45*var(--u));width:calc(.7*var(--u));height:calc(.7*var(--u));background:var(--g);transform:rotate(45deg)}
#sv-gm h2{font:600 calc(3.6*var(--u))/1.1 'Cinzel',serif;letter-spacing:.03em;color:#f5e8c4;margin:0}#sv-gm p{margin:calc(.5*var(--u)) 0;font-size:calc(2*var(--u));line-height:1.35}#sv-gm .dim{color:var(--dim)}#sv-gm .it{font-style:italic}
#sv-gm .gm-btn{display:flex;align-items:center;justify-content:center;gap:calc(.9*var(--u));font:600 calc(2*var(--u)) 'Spectral',serif;letter-spacing:.03em;color:var(--iv);background:linear-gradient(#3b2d1d,#21170e);border:calc(.18*var(--u)) solid rgba(201,164,92,.75);border-radius:calc(.5*var(--u));padding:calc(1*var(--u)) calc(1.8*var(--u));cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.12);transition:filter .15s,transform .1s}
#sv-gm .gm-btn:active{transform:scale(.97)}#sv-gm .gm-btn.pri{background:linear-gradient(#e8c870,#a98534);color:#22170a;border-color:#f4dea2;font-weight:700}#sv-gm .gm-btn[disabled],#sv-gm .gm-btn.off{opacity:.45;pointer-events:none}#sv-gm .gm-btn .uk-i{width:calc(2.6*var(--u));height:calc(2.6*var(--u))}
#sv-gm .gm-chips{display:flex;flex-wrap:wrap;gap:calc(.9*var(--u))}#sv-gm .gm-chip{display:inline-flex;align-items:center;justify-content:center;gap:calc(.7*var(--u));font:500 calc(2*var(--u)) 'Spectral',serif;padding:calc(.7*var(--u)) calc(1.8*var(--u));border-radius:calc(3*var(--u));border:calc(.18*var(--u)) solid rgba(201,164,92,.55);background:rgba(10,6,3,.55);color:#d8ccb0;cursor:pointer;transition:background .15s}
#sv-gm .gm-chip.on{background:linear-gradient(#f0cf7c,#c49a3c);color:#22170a;border-color:#f6e2a8;font-weight:700;box-shadow:0 0 calc(1.2*var(--u)) rgba(232,196,106,.45)}
#sv-gm .gm-bar{position:relative;height:calc(1.5*var(--u));border-radius:calc(1*var(--u));background:rgba(0,0,0,.55);border:calc(.14*var(--u)) solid rgba(201,164,92,.45);overflow:hidden}#sv-gm .gm-bar b{display:block;height:100%;background:linear-gradient(#f6dc8a,#c49a3c);transition:width .4s ease}
#sv-gm .gm-bar.hp b{background:linear-gradient(#ee7a64,#b02c22)}#sv-gm .gm-bar.sp b{background:linear-gradient(#f2d36e,#c28f1c)}#sv-gm .gm-bar.aff b{background:linear-gradient(#e88aa0,#b4566a)}
#sv-gm .gm-seal{display:grid;place-items:center;border-radius:50%;background:#2a1e12 center/cover no-repeat;color:var(--g2);font:700 calc(2.8*var(--u)) 'Cinzel',serif;border:calc(.3*var(--u)) solid var(--g);box-shadow:0 0 0 calc(.2*var(--u)) #120c07,0 calc(.5*var(--u)) calc(1.2*var(--u)) #000a;flex:0 0 auto}
#sv-gm .gm-tag{display:inline-block;font:700 calc(1.7*var(--u)) 'Cinzel',serif;letter-spacing:.1em;padding:calc(.3*var(--u)) calc(1.4*var(--u));clip-path:polygon(6% 0,94% 0,100% 50%,94% 100%,6% 100%,0 50%);background:linear-gradient(#e8c870,#a98534);color:#22170a}#sv-gm .gm-tag.side{background:linear-gradient(#8fcf7a,#4d8a3a);color:#0d1a08}#sv-gm .gm-tag.done{background:linear-gradient(#cfc7b2,#8a8372);color:#1c1810}
/* map */
#sv-gm .gm-map{position:relative;flex:1 1 auto;min-width:0;border:calc(.2*var(--u)) solid rgba(201,164,92,.7);box-shadow:inset 0 0 calc(3*var(--u)) rgba(0,0,0,.6),0 calc(.5*var(--u)) calc(1.4*var(--u)) #000a;overflow:hidden;background:#3a2c1c}#sv-gm .gm-map canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#sv-gm .gm-comp{position:absolute;left:calc(1.2*var(--u));top:calc(1*var(--u));width:calc(10*var(--u));height:calc(10*var(--u));pointer-events:none;filter:drop-shadow(0 calc(.2*var(--u)) calc(.4*var(--u)) rgba(0,0,0,.6))}
#sv-gm .gm-zoom{position:absolute;left:calc(1.2*var(--u));bottom:calc(1.2*var(--u));display:flex;flex-direction:column;gap:calc(.7*var(--u))}#sv-gm .gm-zoom .gm-btn{width:calc(5*var(--u));height:calc(5*var(--u));padding:0}
#sv-gm .gm-info{flex:0 0 calc(31*var(--u));overflow-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(201,164,92,.55) transparent}
#sv-gm .gm-pic{position:relative;height:calc(13*var(--u));border:calc(.18*var(--u)) solid rgba(201,164,92,.7);background:#2a1e12 center/cover no-repeat;overflow:hidden;margin-bottom:calc(1*var(--u))}#sv-gm .gm-pic svg{position:absolute;inset:0;width:100%;height:100%}
#sv-gm .gm-sub{font:600 calc(2.2*var(--u)) 'Cinzel',serif;letter-spacing:.1em;color:var(--g2);margin:calc(1.2*var(--u)) 0 calc(.6*var(--u));padding-top:calc(.8*var(--u));border-top:calc(.14*var(--u)) solid rgba(201,164,92,.4);text-transform:uppercase}
#sv-gm .gm-ob{display:flex;align-items:center;gap:calc(1*var(--u));width:100%;text-align:left;background:none;border:0;padding:calc(.7*var(--u)) 0;font-size:calc(2*var(--u));line-height:1.25;color:var(--iv);cursor:pointer}
#sv-gm .gm-dm{flex:0 0 calc(2.4*var(--u));width:calc(2.4*var(--u));height:calc(2.4*var(--u));transform:rotate(45deg);border:calc(.25*var(--u)) solid #1a1209;background:#e8b84e}#sv-gm .gm-dm.side{background:#7fc06a}#sv-gm .gm-dm.ppl{border-radius:50%;transform:none;background:#8fb2cc}#sv-gm .gm-dm.you{transform:none;background:#fff6d8;clip-path:polygon(50% 0,100% 100%,50% 75%,0 100%);border:0}
/* missions */
#sv-gm .gm-ml{flex:0 0 36%;display:flex;flex-direction:column;gap:calc(1*var(--u));min-height:0}
#sv-gm .gm-cats{display:flex;align-items:center;gap:calc(.5*var(--u));flex:0 0 auto}#sv-gm .gm-cat{flex:1 1 0;font:600 calc(2*var(--u)) 'Cinzel',serif;letter-spacing:.06em;color:#bfb08c;background:rgba(12,8,4,.55);border:calc(.15*var(--u)) solid rgba(201,164,92,.3);padding:calc(.8*var(--u)) calc(.4*var(--u));cursor:pointer;clip-path:polygon(7% 0,93% 0,100% 50%,93% 100%,7% 100%,0 50%);transition:all .15s}
#sv-gm .gm-cat.on{background:linear-gradient(#f0cf7c,#b98c34);color:#22170a;border-color:#f6e2a8}
#sv-gm .gm-mc{position:relative;display:flex;align-items:stretch;gap:calc(1.2*var(--u));width:100%;text-align:left;padding:calc(.7*var(--u));border:calc(.18*var(--u)) solid rgba(201,164,92,.35);background:var(--pn);cursor:pointer;flex:0 0 auto;transition:all .16s}
#sv-gm .gm-mc.on{border-color:#f0cf7c;box-shadow:0 0 calc(1.6*var(--u)) rgba(232,196,106,.5),inset 0 0 calc(1.4*var(--u)) rgba(232,196,106,.18)}#sv-gm .gm-mc.on::after{content:"";position:absolute;right:calc(1*var(--u));top:50%;width:calc(1.4*var(--u));height:calc(1.4*var(--u));border-top:calc(.4*var(--u)) solid #f0cf7c;border-right:calc(.4*var(--u)) solid #f0cf7c;transform:translateY(-50%) rotate(45deg)}
#sv-gm .gm-mc .th{flex:0 0 calc(13*var(--u));height:calc(8.4*var(--u));position:relative;overflow:hidden;border:calc(.14*var(--u)) solid rgba(201,164,92,.5)}#sv-gm .gm-mc .th svg{position:absolute;inset:0;width:100%;height:100%}
#sv-gm .gm-mc .tx{flex:1;min-width:0;padding-right:calc(2*var(--u));display:flex;flex-direction:column;justify-content:center;gap:calc(.3*var(--u))}#sv-gm .gm-mc b{font:600 calc(2.2*var(--u)) 'Cinzel',serif;line-height:1.15;color:#f5e8c4}#sv-gm .gm-mc small{font-size:calc(1.8*var(--u));color:#cdbf9f;line-height:1.2}
#sv-gm .gm-mc.lk{opacity:.75;cursor:default}#sv-gm .gm-mc.lk .uk-i{color:#d9cdb0;width:calc(2.6*var(--u));height:calc(2.6*var(--u))}
#sv-gm .gm-md{flex:1 1 auto;min-width:0}#sv-gm .gm-md .ban{position:relative;height:calc(12*var(--u));border:calc(.18*var(--u)) solid rgba(201,164,92,.6);overflow:hidden;margin:calc(1*var(--u)) 0}#sv-gm .gm-md .ban svg{position:absolute;inset:0;width:100%;height:100%}
#sv-gm ul.gm-obj{list-style:none;margin:0;padding:0}#sv-gm ul.gm-obj li{display:flex;align-items:center;gap:calc(1.2*var(--u));font-size:calc(2.1*var(--u));line-height:1.25;margin:calc(.9*var(--u)) 0}
#sv-gm .gm-ck{flex:0 0 calc(2.8*var(--u));width:calc(2.8*var(--u));height:calc(2.8*var(--u));border:calc(.22*var(--u)) solid var(--g);background:rgba(0,0,0,.4);display:grid;place-items:center;color:#22170a}#sv-gm li.done .gm-ck{background:var(--g2)}#sv-gm .gm-ck .uk-i{width:calc(2.2*var(--u));height:calc(2.2*var(--u))}#sv-gm li.done span.t{color:#9c917a}
#sv-gm .gm-now{margin-left:auto;color:var(--g2);font-weight:600;white-space:nowrap}
#sv-gm .gm-rw{display:flex;align-items:center;flex-wrap:wrap;gap:calc(2.4*var(--u))}#sv-gm .gm-rw span{display:flex;align-items:center;gap:calc(.9*var(--u));font:600 calc(2.4*var(--u)) 'Cinzel',serif}#sv-gm .gm-rw .uk-i{width:calc(3.6*var(--u));height:calc(3.6*var(--u))}
/* inventory */
#sv-gm .gm-ic{display:flex;gap:calc(1*var(--u));flex:0 0 auto;margin-bottom:calc(1*var(--u));flex-wrap:wrap}#sv-gm .gm-ic .gm-chip{border-radius:calc(.5*var(--u));clip-path:polygon(4% 0,96% 0,100% 50%,96% 100%,4% 100%,0 50%);padding:calc(.6*var(--u)) calc(1.4*var(--u));font-size:calc(1.8*var(--u))}#sv-gm .gm-ic .uk-i{width:calc(2.6*var(--u));height:calc(2.6*var(--u))}
#sv-gm .gm-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(1*var(--u));align-content:start}
#sv-gm .gm-slot{position:relative;aspect-ratio:1/1;padding:calc(.8*var(--u));border:calc(.18*var(--u)) solid rgba(201,164,92,.28);background:linear-gradient(rgba(44,32,21,.95),rgba(20,14,9,.97));cursor:pointer;display:grid;place-items:center;transition:all .15s}
#sv-gm .gm-slot img.uk-ph{width:92%;height:92%;object-fit:contain;filter:drop-shadow(0 calc(.3*var(--u)) calc(.5*var(--u)) rgba(0,0,0,.6))}#sv-gm .gm-itm .art img.uk-ph{width:100%;max-height:calc(30*var(--u));object-fit:contain;filter:drop-shadow(0 calc(.8*var(--u)) calc(1.2*var(--u)) rgba(0,0,0,.7))}#sv-gm .gm-slot svg{width:82%;height:82%;display:block;filter:drop-shadow(0 calc(.3*var(--u)) calc(.5*var(--u)) rgba(0,0,0,.6))}#sv-gm .gm-slot.on{border-color:#f0cf7c;box-shadow:0 0 calc(1.8*var(--u)) rgba(232,196,106,.7),inset 0 0 calc(1.2*var(--u)) rgba(232,196,106,.25);transform:scale(1.03)}#sv-gm .gm-slot.emp{opacity:.35;cursor:default}
#sv-gm .gm-slot .n{position:absolute;right:calc(.7*var(--u));bottom:calc(.3*var(--u));font:700 calc(2.2*var(--u)) 'Cinzel',serif;color:#fff1c8;text-shadow:0 1px 2px #000,0 0 calc(.6*var(--u)) #000}
#sv-gm .gm-itm{flex:1 1 auto;min-width:0;display:flex;gap:calc(1.6*var(--u))}#sv-gm .gm-itm .tx{flex:1;min-width:0}#sv-gm .gm-itm .art{flex:0 0 38%;display:grid;place-items:center}#sv-gm .gm-itm .art svg{width:100%;max-height:calc(26*var(--u));filter:drop-shadow(0 calc(.8*var(--u)) calc(1.2*var(--u)) rgba(0,0,0,.7))}
#sv-gm .gm-rule{height:calc(.14*var(--u));background:linear-gradient(90deg,rgba(201,164,92,.7),transparent);margin:calc(1.2*var(--u)) 0;position:relative}
#sv-gm .gm-fx{display:flex;align-items:center;gap:calc(1*var(--u));font-size:calc(2.1*var(--u));margin:calc(.5*var(--u)) 0}#sv-gm .gm-fx .uk-i{width:calc(3*var(--u));height:calc(3*var(--u))}
/* character */
#sv-gm .gm-cl{flex:0 0 40%;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0}
#sv-gm .gm-frame{position:relative;width:min(100%,calc(33*var(--u)));aspect-ratio:3/4;max-height:100%;border:calc(.3*var(--u)) solid var(--g);border-radius:50% 50% calc(.6*var(--u)) calc(.6*var(--u))/32% 32% calc(.6*var(--u)) calc(.6*var(--u));background:#2a1e12 center/cover no-repeat;box-shadow:inset 0 0 calc(4*var(--u)) rgba(0,0,0,.65),0 0 calc(3*var(--u)) rgba(232,196,106,.25),0 calc(1*var(--u)) calc(2*var(--u)) #000b;overflow:hidden;display:grid;place-items:center;font:700 calc(14*var(--u)) 'Cinzel',serif;color:rgba(232,196,106,.55)}
#sv-gm .gm-lvl{display:inline-block;font:700 calc(2.2*var(--u)) 'Cinzel',serif;letter-spacing:.06em;color:#22170a;background:linear-gradient(#f0cf7c,#b98c34);padding:calc(.4*var(--u)) calc(2*var(--u));clip-path:polygon(6% 0,94% 0,100% 50%,94% 100%,6% 100%,0 50%)}
#sv-gm .gm-pf{display:grid;grid-template-columns:calc(3.4*var(--u)) calc(15*var(--u)) 1fr;gap:calc(1*var(--u));align-items:center;margin:calc(.9*var(--u)) 0;font-size:calc(2.1*var(--u))}#sv-gm .gm-pf .uk-i{color:var(--g2);width:calc(3*var(--u));height:calc(3*var(--u))}#sv-gm .gm-pf em{font-style:normal;color:#cdbf9f}#sv-gm .gm-pf b{font-weight:500;color:#fff3d6}
#sv-gm .gm-sr{display:grid;grid-template-columns:calc(3.4*var(--u)) calc(11*var(--u)) 1fr calc(8*var(--u));gap:calc(1*var(--u));align-items:center;margin:calc(1*var(--u)) 0;font-size:calc(2.1*var(--u))}#sv-gm .gm-sr .uk-i{color:var(--g2);width:calc(3*var(--u));height:calc(3*var(--u))}#sv-gm .gm-sr>b{text-align:right;font:600 calc(2.2*var(--u)) 'Cinzel',serif}#sv-gm .gm-sr.aff .uk-i{color:#e88aa0}#sv-gm .gm-sr.lock{opacity:.5}
/* relationships */
#sv-gm .gm-rl{flex:0 0 29%;display:flex;flex-direction:column;min-height:0}#sv-gm .gm-rl .gm-col{gap:calc(.9*var(--u))}
#sv-gm .gm-pr1{display:flex;align-items:center;gap:calc(1.2*var(--u));width:100%;text-align:left;padding:calc(.6*var(--u)) calc(1.2*var(--u)) calc(.6*var(--u)) calc(.6*var(--u));border:calc(.18*var(--u)) solid rgba(201,164,92,.3);background:linear-gradient(rgba(44,32,21,.95),rgba(24,17,11,.97));cursor:pointer;flex:0 0 auto;transition:all .15s}
#sv-gm .gm-pr1.on{border-color:#f0cf7c;box-shadow:0 0 calc(1.6*var(--u)) rgba(232,196,106,.55),inset 0 0 calc(1.4*var(--u)) rgba(232,196,106,.2)}#sv-gm .gm-pr1 .gm-seal{width:calc(7.4*var(--u));height:calc(7.4*var(--u));border-radius:calc(.5*var(--u))}#sv-gm .gm-pr1 b{display:block;font:600 calc(2.2*var(--u)) 'Cinzel',serif;color:#f5e8c4;line-height:1.1}#sv-gm .gm-pr1 small{display:flex;align-items:center;gap:calc(.6*var(--u));font-size:calc(1.8*var(--u));color:#cdbf9f;margin-top:calc(.3*var(--u))}#sv-gm .gm-pr1 small .uk-i{width:calc(2*var(--u));height:calc(2*var(--u));color:var(--g2)}
#sv-gm .gm-rc{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:calc(1.2*var(--u));overflow-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(201,164,92,.55) transparent;padding-right:calc(.4*var(--u))}
#sv-gm .gm-hero{display:flex;gap:calc(1.8*var(--u));align-items:center}#sv-gm .gm-hero .gm-big{flex:0 0 calc(22*var(--u));height:calc(28*var(--u));border:calc(.3*var(--u)) solid var(--g);background:#2a1e12 center/cover no-repeat;box-shadow:inset 0 0 calc(3*var(--u)) rgba(0,0,0,.6),0 0 calc(2.4*var(--u)) rgba(232,196,106,.25);display:grid;place-items:center;font:700 calc(9*var(--u)) 'Cinzel',serif;color:rgba(232,196,106,.55);border-radius:calc(.8*var(--u))}
#sv-gm .gm-two{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.2*var(--u))}
#sv-gm .gm-mem{display:flex;gap:calc(1*var(--u));overflow-x:auto;padding-bottom:calc(.6*var(--u));scrollbar-width:thin}#sv-gm .gm-m{flex:0 0 calc(21*var(--u));border:calc(.15*var(--u)) solid rgba(201,164,92,.4);background:rgba(0,0,0,.3);overflow:hidden}
#sv-gm .gm-m .im{height:calc(10.5*var(--u));background:#1a130c center/cover no-repeat;display:grid;place-items:center;color:#7d745f}#sv-gm .gm-m .tx{padding:calc(.6*var(--u)) calc(.9*var(--u))}#sv-gm .gm-m .tx div{font-size:calc(1.8*var(--u));line-height:1.2}#sv-gm .gm-m .tx small{font-size:calc(1.6*var(--u));color:#9c917a}
#sv-gm .gm-ro{flex:0 0 calc(31*var(--u));display:flex;flex-direction:column;min-height:0}#sv-gm .gm-ro .gm-col{gap:calc(.9*var(--u))}
#sv-gm .gm-act{position:relative;display:flex;align-items:center;gap:calc(1.4*var(--u));width:100%;text-align:left;padding:calc(1*var(--u)) calc(1.4*var(--u));border:calc(.18*var(--u)) solid rgba(201,164,92,.5);background:linear-gradient(rgba(214,196,150,.2),rgba(120,98,62,.2)),var(--pn);cursor:pointer;flex:0 0 auto;transition:all .15s;color:var(--iv)}
#sv-gm .gm-act:first-child,#sv-gm .gm-act.on{border-color:#f0cf7c;box-shadow:0 0 calc(1.4*var(--u)) rgba(232,196,106,.4)}#sv-gm .gm-act .uk-i{width:calc(4*var(--u));height:calc(4*var(--u));color:#f0d891}#sv-gm .gm-act b{display:block;font:600 calc(2.3*var(--u)) 'Cinzel',serif;color:#f5e8c4}#sv-gm .gm-act small{display:block;font-size:calc(1.8*var(--u));color:#cdbf9f;line-height:1.2}#sv-gm .gm-act.off{opacity:.5;pointer-events:none}
#sv-gm .gm-track{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(.6*var(--u));margin-top:calc(.8*var(--u))}#sv-gm .gm-track div{font:600 calc(1.7*var(--u)) 'Cinzel',serif;text-align:center;padding:calc(.7*var(--u)) calc(.3*var(--u));border:calc(.15*var(--u)) solid rgba(255,255,255,.18);color:#8f866f;line-height:1.15}#sv-gm .gm-track div.on{background:#b4566a;color:#fff;border-color:#e88aa0}#sv-gm .gm-track div.nx{border-color:#e88aa088;color:#e8b2c0}
#sv-gm .gm-says{position:absolute;left:50%;bottom:calc(1.6*var(--u));transform:translateX(-50%);width:min(80vw,calc(70*var(--u)));z-index:6;animation:gmTab .2s ease-out}#sv-gm .gm-says .nm{font:600 calc(2.2*var(--u)) 'Cinzel',serif;color:var(--g2);letter-spacing:.1em;margin-bottom:calc(.6*var(--u))}
/* system */
#sv-gm .gm-sn{flex:0 0 calc(27*var(--u));display:flex;flex-direction:column;gap:calc(.8*var(--u))}#sv-gm .gm-nv{display:flex;align-items:center;gap:calc(1.4*var(--u));width:100%;text-align:left;padding:calc(1.3*var(--u)) calc(1.6*var(--u));border:calc(.15*var(--u)) solid rgba(201,164,92,.25);background:linear-gradient(rgba(34,24,15,.9),rgba(18,12,7,.92));font:500 calc(2.2*var(--u)) 'Spectral',serif;color:#e7dcc0;cursor:pointer;transition:all .15s}
#sv-gm .gm-nv .uk-i{width:calc(3.4*var(--u));height:calc(3.4*var(--u));color:#bfae86}#sv-gm .gm-nv.on{background:linear-gradient(90deg,#e8c870,#a98534);color:#22170a;font-weight:700;clip-path:polygon(0 0,94% 0,100% 50%,94% 100%,0 100%);border-color:#f4dea2}#sv-gm .gm-nv.on .uk-i{color:#22170a}
#sv-gm .gm-sy{flex:1 1 auto;min-width:0;display:grid;grid-template-columns:1fr 1fr;gap:calc(1.4*var(--u));align-content:start}#sv-gm .gm-sy .full{grid-column:1/-1}
#sv-gm .gm-set{display:flex;align-items:center;gap:calc(1.2*var(--u));margin:calc(1.1*var(--u)) 0;font-size:calc(2.1*var(--u))}#sv-gm .gm-set>.uk-i{width:calc(3.2*var(--u));height:calc(3.2*var(--u));color:#d3c7a8}#sv-gm .gm-set>span.lb{flex:0 0 calc(18*var(--u))}#sv-gm .gm-set .gm-chips{margin-left:auto;gap:calc(.7*var(--u))}#sv-gm .gm-set .gm-chip{padding:calc(.5*var(--u)) calc(1.5*var(--u));font-size:calc(1.9*var(--u))}
#sv-gm .gm-set input[type=range]{flex:1 1 auto;min-width:0;height:calc(3*var(--u));-webkit-appearance:none;appearance:none;background:transparent}
#sv-gm .gm-set input[type=range]::-webkit-slider-runnable-track{height:calc(1.3*var(--u));border-radius:calc(1*var(--u));background:linear-gradient(90deg,#d8b050 var(--p,50%),rgba(0,0,0,.6) var(--p,50%));border:calc(.14*var(--u)) solid rgba(201,164,92,.5)}
#sv-gm .gm-set input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:calc(2.8*var(--u));height:calc(2.8*var(--u));border-radius:50%;margin-top:calc(-.75*var(--u));background:radial-gradient(circle at 35% 30%,#fff7da,#c9a45c);border:calc(.2*var(--u)) solid #5e4716}
#sv-gm .gm-set input[type=range]::-moz-range-track{height:calc(1.3*var(--u));border-radius:calc(1*var(--u));background:rgba(0,0,0,.6)}#sv-gm .gm-set input[type=range]::-moz-range-progress{height:calc(1.3*var(--u));border-radius:calc(1*var(--u));background:#d8b050}#sv-gm .gm-set input[type=range]::-moz-range-thumb{width:calc(2.8*var(--u));height:calc(2.8*var(--u));border-radius:50%;background:#e8c870;border:calc(.2*var(--u)) solid #5e4716}
#sv-gm .gm-set .v{flex:0 0 calc(5*var(--u));text-align:right;font:600 calc(2.1*var(--u)) 'Cinzel',serif}
#sv-gm .gm-3{display:flex;flex-wrap:wrap;gap:calc(1*var(--u))}
/* 0.9.55 supplied art: framed panels, ornamented slots, tilt view */
#sv-gm .gm-pn.uk-fr{border:solid transparent;border-width:calc(1.9*var(--u));border-image:url(assets/ui/kit/frame.webp) 46 fill/calc(2.9*var(--u)) stretch;border-radius:0;background:linear-gradient(rgba(12,8,5,.72),rgba(8,5,3,.82)),url(assets/ui/kit/leather.jpg) center/cover;background-clip:padding-box;box-shadow:0 .5em 1.6em rgba(0,0,0,.6);padding:calc(.9*var(--u)) calc(1.1*var(--u))}
#sv-gm .gm-pn.uk-fr::before,#sv-gm .gm-pn.uk-fr::after,#sv-gm .gm-pn>.uk-c1,#sv-gm .gm-pn>.uk-c2{display:none}
#sv-gm .gm-slot{border:solid transparent;border-width:calc(.7*var(--u));border-image:url(assets/ui/kit/slot.webp) 36 fill/calc(2.3*var(--u)) stretch;background:none;padding:calc(.9*var(--u))}
#sv-gm .gm-slot.on{filter:brightness(1.22) saturate(1.1);box-shadow:0 0 calc(2*var(--u)) rgba(255,190,80,.6);transform:scale(1.04);border-color:transparent}
#sv-gm .gm-slot.emp{opacity:.55}
#sv-gm .gm-slot img.uk-ph{width:88%;height:88%}
#sv-gm .gm-itm .art{padding-top:calc(2.4*var(--u));perspective:calc(90*var(--u));position:relative;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}#sv-gm .gm-itm .art.drag{cursor:grabbing}
#sv-gm .gm-itm .art .spin{width:100%;display:grid;place-items:center;transform-style:preserve-3d;will-change:transform}
#sv-gm .gm-itm .art .spin>img,#sv-gm .gm-itm .art .spin>svg{backface-visibility:visible;-webkit-backface-visibility:visible}
#sv-gm .gm-itm .art .shd{position:absolute;left:18%;right:18%;bottom:calc(-.6*var(--u));height:calc(2.4*var(--u));border-radius:50%;background:radial-gradient(rgba(0,0,0,.6),transparent 70%);pointer-events:none}
#sv-gm .gm-itm .art .tip{position:absolute;left:0;right:0;top:0;text-align:center;font:italic 400 calc(1.6*var(--u)) 'Spectral',serif;color:rgba(235,222,190,.7);pointer-events:none}
@media (orientation:portrait){#sv-gm .gm-bd{flex-direction:column;overflow-y:auto}#sv-gm .gm-info,#sv-gm .gm-ml,#sv-gm .gm-rl,#sv-gm .gm-ro,#sv-gm .gm-sn,#sv-gm .gm-cl{flex:0 0 auto}#sv-gm .gm-map{min-height:55vh}#sv-gm .gm-sy{grid-template-columns:1fr}#sv-gm .gm-logo b{display:none}#sv-gm .gm-tab span.t{display:none}}`;

  /* ---------------------------------------------------------------- helpers over the real story data ---------------------------------------------------------------- */
  const pointById = id => (S.world && S.world.points().find(p => p.id === id)) || null;
  const charName = p => { try { if (!p || !p.char) return ''; if (p.char === 'anchor') return S.speaker('anchor').name; return (S.data.characters[p.char] || {}).name || ''; } catch (e) { return ''; } };
  const placeName = p => { try { const q = S.world.pos(p), pl = (S.data.world.places || []).map(w => ({ w, d: Math.hypot(w.x - q.x, w.z - q.z) })).sort((a, b) => a.d - b.d)[0]; return pl && pl.d < 80 ? pl.w.name : ''; } catch (e) { return ''; } };
  const labelOf = p => p ? (p.label || (charName(p) ? charName(p) + (placeName(p) ? ' · ' + placeName(p) : '') : placeName(p)) || 'Destination') : '';
  const dayNow = () => (S.state && S.state.day) || 1;
  const mkFocus = p => { try { const q = S.world.pos(p); return { x: q.x, z: q.z, name: labelOf(p) }; } catch (e) { return null; } };
  const pic = (e, cls) => h('span', { class: 'gm-seal ' + (cls || ''), style: e.pic ? 'background-image:url("' + e.pic + '")' : '', text: e.pic ? '' : (e.first || e.name || '?')[0] });

  /* ---------------------------------------------------------------- tabs ---------------------------------------------------------------- */
  function mapTab(c) {
    const host = h('div', { class: 'gm-map' }), t = S.quests.tracked(), Q = S.quests;
    const act = Q.active().map(id => { const o = Q.current(id), p = o && o.marker && pointById(o.marker); return p ? { id, def: Q.def(id), o, p } : null; }).filter(Boolean);
    const comp = h('div', { class: 'gm-comp', html: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="rgba(22,15,9,.75)" stroke="#e0b960" stroke-width="2"/><circle cx="50" cy="50" r="22" fill="none" stroke="#c9a45c" stroke-width=".8"/><path d="M50 14 56 50 50 86 44 50z" fill="#e8d9ae" stroke="#1a1209" stroke-width="1"/><path d="M14 50 50 44 86 50 50 56z" fill="#9a8a62" stroke="#1a1209" stroke-width="1"/><path d="M50 14 56 50 50 50z" fill="#c9503a"/><g font-family="Cinzel,serif" font-weight="700" font-size="12" fill="#f2e4bc" text-anchor="middle"><text x="50" y="11">N</text><text x="50" y="98">S</text><text x="7" y="54">W</text><text x="93" y="54">E</text></g></svg>' });
    const zoom = h('div', { class: 'gm-zoom' }, h('button', { type: 'button', class: 'gm-btn', 'aria-label': 'Zoom in', onclick: () => S.map.zoom(1.35) }, ic('plus')), h('button', { type: 'button', class: 'gm-btn', 'aria-label': 'Zoom out', onclick: () => S.map.zoom(1 / 1.35) }, ic('minus')));
    host.append(comp, zoom);
    const side = pn('gm-info', title('Map information'),
      h('div', { class: 'gm-pic', style: sceneUrl ? 'background-image:url("' + sceneUrl + '")' : '', html: sceneUrl ? '' : UK.scene('wall') }),
      h('h2', { style: 'font-size:calc(2.8*var(--u))', text: 'Shiganshina District' }), h('p', { class: 'dim it', text: 'The Wall’s last line of defence. A familiar, yet fragile home.' }),
      h('div', { class: 'gm-sub', text: 'Objective' }),
      t ? h('button', { type: 'button', class: 'gm-ob', onclick: () => { const p = t.marker && pointById(t.marker); if (p) { S.map.focus(mkFocus(p), 2.2); } } }, h('i', { class: 'gm-dm' + (S.quests.def(t.quest).kind === 'main' ? '' : ' side') }), h('span', { text: S.fmt(t.text) })) : h('p', { class: 'dim it', text: 'Nothing to do right now.' }),
      act.length > 1 ? [h('div', { class: 'gm-sub', text: 'Active missions' }), act.map(a => h('button', { type: 'button', class: 'gm-ob', onclick: () => S.map.focus(mkFocus(a.p), 2.2) }, h('i', { class: 'gm-dm' + (a.def.kind === 'main' ? '' : ' side') }), h('span', null, a.def.title.replace(/^Day \d+:\s*/, ''), h('small', { class: 'dim', style: 'display:block;font-size:calc(1.8*var(--u))', text: labelOf(a.p) }))))] : null,
      h('div', { class: 'gm-sub', text: 'Legend' }),
      h('div', { class: 'gm-ob', style: 'cursor:default' }, h('i', { class: 'gm-dm' }), 'Main quest'), h('div', { class: 'gm-ob', style: 'cursor:default' }, h('i', { class: 'gm-dm side' }), 'Side quest'), h('div', { class: 'gm-ob', style: 'cursor:default' }, h('i', { class: 'gm-dm ppl' }), 'People'), h('div', { class: 'gm-ob', style: 'cursor:default' }, h('i', { class: 'gm-dm you' }), 'You'),
      h('button', { type: 'button', class: 'gm-btn', style: 'width:100%;margin-top:calc(1*var(--u))', onclick: () => { S.map.focus(null); S.map.center(); } }, ic('target'), 'Centre on me'),
      h('p', { class: 'dim it', style: 'font-size:calc(1.8*var(--u))', text: 'Drag to move. Pinch to zoom.' }));
    c.append(host, side);
    primary = { label: 'Centre on me', ps: 'cross', run: () => { S.map.focus(null); S.map.center(); } };
    const pf = pendingFocus; pendingFocus = null;
    setTimeout(() => { if (tab === 'map' && el && !el.hidden) { S.map.embed(host); host.append(comp, zoom); if (pf) S.map.focus(pf, 2.2); } }, 0);
  }

  function missionsTab(c) {
    const Q = S.quests, st = S.state.quests, ids = Object.keys(st).filter(id => Q.def(id)), notStarted = Object.keys(S.data.quests || {}).filter(id => !st[id]).length;
    const grp = { Main: ids.filter(id => Q.def(id).kind === 'main' && st[id].status !== 'done'), Side: ids.filter(id => Q.def(id).kind !== 'main' && st[id].status !== 'done'), Completed: ids.filter(id => st[id].status === 'done') };
    if (!grp[mCat].length) { const alt = ['Main', 'Side', 'Completed'].find(k => grp[k].length); if (alt) mCat = alt; }
    const list = h('div', { class: 'gm-col', style: 'flex:1 1 auto' }), cats = h('div', { class: 'gm-cats' }, h('button', { type: 'button', class: 'gm-lr', 'aria-label': 'Previous category', onclick: () => cyc(-1) }, 'L1'),
      ['Main', 'Side', 'Completed'].map(k => h('button', { type: 'button', class: 'gm-cat' + (k === mCat ? ' on' : ''), text: k + (grp[k].length ? ' ' + grp[k].length : ''), onclick: () => { mCat = k; selMission = null; render(); } })), h('button', { type: 'button', class: 'gm-lr', 'aria-label': 'Next category', onclick: () => cyc(1) }, 'R1'));
    const cyc = d => { const K = ['Main', 'Side', 'Completed']; mCat = K[(K.indexOf(mCat) + d + 3) % 3]; selMission = null; render(); };
    const arr = grp[mCat]; if (!selMission || arr.indexOf(selMission) < 0) selMission = arr[0] || null;
    arr.forEach(id => { const d = Q.def(id), n = d.objectives.filter(o => st[id].done[o.id]).length, done = st[id].status === 'done';
      list.append(h('button', { type: 'button', class: 'gm-mc' + (id === selMission ? ' on' : ''), onclick: () => { selMission = id; render(); } }, h('span', { class: 'th', html: UK.scene(d.kind === 'main' ? 'wall' : 'room') }), h('span', { class: 'tx' }, h('span', null, h('span', { class: 'gm-tag ' + (done ? 'done' : d.kind === 'main' ? '' : 'side'), text: done ? 'COMPLETED' : d.kind === 'main' ? 'MAIN QUEST' : 'SIDE' })), h('b', { text: d.title }), h('small', { text: done ? 'All objectives complete' : n + ' / ' + d.objectives.length + ' objectives' })))); });
    if (!arr.length) list.append(h('p', { class: 'dim it', text: mCat === 'Completed' ? 'Nothing completed yet.' : 'Nothing here right now.' }));
    if (mCat === 'Main' && notStarted) list.append(h('div', { class: 'gm-mc lk' }, h('span', { class: 'th', html: UK.scene('lock') }), h('span', { class: 'tx' }, ic('lock'), h('b', { text: '???' }), h('small', { text: 'Complete more missions to unlock.' }))));
    const left = h('div', { class: 'gm-ml' }, cats, list);
    let det;
    if (!selMission) det = pn('gm-md gm-col', title('Missions'), h('p', { class: 'dim it', text: 'Select a mission to view its details.' }));
    else {
      const id = selMission, d = Q.def(id), q = st[id], cur = Q.current(id), r = d.reward || {}, done = q.status === 'done', tracked = S.state.trackId === id || (S.quests.tracked() && S.quests.tracked().quest === id);
      const ppl = []; d.objectives.forEach(o => { const p = o.marker && pointById(o.marker), n = charName(p); if (n && ppl.indexOf(n) < 0) ppl.push(n); });
      const dest = cur && cur.marker && pointById(cur.marker);
      const rw = h('div', { class: 'gm-rw' }); if (r.coins) rw.append(h('span', null, ic('coin'), '+' + r.coins)); if (r.xp) rw.append(h('span', null, ic('star', ''), '+' + r.xp + ' XP')); Object.keys(r.items || {}).forEach(k => rw.append(h('span', null, h('span', { class: 'uk-i', html: UK.item(k) }), (r.items[k] > 1 ? r.items[k] + ' × ' : '') + S.items.CAT[k].name))); if (!rw.children.length) rw.append(h('span', { text: 'Experience' }));
      det = pn('gm-md gm-col', h('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:calc(1*var(--u))' }, h('span', { class: 'gm-tag ' + (done ? 'done' : d.kind === 'main' ? '' : 'side'), text: done ? 'COMPLETED' : d.kind === 'main' ? 'MAIN QUEST' : 'SIDE QUEST' }), tracked && !done ? h('span', { class: 'dim', style: 'display:flex;align-items:center;gap:calc(.6*var(--u))' }, ic('flag'), 'Waypoint set') : null),
        h('h2', { style: 'margin-top:calc(.8*var(--u))', text: d.title }), h('p', { class: 'it', style: 'color:#e6d9b8', text: S.fmt(d.summary || '') }),
        h('div', { class: 'ban', html: UK.scene(d.kind === 'main' ? 'wall' : 'room', true) }),
        h('div', { class: 'gm-sub', text: 'Objectives' }), h('ul', { class: 'gm-obj' }, d.objectives.map(o => h('li', { class: q.done[o.id] ? 'done' : '' }, h('span', { class: 'gm-ck', html: q.done[o.id] ? UK.ico.check : '' }), h('span', { class: 't', text: S.fmt(o.text) }), cur && cur.id === o.id && q.status === 'active' ? h('span', { class: 'gm-now', text: '→ Now' }) : null))),
        h('div', { class: 'gm-sub', text: done ? 'Rewards received' : 'Rewards' }), rw,
        ppl.length || dest ? [h('div', { class: 'gm-sub', text: 'Where & who' }), dest && !done ? h('p', null, h('b', { text: 'Destination: ' }), labelOf(dest)) : null, ppl.length ? h('p', null, h('b', { text: 'People: ' }), ppl.join(', ')) : null] : null,
        !done && dest ? h('div', { class: 'gm-3', style: 'margin-top:calc(1.2*var(--u))' }, h('button', { type: 'button', class: 'gm-btn pri', onclick: () => setWay(id) }, ic('flag'), 'Set waypoint'), h('button', { type: 'button', class: 'gm-btn', onclick: () => { pendingFocus = mkFocus(dest); GM.go('map'); } }, ic('map'), 'Show on map')) : null);
      primary = !done && dest ? { label: 'Set waypoint', ps: 'cross', run: () => setWay(id) } : null;
    }
    c.append(left, det);
  }
  function setWay(id) { S.state.trackId = id; if (S.ui && S.ui.toast) S.ui.toast('Waypoint set: ' + S.quests.def(id).title.replace(/^Day \d+:\s*/, '')); render(); }

  const CAT_ICO = { Equipment: 'sword', Consumables: 'flask', Materials: 'cube', Special: 'star' };
  function equipped() {
    const T = S.teen, pl = S.state.player || {}, o = T && T.OUTFITS && T.OUTFITS[(pl.look && pl.look.outfit) | 0];
    return o ? [{ id: 'outfit', name: o.name, cat: 'Equipment', desc: 'The clothing you are wearing now. Change it in the character creator when the wardrobe opens.', n: 1, worn: true }] : [];
  }
  function inventoryTab(c) {
    const I = S.items, cnt = k => k === 'Equipment' ? equipped().length : I.list(k).length;
    const cats = h('div', { class: 'gm-ic' }, I.CATS.map(k => h('button', { type: 'button', class: 'gm-chip' + (k === invCat ? ' on' : ''), onclick: () => { invCat = k; selInv = null; render(); } }, ic(CAT_ICO[k]), k + ' (' + cnt(k) + ')')));
    let items = invCat === 'Equipment' ? equipped() : I.list(invCat);
    const grid = h('div', { class: 'gm-grid' });
    if (items.length && (!selInv || !items.some(x => x.id === selInv))) selInv = items[0].id;
    items.forEach(x => grid.append(h('button', { type: 'button', class: 'gm-slot' + (x.id === selInv ? ' on' : ''), 'aria-label': x.name, onclick: () => { selInv = x.id; render(); }, html: UK.item(x.id) }, x.n > 1 ? h('span', { class: 'n', text: x.n }) : (x.worn ? h('span', { class: 'n', text: '1' }) : null))));
    for (let i = items.length; i < 8; i++) grid.append(h('div', { class: 'gm-slot emp' }));
    const left = h('div', { class: 'gm-col', style: 'flex:0 0 52%' }, cats, items.length ? grid : [grid, h('p', { class: 'dim it', text: invCat === 'Equipment' ? 'No equipment.' : 'Nothing here yet. Items come from missions and from people who trust you.' })]);
    const it = items.find(x => x.id === selInv); let right;
    if (!it) right = pn('gm-itm', h('div', { class: 'tx' }, title('Inventory'), h('p', { class: 'dim it', text: 'Select an item to see it here.' }), h('div', { class: 'gm-fx' }, ic('coin'), h('b', { text: I.coins() + ' coins' }))));
    else {
      const fx = it.use ? [it.use.hp ? h('div', { class: 'gm-fx' }, ic('hp'), '+' + it.use.hp + ' Health') : null, it.use.sp ? h('div', { class: 'gm-fx' }, ic('sp'), '+' + it.use.sp + ' Stamina') : null] : null;
      right = pn('gm-itm', h('div', { class: 'tx gm-col', style: 'padding:0' }, h('h2', { style: 'font-size:calc(3.2*var(--u))', text: it.name }), h('div', { class: 'gm-rule' }), h('p', { class: 'dim', text: it.cat + (it.worn ? ' · Worn' : '') }), h('p', { text: it.desc }),
        fx ? [h('div', { class: 'gm-rule' }), h('div', { class: 'gm-sub', style: 'border:0;padding:0;margin:0', text: 'Effect' }), fx] : null,
        it.gift ? h('p', { class: 'dim it', style: 'font-size:calc(1.8*var(--u))', text: 'A gift: give it from the Relationships page.' }) : null,
        h('div', { class: 'gm-rule' }), h('div', { class: 'gm-fx' }, ic('coin'), h('b', { text: I.coins() + ' coins' }), h('span', { class: 'dim', text: '  in your purse' })),
        it.use ? h('button', { type: 'button', class: 'gm-btn pri', style: 'margin-top:calc(.6*var(--u))', onclick: () => useItem(it.id) }, ic('flask'), 'Use') : null),
        tiltArt(it.id));
      primary = it.use ? { label: 'Use', ps: 'cross', run: () => useItem(it.id) } : null;
    }
    c.append(left, right);
  }

  /* the item view: drag to turn it, it sways gently when left alone, and leans toward your finger. A flat picture seen in perspective, not a 3D model. */
  function tiltArt(id) {
    const art = h('div', { class: 'art' }), spin = h('div', { class: 'spin', html: UK.item(id) }); art.append(h('div', { class: 'tip', text: 'Drag to turn' }), spin, h('div', { class: 'shd' }));
    let yaw = 0, vel = 0, drag = false, lx = 0, ty = 0, ly = 0, t0 = performance.now();
    const apply = (t) => { const sway = drag ? 0 : Math.sin(t / 1300) * 9, back = Math.abs(((yaw % 360) + 540) % 360 - 180) < 90 ? 1 : 0;
      spin.style.transform = 'rotateX(' + (ty * -14) + 'deg) rotateY(' + (yaw + sway) + 'deg)'; spin.style.filter = back ? 'brightness(.62)' : ''; };
    const loop = (t) => { if (!art.isConnected) return; if (!drag) { yaw += vel; vel *= .93; if (Math.abs(vel) < .05) { vel = 0; yaw += (Math.round(yaw / 360) * 360 - yaw) * .06; } } ty += (0 - ty) * (drag ? 0 : .08); apply(t); root.requestAnimationFrame(loop); };
    art.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; vel = 0; art.classList.add('drag'); try { art.setPointerCapture(e.pointerId); } catch (x) { } });
    art.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - lx; lx = e.clientX; yaw += dx * .8; vel = dx * .5; ty = Math.max(-1, Math.min(1, ty + (e.clientY - ly) / 120)); ly = e.clientY; });
    const up = () => { drag = false; art.classList.remove('drag'); }; art.addEventListener('pointerup', up); art.addEventListener('pointercancel', up);
    root.requestAnimationFrame(loop); return art;
  }
  function useItem(id) { const r = S.items.use(id); if (S.ui && r.text) S.ui.toast(r.text); else if (S.ui && r.why) S.ui.toast(r.why); render(); }

  function characterTab(c) {
    const pl = S.state.player || {}, I = S.items, D = root.__hudData ? root.__hudData() : { hp: 100, hpMax: 100 }, sp = S.hud ? S.hud.sp() : 100, sn = I.levelSpan(), o = equipped()[0];
    const fr = S.life ? S.life.list().length : 0, qd = Object.keys(S.state.quests).filter(id => S.state.quests[id].status === 'done').length, mins = Math.round((S.state.playSec || 0) / 60), pp = root.__hudPortrait;
    const fem = pl.gender === 'f';
    const left = h('div', { class: 'gm-cl' }, h('div', { class: 'gm-frame', style: pp ? 'background-image:url("' + pp + '")' : '', text: pp ? '' : (pl.name || '?')[0] }));
    const bar = (cls, ico, lb, v, m) => h('div', { class: 'gm-sr' }, ic(ico), h('span', { text: lb }), h('div', { class: 'gm-bar ' + cls }, h('b', { style: 'width:' + Math.max(0, Math.min(100, v / m * 100)) + '%' })), h('b', { text: Math.ceil(v) }));
    const prof = (k, lb, v) => h('div', { class: 'gm-pf' }, ic(k), h('em', { text: lb }), h('b', { text: v }));
    const right = pn('gm-col', h('div', { style: 'display:flex;align-items:flex-start;justify-content:space-between' }, h('div', null, h('h2', { text: pl.name || 'You' }), h('p', { style: 'font:600 calc(2.8*var(--u)) Cinzel,serif;margin:calc(.3*var(--u)) 0 calc(.6*var(--u))', text: 'Lv. ' + I.level() })), h('span', { class: 'uk-i', style: 'width:calc(6*var(--u));height:calc(7*var(--u))', html: UK.emblem() })),
      h('div', { style: 'display:flex;align-items:center;gap:calc(1*var(--u))' }, h('div', { class: 'gm-bar', style: 'flex:1' }, h('b', { style: 'width:' + (sn.at / sn.need * 100) + '%' })), h('span', { style: 'font:600 calc(1.9*var(--u)) Cinzel,serif', text: sn.at + ' / ' + sn.need + ' XP' })),
      h('div', { class: 'gm-sub', text: 'Profile' }), prof(fem ? 'female' : 'male', 'Gender', fem ? 'Female' : 'Male'), prof('mic', 'Voice', cap(pl.voice || 'steady')), prof('shirt', 'Clothing', o ? o.name : '—'), prof('sword', 'Difficulty', cap(pl.difficulty || 'soldier')),
      h('div', { class: 'gm-sub', text: 'Condition' }), bar('hp', 'hp', 'Health', D.hp, D.hpMax), bar('sp', 'sp', 'Stamina', sp, 100),
      h('div', { class: 'gm-sub', text: 'Journey' }), prof('fam', 'People known', String(fr)), prof('missions', 'Missions done', String(qd)), prof('clock', 'Time played', mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' min'), prof('flag', 'Day', String(dayNow())),
      h('div', { class: 'gm-sub', text: 'About ' + (pl.name || 'you') }), h('p', { class: 'it', style: 'color:#e6d9b8', text: (pl.name || 'You') + ' lives in Shiganshina District, behind Wall Maria. Every day here is small and ordinary, and it is worth remembering.' }));
    c.append(left, right); primary = null;
  }

  /* ---- relationships ---- */
  const nearby = e => { try { const n = S.crowd && S.crowd.byId && S.crowd.byId(e.id), G = S.debug && S.debug.G; if (!n || !G || !G.ready()) return null; const p = G.pos(); return Math.hypot(n.x - p.x, n.z - p.z) <= 7 ? n : null; } catch (x) { return null; } };
  const where = e => { try { const n = S.crowd && S.crowd.byId && S.crowd.byId(e.id); return n ? { x: n.x, z: n.z, name: e.name } : null; } catch (x) { return null; } };
  function relTab(c) {
    const L = S.life, list = L.list();
    if (!list.length) { c.append(pn('gm-col', title('Relationships'), h('p', { class: 'dim it', text: 'No one knows you yet. Talk to the people of the district a little each day; friendships grow slowly and are earned.' }))); primary = null; return; }
    if (!selPerson || !list.some(e => e.id === selPerson)) selPerson = list[0].id;
    const lcol = h('div', { class: 'gm-col' }); list.forEach(e => lcol.append(h('button', { type: 'button', class: 'gm-pr1' + (e.id === selPerson ? ' on' : ''), onclick: () => { selPerson = e.id; panelX = null; render(); } }, pic(e), h('span', { style: 'flex:1;min-width:0' }, h('b', { text: e.name }), h('small', null, ic(L.romStage(e) >= 0 ? 'heart' : 'fam'), L.stageLabel(e))))));
    const left = pn('gm-rl', title('Relationships'), lcol);
    const e = L.get(selPerson), k = L.stageOf(e), nx = L.nextLevel(e), sc = L.score(e), rom = L.romanceOpen(e), rk = L.romStage(e), near = nearby(e), P = L.profile(e);
    const stat = (id, lb, ico, lock) => h('div', { class: 'gm-sr ' + (id === 'aff' ? 'aff ' : '') + (lock ? 'lock' : ''), style: 'grid-template-columns:calc(3.4*var(--u)) calc(11*var(--u)) 1fr calc(5*var(--u))' }, ic(lock ? 'lock' : ico), h('span', { text: lb }), h('div', { class: 'gm-bar ' + (id === 'aff' ? 'aff' : '') }, h('b', { style: 'width:' + (lock ? 0 : Math.round(e[id])) + '%' })), h('b', { text: lock ? '—' : String(Math.round(e[id])) }));
    const sub = [e.age === 'child' ? 'Child' : e.age === 'elder' ? 'Elder' : 'Adult', e.occ ? cap(e.occ) : '', P.trait].filter(Boolean).join(' · ');
    const hero = pn('', h('div', { class: 'gm-hero' }, h('div', { class: 'gm-big', style: e.pic ? 'background-image:url("' + e.pic + '")' : '', text: e.pic ? '' : (e.first || e.name || '?')[0] }), h('div', { style: 'flex:1;min-width:0' }, h('h2', { text: e.name }), h('p', { class: 'dim', text: sub + ' · ' + L.moodLabel(e) }),
      h('p', { style: 'font:600 calc(3*var(--u)) Cinzel,serif;color:var(--g2);display:flex;align-items:center;gap:calc(1*var(--u));margin:calc(.8*var(--u)) 0' }, ic('heart'), L.STAGES[k].label), h('div', { style: 'display:flex;align-items:center;gap:calc(1*var(--u))' }, h('div', { class: 'gm-bar', style: 'flex:1' }, h('b', { style: 'width:' + Math.round(L.progress(e) * 100) + '%' })), h('b', { style: 'font:600 calc(2*var(--u)) Cinzel,serif', text: nx ? sc + ' / ' + nx.score : 'Max' })),
      nx ? h('p', { class: 'dim it', style: 'font-size:calc(1.9*var(--u))', text: 'Next: ' + nx.label + '. ' + L.nextHint(e) }) : null)));
    const stats = pn('', title('Relationship stats'), stat('fam', 'Familiarity', 'fam'), stat('trust', 'Trust', 'trust'), stat('resp', 'Respect', 'star'), stat('aff', 'Affection', 'heart', !rom || (rk < 0 && e.status === 'none' && e.fr < 55)));
    const about = pn('', title('About ' + (e.first || e.name)), h('p', { class: 'it', style: 'color:#e6d9b8', text: [P.trait ? 'A ' + String(P.trait).toLowerCase() + ' ' + (e.occ || 'resident') + ' of the district.' : '', 'Feeling ' + L.moodLabel(e).toLowerCase() + ' today.'].filter(Boolean).join(' ') }),
      h('div', { class: 'gm-sub', style: 'margin-top:calc(.8*var(--u))', text: 'Romance' }), rom ? [h('p', { text: rk >= 0 ? L.romLabel(e) : 'Nothing yet — friendship comes first.' }), h('div', { class: 'gm-track' }, L.ROM.map((nm, i) => h('div', { class: i <= rk ? 'on' : i === rk + 1 ? 'nx' : '', text: nm })))] : h('p', { class: 'dim it', text: !L.adult() ? 'Romance and family come later in life. For now, friendships.' : 'Not an option for this person.' }));
    const mem = pn('', title('Memories'), e.mem.length ? h('div', { class: 'gm-mem' }, e.mem.slice().reverse().slice(0, 8).map(m => h('div', { class: 'gm-m' }, h('div', { class: 'im', style: m.img ? 'background-image:url("' + m.img + '")' : '', text: m.img ? '' : '·' }), h('div', { class: 'tx' }, h('div', { text: m.t }), h('small', { text: 'Day ' + m.d }))))) : h('p', { class: 'dim it', text: 'No memories yet. Talk, share a meal, spend time together.' }));
    const mid = h('div', { class: 'gm-rc' }, hero, h('div', { class: 'gm-two' }, stats, about), mem);
    const acts = h('div', { class: 'gm-col' }); const w = where(e);
    if (!near) acts.append(h('p', { class: 'dim it', style: 'font-size:calc(1.9*var(--u));margin:0', text: e.name + ' is not close enough. Find them in the district to talk or spend time.' }));
    const opt = (ico, lb, subt, ok, run) => acts.append(h('button', { type: 'button', class: 'gm-act' + (ok ? '' : ' off'), onclick: run }, ic(ico), h('span', { style: 'flex:1;min-width:0' }, h('b', { text: lb }), subt ? h('small', { text: subt }) : null)));
    const can = kind => L.can(e, kind);
    opt('talk', 'Talk', near ? 'Chat with ' + (e.first || e.name) : 'Not nearby', !!near, () => { const n = nearby(e); if (!n) return; GM.close(); setTimeout(() => { const it = S.crowd.interactions.find(x => x.id === 'talk'); if (it) it.run(n); }, 120); });
    opt('gift', 'Give gift', !near ? 'Not nearby' : can('gift').ok ? S.items.gifts().length + ' in your bag' : can('gift').why, !!near && can('gift').ok, () => { panelX = { kind: 'gift', id: e.id }; render(); });
    [['life', 'Ask about their life', 'ask'], ['spend', 'Spend time together', 'time']].forEach(([kind, lb, ico]) => { const r = can(kind); if (r.hide && !r.done) return; opt(ico, lb, r.done ? 'Already today' : !near ? 'Not nearby' : r.ok ? 'Learn more about them' : r.why, !!near && r.ok, () => doAct(e, kind)); });
    L.menu(e).filter(m => ['train', 'eat', 'invite', 'confess', 'date', 'propose', 'marry'].indexOf(m.kind) >= 0).forEach(m => opt(['confess', 'date', 'propose', 'marry'].indexOf(m.kind) >= 0 ? 'heart' : 'support', m.label, !near ? 'Not nearby' : m.ok ? '' : m.why, !!near && m.ok, () => doAct(e, m.kind)));
    if (w) acts.append(h('button', { type: 'button', class: 'gm-act', onclick: () => { pendingFocus = w; GM.go('map'); } }, ic('pin'), h('span', { style: 'flex:1' }, h('b', { text: 'Show on map' }), h('small', { text: 'Where ' + (e.first || e.name) + ' is now' }))));
    const right = pn('gm-ro', title('Interaction options'), acts);
    c.append(left, mid, right);
    primary = near ? { label: 'Talk', ps: 'cross', run: () => { const n = nearby(e); if (!n) return; GM.close(); setTimeout(() => { const it = S.crowd.interactions.find(x => x.id === 'talk'); if (it) it.run(n); }, 120); } } : null;
    if (panelX && panelX.id === e.id) c.append(panelX.kind === 'gift' ? giftPanel(e) : sayPanel(panelX));
  }
  function giftPanel(e) {
    const gs = S.items.gifts();
    return pn('gm-says', h('div', { class: 'nm', text: 'GIVE A GIFT TO ' + e.name.toUpperCase() }), gs.length ? h('div', { class: 'gm-chips', style: 'margin:calc(1*var(--u)) 0' }, gs.map(g => h('button', { type: 'button', class: 'gm-chip', onclick: () => doAct(e, 'gift', g.id) }, h('span', { class: 'uk-i', html: UK.item(g.id) }), g.name + ' ×' + g.n))) : h('p', { class: 'dim it', text: 'Nothing in your bag to give.' }), h('button', { type: 'button', class: 'gm-btn', text: 'Cancel', onclick: () => { panelX = null; render(); } }));
  }
  function sayPanel(p) { return pn('gm-says', h('div', { class: 'nm', text: p.who }), p.narr ? h('p', { class: 'dim it', text: p.narr }) : null, p.say ? h('p', { text: '“' + p.say + '”' }) : null, h('button', { type: 'button', class: 'gm-btn pri', text: 'Continue', onclick: () => { panelX = null; render(); } })); }
  function doAct(e, kind, arg) {
    const n = nearby(e); if (!n) { panelX = { id: e.id, who: e.name, narr: 'They are not close enough.' }; render(); return; }
    const r = S.life.perform(n, kind, arg); const ja = S.voice && S.voice.settings && S.voice.settings.on;
    panelX = { id: e.id, who: e.name.toUpperCase(), narr: r.ok ? (r.narr || '') : (r.why || ''), say: r.ok && r.say ? r.say.en : null }; render();
    try { if (r.ok && r.say && S.voice && S.voice.speak && ja) S.voice.speak(r.say.ja, { npc: n }); } catch (x) { }
  }

  /* ---- system ---- */
  let sysSel = 'settings';
  function systemTab(c) {
    const UI = S.ui, Au = S.audio, Gx = root.GFX, API_ = API(), chips = (opts, get, set) => h('div', { class: 'gm-chips' }, opts.map(([v, t]) => h('button', { type: 'button', class: 'gm-chip' + (get() === v ? ' on' : ''), text: t, onclick: () => { set(v); render(); } })));
    const rng = (ico, lb, get, set, min, max, step) => { const inp = h('input', { type: 'range', min, max, step: step || 1, value: get(), 'aria-label': lb }), v = h('span', { class: 'v', text: String(Math.round(get())) }); const pc = () => inp.style.setProperty('--p', ((inp.value - min) / (max - min) * 100) + '%'); pc(); inp.addEventListener('input', ev => { set(+ev.target.value); v.textContent = String(Math.round(+ev.target.value)); pc(); }); return h('div', { class: 'gm-set' }, ic(ico), h('span', { class: 'lb', text: lb }), inp, v); };
    const row = (ico, lb, ctl) => h('div', { class: 'gm-set' }, ic(ico), h('span', { class: 'lb', text: lb }), ctl);
    const nav = h('div', { class: 'gm-sn' }, [['settings', 'settings', 'Settings', () => { sysSel = 'settings'; render(); }], ['controls', 'controls', 'Controls & display', () => { sysSel = 'controls'; render(); setTimeout(() => { const t = body.querySelector('.s-ctl'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest' }); }, 30); }], ['save', 'save', 'Save game', () => API_.save && API_.save()], ['load', 'load', 'Load game', () => API_.load && API_.load()], ['credits', 'credits', 'Credits', () => API_.credits && API_.credits()], ['exit', 'exit', 'Return to title', () => API_.title && API_.title()]].map(([id, ico, lb, run]) => h('button', { type: 'button', class: 'gm-nv' + (id === sysSel ? ' on' : ''), onclick: run }, ic(ico), lb)));
    const gfx = Gx && Gx.E ? pn('', title('Graphics'), chips(['auto', 'low', 'medium', 'high', 'ultra'].map(k => [k, cap(k)]), () => Gx.auto ? 'auto' : Gx.tier, k => Gx.set(k)), h('p', { class: 'dim', style: 'margin:calc(1*var(--u)) 0', text: 'Auto picks what your device can hold.' }), h('div', { class: 'gm-pic', style: 'height:calc(11*var(--u));margin:0;' + (bgUrl ? 'background-image:url("' + bgUrl + '")' : ''), html: bgUrl ? '' : UK.scene('wall') })) : null;
    const aud = pn('', title('Audio'), rng('audio', 'Master volume', () => Math.round(Au.settings.vol * 100), v => Au.setVolume('vol', v / 100), 0, 100), rng('music', 'Music', () => Math.round(Au.settings.music * 100), v => Au.setVolume('music', v / 100), 0, 100), rng('sfx', 'Sound effects', () => Math.round(Au.settings.sfx * 100), v => Au.setVolume('sfx', v / 100), 0, 100),
      row('audio', 'Sound', chips([[false, 'On'], [true, 'Muted']], () => !!Au.settings.muted, v => Au.setMuted(v))), S.voice && S.voice.supported && S.voice.supported() ? row('voice', 'Japanese voices', chips([[true, 'On'], [false, 'Off']], () => S.voice.settings.on, v => S.voice.setOn(v))) : null);
    const ctl = pn('s-ctl', title('Controls & display'), rng('camera', 'Camera sensitivity', () => Math.round((UI.settings.camSens || 1) * 100), v => { UI.settings.camSens = v / 100; root.__camSens = v / 100; UI.saveSettings(); }, 40, 220, 5),
      row('eye', 'HUD', chips([[true, 'Shown'], [false, 'Hidden']], () => UI.settings.hud !== false, v => { UI.settings.hud = v; doc.body.classList.toggle('sv-hud-off', !v); UI.saveSettings(); })),
      row('text', 'Text speed', chips(['slow', 'normal', 'fast', 'instant'].map(k => [k, cap(k)]), () => UI.settings.textSpeed, v => { UI.settings.textSpeed = v; UI.saveSettings(); })),
      row('shake', 'Screen shake', chips([[true, 'On'], [false, 'Off']], () => UI.settings.shake, v => { UI.settings.shake = v; UI.saveSettings(); })));
    const game = pn('', title('Game'), h('div', { class: 'gm-3' }, h('button', { type: 'button', class: 'gm-btn pri', onclick: () => GM.close(true) }, ic('play'), 'Resume'), h('button', { type: 'button', class: 'gm-btn', onclick: () => API_.save && API_.save() }, ic('save'), 'Save'), h('button', { type: 'button', class: 'gm-btn', onclick: () => API_.load && API_.load() }, ic('load'), 'Load'), h('button', { type: 'button', class: 'gm-btn', onclick: () => API_.stuck && API_.stuck() }, ic('pin'), 'Move me to my objective')), h('p', { class: 'dim it', style: 'font-size:calc(1.8*var(--u))', text: 'Progress is autosaved when you return to the title.' }));
    c.append(nav, h('div', { class: 'gm-col', style: 'flex:1 1 auto' }, h('div', { class: 'gm-sy' }, gfx, aud, ctl, game)));
    primary = { label: 'Resume', ps: 'cross', run: () => GM.close(true) };
  }

  /* ---------------------------------------------------------------- shell ---------------------------------------------------------------- */
  const HINT = { map: 'View the world map and your current location.', missions: 'Select a mission to view details.', inventory: 'View and manage your items.', character: 'View your character details.', relationships: 'Select a person and an option.', system: 'Adjust game settings to your preference.' };
  /* each section sits in its own real place in the town: stills rendered by the game's own engine (assets/ui/env_*.jpg) */
  function setEnv() {
    if (!bgEl) return; const u = 'assets/ui/env_' + tab + '.jpg'; if (bgEl.dataset.u === u) return; bgEl.dataset.u = u; const im = new Image();
    im.onload = () => { if (bgEl.dataset.u !== u) return; bgEl.style.backgroundImage = 'url("' + u + '")'; bgEl.classList.remove('env'); void bgEl.offsetWidth; bgEl.classList.add('env'); };
    im.onerror = () => { if (bgUrl) bgEl.style.backgroundImage = 'url("' + bgUrl + '")'; else backdrop(); };
    im.src = u;
  }
  function render() { setEnv();
    if (!el) return; const keep = []; body.querySelectorAll('.gm-col,.gm-rc,.gm-info').forEach(x => keep.push(x.scrollTop));
    if (tab !== 'map') S.map.release(); body.textContent = ''; primary = null;
    el.querySelectorAll('.gm-tab').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); el.querySelector('.gm-coins b').textContent = Number(S.items.coins()).toLocaleString('en-US');
    ({ map: mapTab, missions: missionsTab, inventory: inventoryTab, character: characterTab, relationships: relTab, system: systemTab })[tab](body);
    body.querySelectorAll('.gm-col,.gm-rc,.gm-info').forEach((x, i) => { if (keep[i]) x.scrollTop = keep[i]; });
    hintEl.textContent = HINT[tab]; foot();
  }
  function foot() {
    const f = el.querySelector('.gm-prs'); f.textContent = '';
    f.append(h('span', { class: 'gm-pr' }, h('span', { class: 'dp', html: UK.dpad }), 'Select'));
    f.append(primary ? h('button', { type: 'button', class: 'gm-pr', onclick: () => primary.run() }, h('span', { class: 'uk-ps', html: UK.ps(primary.ps || 'cross') }), primary.label) : h('span', { class: 'gm-pr', style: 'opacity:.5' }, h('span', { class: 'uk-ps', html: UK.ps('cross') }), 'Confirm'));
    f.append(h('button', { type: 'button', class: 'gm-pr', 'aria-label': 'Back', onclick: () => back() }, h('span', { class: 'uk-ps', html: UK.ps('circle') }), 'Back'));
  }
  const back = () => { if (panelX) { panelX = null; render(); } else GM.close(true); };
  function build() {
    if (el) return; const st = doc.createElement('style'); st.textContent = (UK.CSS || '') + CSS.replace('var(--grain)', UK.GRAIN || 'none'); doc.head.appendChild(st);
    body = h('div', { class: 'gm-bd' }); bgEl = h('div', { class: 'gm-bg' }); hintEl = h('div', { class: 'gm-hint' });
    const step = d => { const i = TABS.findIndex(t => t[0] === tab); GM.go(TABS[(i + d + TABS.length) % TABS.length][0]); };
    el = h('div', { id: 'sv-gm', role: 'dialog', 'aria-label': 'Menu', hidden: true }, bgEl, h('div', { class: 'gm-bgs' }), h('div', { class: 'gm-gr' }),
      h('div', { class: 'gm-hd' }, h('div', { class: 'gm-logo' }, h('span', { html: UK.emblem() }), h('b', null, 'Ashes', h('i', { text: 'of the' }), 'Walls')),
        h('button', { type: 'button', class: 'gm-lr', 'aria-label': 'Previous section', onclick: () => step(-1) }, 'L1'),
        h('div', { class: 'gm-tabs', role: 'tablist' }, TABS.map(([id, lb]) => h('button', { type: 'button', class: 'gm-tab', role: 'tab', 'data-t': id, onclick: () => GM.go(id) }, ic(id), h('span', { class: 't', text: lb })))),
        h('button', { type: 'button', class: 'gm-lr', 'aria-label': 'Next section', onclick: () => step(1) }, 'R1'),
        h('div', { class: 'gm-coins' }, ic('coin'), h('b', { text: '0' })), h('button', { type: 'button', class: 'gm-x', 'aria-label': 'Close the menu', onclick: () => GM.close(true) }, ic('close'))),
      body, h('div', { class: 'gm-ft' }, h('span', { html: UK.emblem('em') }), hintEl, h('div', { class: 'gm-prs', style: 'display:flex;gap:calc(1.4*var(--u))' })));
    doc.body.appendChild(el);
    doc.addEventListener('keydown', ev => {
      if (!GM.isOpen()) return; const c = ev.code, k = { KeyM: 'map', KeyJ: 'missions', KeyI: 'inventory', KeyC: 'character', KeyL: 'relationships' }[c];
      if (c === 'Escape' || c === 'KeyP') { ev.preventDefault(); ev.stopPropagation(); back(); }
      else if (k && !/^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) { ev.preventDefault(); ev.stopPropagation(); GM.go(k); }
      else if (c === 'KeyQ' || c === 'KeyE' || c === 'BracketLeft' || c === 'BracketRight') { ev.preventDefault(); ev.stopPropagation(); step((c === 'KeyQ' || c === 'BracketLeft') ? -1 : 1); }
    }, true);
  }
  /* the blurred backdrop: a still from the game's camera, taken as the menu opens */
  function backdrop() { CAP.scene(url => { bgUrl = url; if (bgEl) bgEl.style.backgroundImage = 'url("' + url + '")'; }, 960, 540); CAP.scene(url => { sceneUrl = url; }, 360, 203); }
  GM.go = t => { if (!el || tab === t && !el.hidden) return; tab = last = t; panelX = null; render(); };
  GM.open = t => { build(); hookSnap(); tab = last = (t && TABS.some(x => x[0] === t)) ? t : last; panelX = null; el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; render(); CAP.scene(url => { sceneUrl = url; }, 360, 203); };
  GM.tab = () => tab;
  GM.isOpen = () => !!(el && !el.hidden);
  GM.hide = () => { if (el) { S.map.release(); el.hidden = true; } };
  GM.close = call => { if (el) { S.map.release(); el.hidden = true; } panelX = null; if (call !== false && call && API().resume) API().resume(); };
  GM._h = { UK };
  if (typeof module !== 'undefined' && module.exports) module.exports = GM;
})(typeof window !== 'undefined' ? window : globalThis);
