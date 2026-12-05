/* Ashes of the Walls — the unified menu: MAP · MISSIONS · INVENTORY · CHARACTER · RELATIONSHIPS · SYSTEM.
   One full-screen HTML/CSS overlay built on first use. The world is frozen while it is open (the story's pause state) and resumes exactly where it was when it closes.
   Every figure is real: the map is the live district map, missions come from the quest log, the bag from items.js, the character from the profile you created, the people and their memories from the relationship system (relations.js),
   the options change the real settings. Portraits of people and thumbnails of memories are captured from the game's own camera while it happens (see capture below); where none exists a monogram is shown. */
(function (root) {
  'use strict';
  const S = root.STORY, GM = S.gmenu = {}; const doc = root.document; if (!doc) return;
  const TABS = [['map', 'MAP'], ['missions', 'MISSIONS'], ['inventory', 'INVENTORY'], ['character', 'CHARACTER'], ['relationships', 'RELATIONSHIPS'], ['system', 'SYSTEM']];
  const ICO = {
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>',
    missions: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>',
    inventory: '<path d="M7 8V6a5 5 0 0 1 10 0v2M5 8h14l1 13H4z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>',
    character: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/>',
    relationships: '<path d="M12 20.500C5 15.400 3 12 3 8.600 3 6 5 4 7.500 4c1.800 0 3.400 1 4.500 2.600C13.100 5 14.700 4 16.500 4 19 4 21 6 21 8.600c0 3.400-2 6.800-9 11.900z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>',
    system: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/>',
    fam: '<circle cx="9" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.700"/><circle cx="17" cy="9" r="2.400" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M3 20c.6-4 3-6 6-6s5.400 2 6 6M15 14.500c3 0 5 1.600 6 5" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/>',
    trust: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/><path d="M8.500 12l2.500 2.500 4.500-5" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/>',
    resp: '<path d="M12 3l2.600 5.600 6 .8-4.400 4.200 1.100 6L12 16.700 6.700 19.600l1.100-6L3.400 9.400l6-.8z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>',
    aff: '<path d="M12 20.500C5 15.400 3 12 3 8.600 3 6 5 4 7.500 4c1.800 0 3.400 1 4.500 2.600C13.100 5 14.700 4 16.500 4 19 4 21 6 21 8.600c0 3.400-2 6.800-9 11.900z" fill="currentColor"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.700"/>',
    talk: '<path d="M4 5h16v11H10l-5 4v-4H4z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>',
    life: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M12 11v6M12 7.500v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    time: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/>',
    gift: '<path d="M4 9h16v4H4zM5 13h14v8H5zM12 9v12M12 9C9 9 8 5 10.500 5 12 5 12 9 12 9s0-4 1.500-4C16 5 15 9 12 9z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>',
    close: '<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
    hp: '<path d="M12 20.500C5 15.400 3 12 3 8.600 3 6 5 4 7.500 4c1.800 0 3.400 1 4.500 2.600C13.100 5 14.700 4 16.500 4 19 4 21 6 21 8.600c0 3.400-2 6.800-9 11.900z" fill="#d8584a"/>',
    sp: '<path d="M13.500 2 5 13.500h6L10 22l9-12h-6z" fill="#e8c35a"/>',
    coin: '<circle cx="12" cy="12" r="9" fill="#c9a45c" stroke="#f1dc9a" stroke-width="1.600"/>'
  };
  const svg = (k, cls) => { const s = doc.createElement('span'); s.className = 'gm-i ' + (cls || ''); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[k] + '</svg>'; return s; };
  const h = (tag, p, ...kids) => { const e = doc.createElement(tag); if (p) for (const k in p) { if (k === 'text') e.textContent = p[k]; else if (k === 'class') e.className = p[k]; else if (k === 'html') e.innerHTML = p[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), p[k]); else if (p[k] != null && p[k] !== false) e.setAttribute(k, p[k] === true ? '' : p[k]); } for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : doc.createTextNode(c)); return e; };
  let el = null, body = null, tab = 'map', last = 'map', css = false, invCat = 'Consumables', selMission = null, selInv = null, selPerson = null, panel = null, hidden = false;
  const API = () => S.sys || {};

  /* ---------------------------------------------------------------- capture: faces and moments from the game's own camera ---------------------------------------------------------------- */
  const CAP = GM.capture = {
    ok: () => !!(root.__E && root.__E.canvas && S.debug && S.debug.G && S.debug.G.ready()),
    /* a small portrait of a person: projects their real head from the world onto the canvas and crops it from the next rendered frame */
    face(n, done) {
      try {
        if (!CAP.ok() || !n) return; const G = S.debug.G, cv = root.__E.canvas, W = cv.width, H = cv.height, gy = G.gh(n.x, n.z);
        const hy = (n.a && n.a._hy != null) ? n.a._hy : gy + (n.h || 1.6) * .93, top = G.project(n.x, hy + .17, n.z), bot = G.project(n.x, hy - .2, n.z);
        if (!top || !bot || !(top.cw > .2) || !(bot.cw > .2)) return;
        const px = c => ((c.cx / c.cw) * .5 + .5) * W, py = c => (1 - ((c.cy / c.cw) * .5 + .5)) * H, x = px(top), y = (py(top) + py(bot)) / 2, s = Math.abs(py(bot) - py(top)) * 1.1;
        if (!(s > 30) || s > H * 1.3 || x < s / 2 || x > W - s / 2 || y < s / 2 || y > H - s / 2) return;
        root.__shot = { rect: { x, y, s }, n: 112, cb: url => { if (url) done(url); } };
      } catch (e) { }
    },
    /* a thumbnail of what is on screen right now (16:9) */
    scene(done) { try { if (!CAP.ok()) return; const W = root.__E.canvas.width, H = root.__E.canvas.height; root.__shot = { rect: { x: W / 2, y: H / 2, s: W }, n: 176, h: 99, cb: url => { if (url) done(url); } }; } catch (e) { } }
  };
  /* people: when you start talking to someone and we have no portrait yet, take one a moment later (the close-up camera has settled) */
  if (S.on) S.on('crowd:talk', d => {
    setTimeout(() => {
      try { const n = S.crowd && S.crowd.byId && S.crowd.byId(d.id), e = n && S.life && S.life.get(n.id); if (!e || e.pic) return; CAP.face(n, url => { e.pic = url; }); } catch (x) { }
    }, 1300);
  });
  /* memories: every new memory carries a thumbnail of the moment; only the newest six keep one, to keep saves small */
  const hookSnap = () => { if (S.life && !S.life.snap) S.life.snap = m => { CAP.scene(url => { m.img = url; const e = S.life.all().find(x => x.mem.indexOf(m) >= 0); if (e) e.mem.slice(0, -6).forEach(o => { delete o.img; }); }); }; };
  hookSnap();

  /* ---------------------------------------------------------------- styles ---------------------------------------------------------------- */
  const CSS = `
#sv-gm{--u:clamp(3.6px,1.55vh,9px);position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;color:#eadfc8;font-family:'Spectral',Georgia,serif;background:radial-gradient(120% 100% at 50% 0,#1c2733 0,#0b1017 72%);padding:max(env(safe-area-inset-top),calc(1.2*var(--u))) max(env(safe-area-inset-right),calc(2*var(--u))) max(env(safe-area-inset-bottom),calc(1.2*var(--u))) max(env(safe-area-inset-left),calc(2*var(--u)));-webkit-user-select:none;user-select:none}
#sv-gm[hidden]{display:none}#sv-gm *{box-sizing:border-box}
#sv-gm .gm-i{display:inline-block;width:calc(2.6*var(--u));height:calc(2.6*var(--u));vertical-align:middle}#sv-gm .gm-i svg{width:100%;height:100%;display:block}
#sv-gm .gm-nav{flex:0 0 auto;display:flex;align-items:stretch;gap:calc(.6*var(--u));border-bottom:calc(.2*var(--u)) solid #c9a45c66;padding-bottom:calc(.8*var(--u))}
#sv-gm .gm-tabs{flex:1 1 auto;display:flex;gap:calc(.6*var(--u));overflow-x:auto;scrollbar-width:none}#sv-gm .gm-tabs::-webkit-scrollbar{display:none}
#sv-gm .gm-tab{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(.3*var(--u));padding:calc(.8*var(--u)) calc(.6*var(--u));border:calc(.15*var(--u)) solid transparent;border-radius:calc(1.2*var(--u));background:transparent;color:#b9ad92;font:600 calc(1.6*var(--u)) 'Cinzel',Georgia,serif;letter-spacing:.1em;cursor:pointer;-webkit-tap-highlight-color:transparent}
#sv-gm .gm-tab.on{color:#f6e7bf;background:linear-gradient(#c9a45c33,#c9a45c14);border-color:#c9a45c}#sv-gm .gm-tab .gm-i{width:calc(3*var(--u));height:calc(3*var(--u))}
#sv-gm .gm-x{flex:0 0 calc(7*var(--u));border:calc(.15*var(--u)) solid #c9a45c88;border-radius:calc(1.2*var(--u));background:#ffffff0d;color:#f0e6d0;cursor:pointer;display:grid;place-items:center}
#sv-gm .gm-coins{flex:0 0 auto;display:flex;align-items:center;gap:calc(.8*var(--u));padding:0 calc(1.6*var(--u));border-radius:calc(1.2*var(--u));background:#ffffff0a;border:calc(.15*var(--u)) solid #c9a45c44;font:700 calc(2*var(--u)) 'Cinzel',serif}
#sv-gm .gm-body{flex:1 1 auto;min-height:0;display:flex;gap:calc(1.6*var(--u));padding-top:calc(1.2*var(--u))}
#sv-gm .gm-col{display:flex;flex-direction:column;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#c9a45c66 transparent}
#sv-gm .gm-card{background:linear-gradient(#ffffff0d,#ffffff06);border:calc(.15*var(--u)) solid #c9a45c44;border-radius:calc(1.4*var(--u));padding:calc(1.4*var(--u)) calc(1.6*var(--u))}
#sv-gm h3{font:600 calc(1.7*var(--u)) 'Cinzel',serif;letter-spacing:.16em;color:#c9a45c;margin:0 0 calc(.9*var(--u));text-transform:uppercase}
#sv-gm h2{font:700 calc(3*var(--u)) 'Cinzel',serif;letter-spacing:.06em;color:#f6e7bf;margin:0}
#sv-gm p{margin:calc(.4*var(--u)) 0;font-size:calc(1.9*var(--u));line-height:1.35}#sv-gm .dim{color:#b9ad92}#sv-gm .it{font-style:italic}
#sv-gm .gm-btn{font:600 calc(1.9*var(--u)) 'Cinzel',serif;letter-spacing:.08em;color:#f0e6d0;background:#ffffff10;border:calc(.15*var(--u)) solid #c9a45c88;border-radius:calc(1.1*var(--u));padding:calc(1*var(--u)) calc(2*var(--u));cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:center}
#sv-gm .gm-btn.pri{background:linear-gradient(#d9b86a,#a98534);color:#1a1409;border-color:#f0d891}#sv-gm .gm-btn[disabled],#sv-gm .gm-btn.off{opacity:.42;pointer-events:none}
#sv-gm .gm-chips{display:flex;flex-wrap:wrap;gap:calc(.8*var(--u))}#sv-gm .gm-chip{font:600 calc(1.7*var(--u)) 'Cinzel',serif;padding:calc(.8*var(--u)) calc(1.6*var(--u));border-radius:calc(2*var(--u));border:calc(.15*var(--u)) solid #c9a45c66;background:#ffffff0a;color:#d8ccb0;cursor:pointer}#sv-gm .gm-chip.on{background:#c9a45c;color:#1a1409}
#sv-gm .gm-bar{height:calc(1.3*var(--u));border-radius:calc(1*var(--u));background:#ffffff16;overflow:hidden}#sv-gm .gm-bar b{display:block;height:100%;border-radius:calc(1*var(--u));background:linear-gradient(90deg,#c9a45c,#f0d891)}
#sv-gm .gm-bar.hp b{background:linear-gradient(90deg,#b02c22,#ee7a64)}#sv-gm .gm-bar.sp b{background:linear-gradient(90deg,#c28f1c,#f2d36e)}#sv-gm .gm-bar.aff b{background:linear-gradient(90deg,#b4566a,#e88aa0)}
#sv-gm .gm-seal{display:grid;place-items:center;border-radius:50%;background:#c9a45c center/cover no-repeat;color:#10161c;font:700 calc(2.6*var(--u)) 'Cinzel',serif;border:calc(.25*var(--u)) solid #c9a45c;flex:0 0 auto}
/* map */
#sv-gm .gm-map{flex:1 1 auto;position:relative;border:calc(.2*var(--u)) solid #c9a45c66;border-radius:calc(1.4*var(--u));overflow:hidden;background:#10161c;min-width:0}#sv-gm .gm-map canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#sv-gm .gm-mapside{flex:0 0 calc(27*var(--u));gap:calc(1*var(--u))}#sv-gm .gm-leg{display:flex;align-items:center;gap:calc(1*var(--u));font-size:calc(1.7*var(--u));margin:calc(.5*var(--u)) 0}#sv-gm .gm-leg i{width:calc(1.8*var(--u));height:calc(1.8*var(--u));display:block}
/* lists */
#sv-gm .gm-list{flex:0 0 34%;gap:calc(.8*var(--u))}#sv-gm .gm-det{flex:1 1 auto;gap:calc(1.2*var(--u))}
#sv-gm .gm-row{display:flex;align-items:center;gap:calc(1.4*var(--u));text-align:left;width:100%;padding:calc(1*var(--u)) calc(1.4*var(--u));border:calc(.15*var(--u)) solid #ffffff1a;border-radius:calc(1.2*var(--u));background:#ffffff0a;color:inherit;font:inherit;cursor:pointer;flex:0 0 auto;-webkit-tap-highlight-color:transparent}
#sv-gm .gm-row.on{border-color:#c9a45c;background:#c9a45c24}#sv-gm .gm-row b{font:700 calc(2*var(--u)) 'Cinzel',serif;display:block;line-height:1.15}#sv-gm .gm-row small{font-size:calc(1.6*var(--u));color:#b9ad92;display:block}
#sv-gm .gm-tag{display:inline-block;font:700 calc(1.35*var(--u)) 'Cinzel',serif;letter-spacing:.14em;padding:calc(.2*var(--u)) calc(.9*var(--u));border-radius:calc(1*var(--u));margin-right:calc(.8*var(--u))}#sv-gm .gm-tag.main{background:#c9a45c;color:#1a1409}#sv-gm .gm-tag.side{background:#6fa85a;color:#0f1a0b}#sv-gm .gm-tag.done{background:#ffffff26;color:#d8ccb0}
#sv-gm ul.gm-obj{list-style:none;margin:calc(.4*var(--u)) 0;padding:0}#sv-gm ul.gm-obj li{display:flex;gap:calc(1*var(--u));align-items:flex-start;font-size:calc(1.9*var(--u));line-height:1.3;margin:calc(.6*var(--u)) 0}#sv-gm .gm-ck{flex:0 0 calc(2*var(--u));height:calc(2*var(--u));margin-top:calc(.1*var(--u));border-radius:calc(.5*var(--u));border:calc(.2*var(--u)) solid #c9a45c;display:grid;place-items:center;font-size:calc(1.5*var(--u));color:#1a1409}#sv-gm li.done .gm-ck{background:#c9a45c}#sv-gm li.done span:last-child{color:#9c917a;text-decoration:line-through}
/* inventory */
#sv-gm .gm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(14*var(--u)),1fr));gap:calc(1*var(--u))}#sv-gm .gm-slot{position:relative;aspect-ratio:1;border:calc(.15*var(--u)) solid #c9a45c55;border-radius:calc(1.2*var(--u));background:#ffffff0a;color:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(.6*var(--u));font:600 calc(1.6*var(--u)) 'Spectral',serif;padding:calc(1*var(--u));cursor:pointer;text-align:center}
#sv-gm .gm-slot.on{border-color:#f0d891;background:#c9a45c24}#sv-gm .gm-slot .n{position:absolute;right:calc(.8*var(--u));bottom:calc(.5*var(--u));font:700 calc(1.7*var(--u)) 'Cinzel',serif;color:#f0d891}#sv-gm .gm-glyph{width:calc(6*var(--u));height:calc(6*var(--u));border-radius:50%;display:grid;place-items:center;font:700 calc(3.2*var(--u)) 'Cinzel',serif;background:radial-gradient(circle at 35% 30%,#3a4654,#161d26);border:calc(.2*var(--u)) solid #c9a45c88;color:#f0d891}
/* relationships */
#sv-gm .gm-rel{display:flex;gap:calc(1.6*var(--u));flex:1 1 auto;min-height:0}#sv-gm .gm-who{flex:0 0 31%}#sv-gm .gm-who .gm-seal{width:calc(6.4*var(--u));height:calc(6.4*var(--u))}
#sv-gm .gm-prof{flex:1 1 auto;display:grid;grid-template-columns:1fr 1fr .95fr;grid-template-areas:'head head acts' 'stats rom acts' 'mem mem acts';grid-auto-rows:min-content;gap:calc(1.2*var(--u));align-content:start}#sv-gm .a-head{grid-area:head}#sv-gm .a-stats{grid-area:stats}#sv-gm .a-rom{grid-area:rom}#sv-gm .a-mem{grid-area:mem;min-width:0}#sv-gm .a-acts{grid-area:acts}
#sv-gm .gm-head{display:flex;gap:calc(1.6*var(--u));align-items:center}#sv-gm .gm-head .gm-seal{width:calc(11*var(--u));height:calc(11*var(--u));font-size:calc(5*var(--u))}
#sv-gm .gm-lvl{display:inline-block;font:700 calc(1.8*var(--u)) 'Cinzel',serif;color:#1a1409;background:linear-gradient(#e8c96f,#b78f35);padding:calc(.4*var(--u)) calc(1.6*var(--u));border-radius:calc(1*var(--u));letter-spacing:.06em}
#sv-gm .gm-stat{display:grid;grid-template-columns:calc(3.4*var(--u)) 1fr calc(5*var(--u));gap:calc(1*var(--u));align-items:center;margin:calc(.9*var(--u)) 0;font-size:calc(1.9*var(--u))}#sv-gm .gm-stat .gm-i{color:#e8c96f}#sv-gm .gm-stat.aff .gm-i{color:#e88aa0}#sv-gm .gm-stat span:last-child{text-align:right;font:700 calc(1.9*var(--u)) 'Cinzel',serif}
#sv-gm .gm-stat .tp{display:flex;justify-content:space-between;font-size:calc(1.7*var(--u))}#sv-gm .gm-stat.lock{opacity:.5}
#sv-gm .gm-mem{display:flex;gap:calc(1*var(--u));overflow-x:auto;padding-bottom:calc(.6*var(--u));scrollbar-width:thin}#sv-gm .gm-m{flex:0 0 calc(19*var(--u));border:calc(.15*var(--u)) solid #c9a45c44;border-radius:calc(1*var(--u));background:#ffffff0a;overflow:hidden}
#sv-gm .gm-m .im{height:calc(10*var(--u));background:#1a222c center/cover no-repeat;display:grid;place-items:center;font-size:calc(1.5*var(--u));color:#7d745f}#sv-gm .gm-m .tx{padding:calc(.6*var(--u)) calc(.9*var(--u))}#sv-gm .gm-m .tx div{font-size:calc(1.55*var(--u));line-height:1.2}#sv-gm .gm-m .tx small{font-size:calc(1.4*var(--u));color:#9c917a}
#sv-gm .gm-act{display:flex;align-items:center;gap:calc(1.2*var(--u));width:100%;text-align:left;padding:calc(1.1*var(--u)) calc(1.4*var(--u));margin:calc(.5*var(--u)) 0;border:calc(.15*var(--u)) solid #c9a45c55;border-radius:calc(1.1*var(--u));background:#ffffff0a;color:#f0e6d0;font:600 calc(1.9*var(--u)) 'Spectral',serif;cursor:pointer}#sv-gm .gm-act .gm-i{color:#e8c96f}#sv-gm .gm-act small{display:block;font:400 calc(1.5*var(--u)) 'Spectral',serif;color:#b9ad92}#sv-gm .gm-act.off{opacity:.45;pointer-events:none}
#sv-gm .gm-track{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(.6*var(--u));margin-top:calc(.8*var(--u))}#sv-gm .gm-track div{font:600 calc(1.4*var(--u)) 'Cinzel',serif;text-align:center;padding:calc(.6*var(--u)) calc(.3*var(--u));border-radius:calc(.8*var(--u));border:calc(.15*var(--u)) solid #ffffff22;color:#8f866f;line-height:1.15}#sv-gm .gm-track div.on{background:#b4566a;color:#fff;border-color:#e88aa0}#sv-gm .gm-track div.nx{border-color:#e88aa088;color:#e8b2c0}
#sv-gm .gm-says{position:absolute;left:50%;bottom:calc(2*var(--u));transform:translateX(-50%);width:min(78vw,calc(58*var(--u)));z-index:3;background:#0b1016f2;border:calc(.2*var(--u)) solid #c9a45c;border-radius:calc(1.4*var(--u));padding:calc(1.4*var(--u)) calc(1.8*var(--u));box-shadow:0 calc(1*var(--u)) calc(3*var(--u)) #000c}
#sv-gm .gm-says .nm{font:700 calc(1.8*var(--u)) 'Cinzel',serif;color:#e8c96f;letter-spacing:.1em}
/* system */
#sv-gm .gm-sys{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.2*var(--u));align-content:start}#sv-gm .gm-sys .full{grid-column:1/-1}#sv-gm .gm-set{display:flex;align-items:center;justify-content:space-between;gap:calc(1.2*var(--u));margin:calc(.9*var(--u)) 0;font-size:calc(1.9*var(--u))}#sv-gm .gm-set input[type=range]{flex:0 0 55%;accent-color:#c9a45c;height:calc(3*var(--u))}
#sv-gm .gm-3{display:flex;flex-wrap:wrap;gap:calc(1*var(--u))}
@media (max-height:420px){#sv-gm h2{font-size:calc(2.6*var(--u))}}
@media (orientation:portrait){#sv-gm .gm-body{flex-direction:column}#sv-gm .gm-mapside,#sv-gm .gm-list,#sv-gm .gm-who{flex:0 0 auto}#sv-gm .gm-rel{flex-direction:column}#sv-gm .gm-sys{grid-template-columns:1fr}#sv-gm .gm-prof{grid-template-columns:1fr;grid-template-areas:'head' 'acts' 'stats' 'rom' 'mem'}#sv-gm .gm-tab span.t{display:none}}`;

  /* ---------------------------------------------------------------- tabs ---------------------------------------------------------------- */
  function mapTab(c) {
    const host = h('div', { class: 'gm-map' }), t = S.quests.tracked(), side = h('div', { class: 'gm-col gm-mapside' },
      h('div', { class: 'gm-card' }, h('h3', { text: 'Objective' }), h('p', { text: t ? S.fmt(t.text) : 'Nothing to do right now.' })),
      h('div', { class: 'gm-card' }, h('h3', { text: 'Legend' }),
        h('div', { class: 'gm-leg' }, h('i', { style: 'background:#e0b255;transform:rotate(45deg) scale(.7)' }), 'Main quest'), h('div', { class: 'gm-leg' }, h('i', { style: 'background:#8ec97a;transform:rotate(45deg) scale(.7)' }), 'Side quest'),
        h('div', { class: 'gm-leg' }, h('i', { style: 'background:#8fb2cc;border-radius:50%' }), 'People'), h('div', { class: 'gm-leg' }, h('i', { style: 'background:#fff;clip-path:polygon(50% 0,100% 100%,50% 75%,0 100%)' }), 'You')),
      h('div', { class: 'gm-3' }, h('button', { type: 'button', class: 'gm-btn', text: '+', 'aria-label': 'Zoom in', onclick: () => S.map.zoom(1.35) }), h('button', { type: 'button', class: 'gm-btn', text: '−', 'aria-label': 'Zoom out', onclick: () => S.map.zoom(1 / 1.35) }), h('button', { type: 'button', class: 'gm-btn', text: 'Centre on me', onclick: () => S.map.center() })),
      h('p', { class: 'dim it', style: 'font-size:calc(1.6*var(--u))', text: 'Drag to move. Pinch to zoom.' }));
    c.append(host, side); setTimeout(() => { if (tab === 'map' && el && !el.hidden) S.map.embed(host); }, 0);
  }
  function missionsTab(c) {
    const Q = S.quests, st = S.state.quests, ids = Object.keys(st).filter(id => Q.def(id)), by = f => ids.filter(f).sort((a, b) => (Q.def(a).kind === 'main' ? 0 : 1) - (Q.def(b).kind === 'main' ? 0 : 1));
    const active = by(id => st[id].status === 'active'), done = by(id => st[id].status === 'done'), all = active.concat(done);
    if (!all.length) { c.append(h('div', { class: 'gm-card', style: 'flex:1' }, h('p', { class: 'dim it', text: 'No missions yet.' }))); return; }
    if (!selMission || all.indexOf(selMission) < 0) selMission = active[0] || all[0];
    const list = h('div', { class: 'gm-col gm-list' }), det = h('div', { class: 'gm-col gm-det' });
    const grp = (title, arr, tag) => { if (!arr.length) return; list.append(h('h3', { text: title })); arr.forEach(id => { const d = Q.def(id), n = d.objectives.filter(o => st[id].done[o.id]).length; list.append(h('button', { type: 'button', class: 'gm-row' + (id === selMission ? ' on' : ''), onclick: () => { selMission = id; render(); } }, h('span', null, h('span', { class: 'gm-tag ' + (tag === 'done' ? 'done' : d.kind === 'main' ? 'main' : 'side'), text: tag === 'done' ? 'DONE' : d.kind === 'main' ? 'MAIN' : 'SIDE' }), h('b', { text: d.title }), h('small', { text: n + ' / ' + d.objectives.length + ' objectives' })))); }); };
    grp('Active', active, 'a'); grp('Completed', done, 'done');
    const id = selMission, d = Q.def(id), q = st[id], cur = Q.current(id), r = d.reward || {}, bits = [];
    if (r.coins) bits.push(r.coins + ' coins'); if (r.xp) bits.push(r.xp + ' XP'); Object.keys(r.items || {}).forEach(k => bits.push((r.items[k] > 1 ? r.items[k] + ' × ' : '') + S.items.CAT[k].name));
    det.append(h('div', { class: 'gm-card' }, h('span', { class: 'gm-tag ' + (q.status === 'done' ? 'done' : d.kind === 'main' ? 'main' : 'side'), text: q.status === 'done' ? 'COMPLETED' : d.kind === 'main' ? 'MAIN QUEST' : 'SIDE QUEST' }), h('h2', { text: d.title }), h('p', { class: 'dim it', text: S.fmt(d.summary || '') })),
      h('div', { class: 'gm-card' }, h('h3', { text: 'Objectives' }), h('ul', { class: 'gm-obj' }, d.objectives.map(o => h('li', { class: q.done[o.id] ? 'done' : '' }, h('span', { class: 'gm-ck', text: q.done[o.id] ? '✓' : '' }), h('span', { text: S.fmt(o.text) + (cur && cur.id === o.id && q.status === 'active' ? '  ← now' : '') }))))),
      h('div', { class: 'gm-card' }, h('h3', { text: q.status === 'done' ? 'Reward received' : 'Reward' }), h('p', { text: bits.length ? bits.join('  ·  ') : 'Experience for finishing it.' })));
    c.append(list, det);
  }
  const GLYPH = { bread: '🍞', tea: '🍃', flower: '✿', trinket: '◈', book: '▤', whetstone: '▰' };
  function inventoryTab(c) {
    const I = S.items, cats = h('div', { class: 'gm-chips' }, I.CATS.map(k => h('button', { type: 'button', class: 'gm-chip' + (k === invCat ? ' on' : ''), text: k + ' (' + (k === 'Equipment' ? equipped().length : I.list(k).length) + ')', onclick: () => { invCat = k; selInv = null; render(); } })));
    const left = h('div', { class: 'gm-col', style: 'flex:1 1 auto;gap:calc(1.2*var(--u))' }, cats), right = h('div', { class: 'gm-col', style: 'flex:0 0 32%' });
    let items = invCat === 'Equipment' ? equipped() : I.list(invCat);
    if (!items.length) left.append(h('div', { class: 'gm-card' }, h('p', { class: 'dim it', text: invCat === 'Equipment' ? 'No equipment.' : 'Nothing here yet. Items come from quests and from people who trust you.' })));
    else { if (!selInv || !items.some(x => x.id === selInv)) selInv = items[0].id; left.append(h('div', { class: 'gm-grid' }, items.map(x => h('button', { type: 'button', class: 'gm-slot' + (x.id === selInv ? ' on' : ''), onclick: () => { selInv = x.id; render(); } }, h('span', { class: 'gm-glyph', text: x.glyph || GLYPH[x.id] || x.name[0] }), x.name, x.n > 1 ? h('span', { class: 'n', text: '×' + x.n }) : null)))); }
    const it = items.find(x => x.id === selInv);
    right.append(h('div', { class: 'gm-card' }, it ? [h('h2', { text: it.name }), h('p', { class: 'dim', text: it.cat }), h('p', { text: it.desc }), it.use ? h('button', { type: 'button', class: 'gm-btn pri', text: 'Use', onclick: () => { const r = I.use(it.id); if (S.ui && r.text) S.ui.toast(r.text); render(); } }) : it.gift ? h('p', { class: 'dim it', text: 'Give it from the Relationships page.' }) : null] : h('p', { class: 'dim it', text: 'Select an item.' })),
      h('div', { class: 'gm-card' }, h('h3', { text: 'Purse' }), h('p', null, svg('coin'), ' ', h('b', { text: I.coins() + ' coins' })), h('p', { class: 'dim it', style: 'font-size:calc(1.6*var(--u))', text: 'Earned from missions.' })));
    c.append(left, right);
  }
  function equipped() {
    const T = S.teen, pl = S.state.player || {}, o = T && T.OUTFITS && T.OUTFITS[(pl.look && pl.look.outfit) | 0];
    return o ? [{ id: 'outfit', name: o.name, cat: 'Equipment', desc: 'Your current clothing. It is worn now.', glyph: '▥', n: 1 }] : [];
  }
  function characterTab(c) {
    const pl = S.state.player || {}, I = S.items, D = root.__hudData ? root.__hudData() : { hp: 100, hpMax: 100 }, sp = S.hud ? S.hud.sp() : 100, sn = I.levelSpan(), T = S.teen, o = equipped()[0];
    const portrait = h('div', { class: 'gm-seal', style: 'width:calc(15*var(--u));height:calc(15*var(--u));font-size:calc(7*var(--u))' + (root.__hudPortrait ? ';background-image:url("' + root.__hudPortrait + '")' : ''), text: root.__hudPortrait ? '' : (pl.name || '?')[0] });
    const bar = (cls, ic, lb, v, m) => h('div', { class: 'gm-stat', style: 'grid-template-columns:calc(3.4*var(--u)) 1fr' }, svg(ic), h('div', null, h('div', { class: 'tp' }, h('span', { text: lb }), h('b', { text: Math.ceil(v) + ' / ' + m })), h('div', { class: 'gm-bar ' + cls }, h('b', { style: 'width:' + Math.min(100, v / m * 100) + '%' }))));
    const fr = S.life ? S.life.list().length : 0, qd = Object.keys(S.state.quests).filter(id => S.state.quests[id].status === 'done').length, mins = Math.round((S.state.playSec || 0) / 60);
    c.append(h('div', { class: 'gm-col', style: 'flex:0 0 30%;align-items:center;gap:calc(1.2*var(--u))' }, portrait, h('h2', { text: (pl.name || 'You').toUpperCase() }), h('span', { class: 'gm-lvl', text: 'Level ' + I.level() })),
      h('div', { class: 'gm-col', style: 'flex:1 1 auto;gap:calc(1.2*var(--u))' },
        h('div', { class: 'gm-card' }, h('h3', { text: 'Condition' }), bar('hp', 'hp', 'Health', D.hp, D.hpMax), bar('sp', 'sp', 'Stamina', sp, 100)),
        h('div', { class: 'gm-card' }, h('h3', { text: 'Experience' }), h('div', { class: 'tp', style: 'display:flex;justify-content:space-between;font-size:calc(1.8*var(--u))' }, h('span', { text: 'Level ' + I.level() }), h('b', { text: sn.at + ' / ' + sn.need + ' XP to level ' + (I.level() + 1) })), h('div', { class: 'gm-bar' }, h('b', { style: 'width:' + (sn.at / sn.need * 100) + '%' })), h('p', { class: 'dim it', style: 'font-size:calc(1.6*var(--u))', text: 'Gained from missions and from deepening friendships.' })),
        h('div', { class: 'gm-card' }, h('h3', { text: 'Profile' }), h('p', { html: '' }, 'Gender: ', cap(pl.gender === 'f' ? 'Female' : 'Male'), '  ·  Voice: ', cap(pl.voice || 'steady'), '  ·  Difficulty: ', cap(pl.difficulty || 'soldier')), h('p', null, 'Clothing: ', o ? o.name : '—'), h('p', null, 'People known: ' + fr + '  ·  Missions completed: ' + qd + '  ·  Time played: ' + (mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' min')))));
  }
  const cap = s => String(s).replace(/^./, x => x.toUpperCase());

  /* ---- relationships (the list, a profile with the real figures, memories and what you can do) ---- */
  const nearby = e => { try { const n = S.crowd && S.crowd.byId && S.crowd.byId(e.id), G = S.debug && S.debug.G; if (!n || !G || !G.ready()) return null; const p = G.pos(); return Math.hypot(n.x - p.x, n.z - p.z) <= 7 ? n : null; } catch (x) { return null; } };
  const portraitEl = (e, cls, size) => h('span', { class: 'gm-seal ' + (cls || ''), style: e.pic ? 'background-image:url("' + e.pic + '")' : '', text: e.pic ? '' : (e.first || e.name || '?')[0] });
  function relTab(c) {
    const L = S.life, list = L.list(), wrap = h('div', { class: 'gm-rel' });
    if (!list.length) { c.append(h('div', { class: 'gm-card', style: 'flex:1' }, h('h2', { text: 'Relationships' }), h('p', { class: 'dim it', text: 'No one knows you yet. Talk to the people of the district a little each day; friendships grow slowly and are earned.' }))); return; }
    if (!selPerson || !list.some(e => e.id === selPerson)) selPerson = list[0].id;
    const lcol = h('div', { class: 'gm-col gm-who', style: 'gap:calc(.8*var(--u))' }); list.forEach(e => lcol.append(h('button', { type: 'button', class: 'gm-row' + (e.id === selPerson ? ' on' : ''), onclick: () => { selPerson = e.id; panel = null; render(); } }, portraitEl(e), h('span', { style: 'flex:1;min-width:0' }, h('b', { text: e.name }), h('small', { text: L.stageLabel(e) })), L.romStage(e) >= 0 ? svg('aff', '') : null)));
    const e = L.get(selPerson), k = L.stageOf(e), nx = L.nextLevel(e), sc = L.score(e), rom = L.romanceOpen(e), rk = L.romStage(e), near = nearby(e), P = L.profile(e);
    const stat = (id, lb, ic, lock) => h('div', { class: 'gm-stat ' + (id === 'aff' ? 'aff ' : '') + (lock ? 'lock' : '') }, svg(lock ? 'lock' : ic), h('div', null, h('div', { class: 'tp' }, h('span', { text: lb })), h('div', { class: 'gm-bar ' + (id === 'aff' ? 'aff' : '') }, h('b', { style: 'width:' + (lock ? 0 : Math.round(e[id])) + '%' }))), h('span', { text: lock ? '—' : String(Math.round(e[id])) }));
    const head = h('div', { class: 'gm-card a-head gm-head' }, portraitEl(e), h('div', { style: 'flex:1;min-width:0' }, h('h2', { text: e.name }), h('p', { class: 'dim', text: [e.age === 'child' ? 'Child' : e.age === 'elder' ? 'Elder' : 'Adult', e.occ ? cap(e.occ) : '', P.trait].filter(Boolean).join(' · ') + ' · ' + L.moodLabel(e) }),
      h('span', { class: 'gm-lvl', text: L.STAGES[k].label }), h('div', { style: 'display:flex;align-items:center;gap:calc(1*var(--u));margin-top:calc(.8*var(--u))' }, h('div', { class: 'gm-bar', style: 'flex:1' }, h('b', { style: 'width:' + Math.round(L.progress(e) * 100) + '%' })), h('small', { class: 'dim', text: nx ? sc + ' / ' + nx.score : 'Highest bond' })), nx ? h('p', { class: 'dim it', style: 'font-size:calc(1.6*var(--u))', text: 'Next: ' + nx.label + '. ' + L.nextHint(e) }) : null));
    const stats = h('div', { class: 'gm-card a-stats' }, h('h3', { text: 'Relationship' }), stat('fam', 'Familiarity', 'fam'), stat('trust', 'Trust', 'trust'), stat('resp', 'Respect', 'resp'), stat('aff', 'Affection', 'aff', !rom || (rk < 0 && e.status === 'none' && e.fr < 55)));
    const romCard = h('div', { class: 'gm-card a-rom' }, h('h3', { text: 'Romance' }), rom ? [h('p', { text: rk >= 0 ? L.romLabel(e) : 'Nothing yet — friendship comes first.' }), h('div', { class: 'gm-track' }, L.ROM.map((nm, i) => h('div', { class: i <= rk ? 'on' : i === rk + 1 ? 'nx' : '', text: nm })))] : h('p', { class: 'dim it', text: !L.adult() ? 'Romance and family come later in life. For now, friendships.' : e.age !== 'adult' ? 'Not an option for this person.' : 'Not an option for this person.' }));
    const mem = h('div', { class: 'gm-card a-mem' }, h('h3', { text: 'Memories' }), e.mem.length ? h('div', { class: 'gm-mem' }, e.mem.slice().reverse().slice(0, 8).map(m => h('div', { class: 'gm-m' }, h('div', { class: 'im', style: m.img ? 'background-image:url("' + m.img + '")' : '', text: m.img ? '' : '·' }), h('div', { class: 'tx' }, h('div', { text: m.t }), h('small', { text: 'Day ' + m.d }))))) : h('p', { class: 'dim it', text: 'No memories yet. Talk, share a meal, spend time together.' }));
    const acts = h('div', { class: 'gm-card a-acts' }, h('h3', { text: 'Interaction options' }), near ? null : h('p', { class: 'dim it', style: 'font-size:calc(1.6*var(--u))', text: e.name + ' is not close enough. Find them in the district to talk or spend time.' }));
    const opt = (ic, lb, sub, ok, run) => acts.append(h('button', { type: 'button', class: 'gm-act' + (ok ? '' : ' off'), onclick: run }, svg(ic), h('span', { style: 'flex:1' }, lb, sub ? h('small', { text: sub }) : null)));
    const can = kind => { const r = L.can(e, kind); return r; };
    opt('talk', 'Talk', near ? 'Start a conversation' : 'Not nearby', !!near, () => { const n = nearby(e); if (!n) return; GM.close(); setTimeout(() => { const it = S.crowd.interactions.find(x => x.id === 'talk'); if (it) it.run(n); }, 120); });
    [['life', 'Ask about their life', 'life'], ['spend', 'Spend time together', 'time']].forEach(([kind, lb, ic]) => { const r = can(kind); if (r.hide && !r.done) return; opt(ic, lb, r.done ? 'Already today' : !near ? 'Not nearby' : r.ok ? '' : r.why, !!near && r.ok, () => doAct(e, kind)); });
    { const r = can('gift'), have = S.items.gifts(); opt('gift', 'Give gift', !near ? 'Not nearby' : r.ok ? have.length + ' in your bag' : r.why, !!near && r.ok, () => { panel = { kind: 'gift', id: e.id }; render(); }); }
    L.menu(e).filter(m => ['train', 'eat', 'invite', 'confess', 'date', 'propose', 'marry'].indexOf(m.kind) >= 0).forEach(m => opt(m.kind === 'confess' || m.kind === 'date' || m.kind === 'propose' || m.kind === 'marry' ? 'aff' : 'time', m.label, !near ? 'Not nearby' : m.ok ? '' : m.why, !!near && m.ok, () => doAct(e, m.kind)));
    const prof = h('div', { class: 'gm-col', style: 'flex:1 1 auto' }, h('div', { class: 'gm-prof' }, head, stats, romCard, mem, acts));
    wrap.append(lcol, prof); c.append(wrap);
    if (panel && panel.id === e.id) c.append(panel.kind === 'gift' ? giftPanel(e) : sayPanel(panel));
  }
  function giftPanel(e) {
    const L = S.life, gs = S.items.gifts(), b = h('div', { class: 'gm-says' }, h('div', { class: 'nm', text: 'GIVE A GIFT TO ' + e.name.toUpperCase() }), h('div', { class: 'gm-chips', style: 'margin:calc(1*var(--u)) 0' }, gs.map(g => h('button', { type: 'button', class: 'gm-chip', text: g.name + ' ×' + g.n, onclick: () => doAct(e, 'gift', g.id) }))), h('button', { type: 'button', class: 'gm-btn', text: 'Cancel', onclick: () => { panel = null; render(); } }));
    return b;
  }
  function sayPanel(p) { return h('div', { class: 'gm-says' }, h('div', { class: 'nm', text: p.who }), p.narr ? h('p', { class: 'dim it', text: p.narr }) : null, p.say ? h('p', { text: '“' + p.say + '”' }) : null, h('button', { type: 'button', class: 'gm-btn pri', text: 'Continue', onclick: () => { panel = null; render(); } })); }
  function doAct(e, kind, arg) {
    const n = nearby(e); if (!n) { panel = { id: e.id, who: e.name, narr: 'They are not close enough.' }; render(); return; }
    const r = S.life.perform(n, kind, arg); const ja = S.voice && S.voice.settings && S.voice.settings.on;
    panel = { id: e.id, who: e.name.toUpperCase(), narr: r.ok ? (r.narr || '') : (r.why || ''), say: r.ok && r.say ? r.say.en : null }; render();
    try { if (r.ok && r.say && S.voice && S.voice.speak && ja) S.voice.speak(r.say.ja, { npc: n }); } catch (x) { }
  }

  /* ---- system ---- */
  function systemTab(c) {
    const UI = S.ui, Au = S.audio, Gx = root.GFX, API_ = API(), chips = (opts, get, set) => h('div', { class: 'gm-chips' }, opts.map(([v, t]) => h('button', { type: 'button', class: 'gm-chip' + (get() === v ? ' on' : ''), text: t, onclick: () => { set(v); render(); } })));
    const rng = (lb, get, set, min, max, step) => h('div', { class: 'gm-set' }, h('span', { text: lb }), h('input', { type: 'range', min, max, step: step || 1, value: get(), 'aria-label': lb, oninput: ev => set(+ev.target.value) }));
    const gfx = Gx && Gx.E ? h('div', { class: 'gm-card' }, h('h3', { text: 'Graphics' }), chips(['auto', 'low', 'medium', 'high', 'ultra'].map(k => [k, cap(k)]), () => Gx.auto ? 'auto' : Gx.tier, k => Gx.set(k)), h('p', { class: 'dim it', style: 'font-size:calc(1.6*var(--u))', text: 'Auto picks what your device can hold.' })) : null;
    const aud = h('div', { class: 'gm-card' }, h('h3', { text: 'Audio' }), rng('Master volume', () => Math.round(Au.settings.vol * 100), v => Au.setVolume('vol', v / 100), 0, 100), rng('Music', () => Math.round(Au.settings.music * 100), v => Au.setVolume('music', v / 100), 0, 100), rng('Sound effects', () => Math.round(Au.settings.sfx * 100), v => Au.setVolume('sfx', v / 100), 0, 100),
      h('div', { class: 'gm-set' }, h('span', { text: 'Sound' }), chips([[false, 'On'], [true, 'Muted']], () => !!Au.settings.muted, v => Au.setMuted(v))),
      S.voice && S.voice.supported && S.voice.supported() ? h('div', { class: 'gm-set' }, h('span', { text: 'Japanese voices' }), chips([[true, 'On'], [false, 'Off']], () => S.voice.settings.on, v => S.voice.setOn(v))) : null);
    const ctl = h('div', { class: 'gm-card' }, h('h3', { text: 'Controls & display' }), rng('Camera sensitivity', () => Math.round((UI.settings.camSens || 1) * 100), v => { UI.settings.camSens = v / 100; root.__camSens = v / 100; UI.saveSettings(); }, 40, 220, 5),
      h('div', { class: 'gm-set' }, h('span', { text: 'HUD' }), chips([[true, 'Shown'], [false, 'Hidden']], () => UI.settings.hud !== false, v => { UI.settings.hud = v; doc.body.classList.toggle('sv-hud-off', !v); UI.saveSettings(); })),
      h('div', { class: 'gm-set' }, h('span', { text: 'Text speed' }), chips(['slow', 'normal', 'fast', 'instant'].map(k => [k, cap(k)]), () => UI.settings.textSpeed, v => { UI.settings.textSpeed = v; UI.saveSettings(); })),
      h('div', { class: 'gm-set' }, h('span', { text: 'Screen shake' }), chips([[true, 'On'], [false, 'Off']], () => UI.settings.shake, v => { UI.settings.shake = v; UI.saveSettings(); })));
    const game = h('div', { class: 'gm-card full' }, h('h3', { text: 'Game' }), h('div', { class: 'gm-3' },
      h('button', { type: 'button', class: 'gm-btn pri', text: 'Resume', onclick: () => GM.close(true) }), h('button', { type: 'button', class: 'gm-btn', text: 'Save game', onclick: () => API_.save && API_.save() }), h('button', { type: 'button', class: 'gm-btn', text: 'Load game', onclick: () => API_.load && API_.load() }),
      h('button', { type: 'button', class: 'gm-btn', text: 'Move me to my objective', onclick: () => API_.stuck && API_.stuck() }), h('button', { type: 'button', class: 'gm-btn', text: 'Credits', onclick: () => API_.credits && API_.credits() }), h('button', { type: 'button', class: 'gm-btn', text: 'Return to title', onclick: () => API_.title && API_.title() })), h('p', { class: 'dim it', style: 'font-size:calc(1.6*var(--u))', text: 'Progress is autosaved when you return to the title.' }));
    c.append(h('div', { class: 'gm-col', style: 'flex:1 1 auto' }, h('div', { class: 'gm-sys' }, gfx, aud, ctl, game)));
  }

  /* ---------------------------------------------------------------- shell ---------------------------------------------------------------- */
  function render() {
    if (!el) return; const keepScroll = []; body.querySelectorAll('.gm-col').forEach(x => keepScroll.push(x.scrollTop));
    if (tab !== 'map') S.map.release(); body.textContent = '';
    el.querySelectorAll('.gm-tab').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); el.querySelector('.gm-coins b').textContent = String(S.items.coins());
    ({ map: mapTab, missions: missionsTab, inventory: inventoryTab, character: characterTab, relationships: relTab, system: systemTab })[tab](body);
    body.querySelectorAll('.gm-col').forEach((x, i) => { if (keepScroll[i]) x.scrollTop = keepScroll[i]; });
  }
  function build() {
    if (el) return; const st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st);
    body = h('div', { class: 'gm-body' });
    el = h('div', { id: 'sv-gm', role: 'dialog', 'aria-label': 'Menu', hidden: true },
      h('div', { class: 'gm-nav' }, h('div', { class: 'gm-tabs', role: 'tablist' }, TABS.map(([id, lb]) => h('button', { type: 'button', class: 'gm-tab', role: 'tab', 'data-t': id, onclick: () => GM.go(id) }, svg(id), h('span', { class: 't', text: lb })))),
        h('div', { class: 'gm-coins' }, svg('coin'), h('b', { text: '0' })), h('button', { type: 'button', class: 'gm-x', 'aria-label': 'Close the menu', onclick: () => GM.close(true) }, svg('close'))), body);
    doc.body.appendChild(el);
    doc.addEventListener('keydown', ev => {
      if (!GM.isOpen()) return; const c = ev.code, k = { KeyM: 'map', KeyJ: 'missions', KeyI: 'inventory', KeyC: 'character', KeyL: 'relationships' }[c];
      if (c === 'Escape' || c === 'KeyP') { ev.preventDefault(); ev.stopPropagation(); if (panel) { panel = null; render(); } else GM.close(true); }
      else if (k && !/^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) { ev.preventDefault(); ev.stopPropagation(); GM.go(k); }
      else if (c === 'KeyQ' || c === 'KeyE' || c === 'BracketLeft' || c === 'BracketRight') { ev.preventDefault(); ev.stopPropagation(); const i = TABS.findIndex(t => t[0] === tab), d = (c === 'KeyQ' || c === 'BracketLeft') ? -1 : 1; GM.go(TABS[(i + d + TABS.length) % TABS.length][0]); }
    }, true);
  }
  GM.go = t => { if (!el || tab === t && !el.hidden) return; tab = last = t; panel = null; render(); };
  GM.open = t => { build(); hookSnap(); tab = last = (t && TABS.some(x => x[0] === t)) ? t : last; panel = null; el.hidden = false; hidden = false; render(); };
  GM.tab = () => tab;
  GM.isOpen = () => !!(el && !el.hidden);
  GM.hide = () => { if (el) { S.map.release(); el.hidden = true; } };          // the saves screen takes over for a moment
  GM.close = call => { if (el) { S.map.release(); el.hidden = true; } panel = null; if (call !== false && call && API().resume) API().resume(); };
  if (typeof module !== 'undefined' && module.exports) module.exports = GM;
})(typeof window !== 'undefined' ? window : globalThis);
