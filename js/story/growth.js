/* Ashes of the Walls — growing up.
   Your character is 13 when the story opens and becomes an adult as the years pass. Age is a number saved with the game (S.state.growth.age, in years) that moves on
   with the time you play (one year every four hours of play) and with the story (S.growth.addYears(n), also the quest effect {"op":"age","value":n}).
   What changes with it is real, on the same body, rig and animations (teen.js reads look.age / hairLen / beard):
     height   .80 of the adult height at 13 growing to full height at about 19.5, so the character is visibly taller each year
     build    shoulders and chest widen with age, and with training (strength, endurance, vigor levels from vitals.js): a trained body stands broader and more defined
     head     the head reads smaller against the body as the proportions mature
     hair     grows longer by stages (it steps to the next longer hairstyle of the same family) until you trim it at the mirror in your room
     beard    some men grow stubble from about 15 and a fuller beard from about 17; shave it at the mirror (the beard geometry ships in the face packs, see teen.js)
   The look object stays the single source of truth: growth only writes age, hairLen, beard and trainK into the player's look and re-dresses the live actor. */
(function (root) {
  'use strict';
  const S = root.STORY, Gr = S.growth = {}, doc = root.document;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  Gr.START = 13; Gr.ADULT = 19.5; Gr.HOURS_PER_YEAR = 4;                       // hours of play per year of age
  Gr.HAIR_STEP = .45;                                                          // years for the hair to reach its next length
  const st = () => { const s = S.state; if (!s.growth) s.growth = { age: Gr.START, hairT: 0, cutAge: Gr.START, shaveAge: -9, aff: null }; const g = s.growth; if (g.age == null) g.age = Gr.START; if (g.hairT == null) g.hairT = 0; return g; };
  Gr.age = () => st().age;
  Gr.ease = age => { const t = clamp((age - Gr.START) / (Gr.ADULT - Gr.START), 0, 1); return t * t * (3 - 2 * t); };
  const affinity = () => { const g = st(); if (g.aff == null) { const p = S.state.player || {}, seed = (p.destinySeed | 0) || 1; let x = (seed * 2654435761 + 977) >>> 0; x ^= x >>> 13; x = Math.imul(x, 1274126177) >>> 0; g.aff = (x % 1000) / 1000; } return g.aff; };
  Gr.STYLES = ['Full beard', 'Goatee', 'Royal', 'Circle beard', 'Mutton chops', 'Chin strap', 'Chevron moustache', 'Original moustache', 'Balbo', 'Anchor'];   // prim index = 2 + position
  Gr.beardStyle = () => { const g = st(); if (g.style == null) { const p = S.state.player || {}, seed = (p.destinySeed | 0) || 1; let x = (seed * 1597334677 + 31) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; g.style = x % 10; } return g.style; };
  Gr.trainK = () => { try { const V = S.vit; if (!V || !V.attr) return 0; const s = V.attr('str') + V.attr('end') + V.attr('vig'), max = 3 * (V.MAXLV || 10); return clamp((s - 3) / (max - 3), 0, 1); } catch (e) { return 0; } };
  Gr.beardStage = () => {                                                      // men only: stubble from ~15, a fuller beard from ~17, depending on the character's own nature; resets when shaved
    const p = S.state.player, g = st(); if (!p || p.gender === 'f' || (S.teen && S.teen.isFemale && p.look && S.teen.isFemale(p.look))) return 0;
    const a = g.age - (g.shaveAge > -9 ? g.shaveAge : 0), base = g.shaveAge > -9 ? a : g.age, aff = affinity(); if (base < 0) return 0;
    const need1 = g.shaveAge > -9 ? .12 : 15 - (aff - .5) * 1.2, need2 = g.shaveAge > -9 ? .7 : 17.2 - (aff - .5) * 1.6;
    return base >= need2 && aff > .4 ? 2 : base >= need1 && aff > .22 ? 1 : 0;
  };
  Gr.hairLen = () => { const g = st(); return clamp(Math.floor((g.age - g.cutAge) / Gr.HAIR_STEP), 0, 3); };
  Gr.label = () => { const a = st().age, y = Math.floor(a); return y + ' years'; };
  /* write the growth into the player's look; returns true when something visible changed */
  Gr.sync = function (force) {
    const p = S.state && S.state.player; if (!p || !p.look) return false; const L = p.look, g = st(), hl = Gr.hairLen(), bd = Gr.beardStage(), tk = Math.round(Gr.trainK() * 20) / 20, age = Math.round(g.age * 40) / 40;
    const ch = L.age !== age || L.hairLen !== hl || L.beard !== bd || L.beardStyle !== 2 + Gr.beardStyle() || L.trainK !== tk; if (!ch && !force) return false;
    L.age = age; L.hairLen = hl; L.beard = bd; L.beardStyle = 2 + Gr.beardStyle(); L.trainK = tk; return true;
  };
  Gr.dress = function () {                                                     // re-dress the live player actor from the saved look
    const a = S.actors && S.actors.player, p = S.state && S.state.player; if (!a || !p || !p.look || !S.teen || !S.teen.apply) return;
    if (S.house && S.house.undressed && S.house.undressed()) return; try { S.teen.apply(a, p.look, p.wear); } catch (e) { console.warn('[growth]', e); }
  };
  Gr.addYears = function (n, quiet) {
    const g = st(), before = Math.floor(g.age); g.age = Math.min(60, g.age + (+n || 0)); const ch = Gr.sync(true); if (ch) Gr.dress(); if (!quiet && S.ui && S.ui.toast && Math.floor(g.age) > before) S.ui.toast('You are ' + Math.floor(g.age) + ' now.', 3600);
    S.emit('growth:age', g.age);
  };
  let acc = 0;
  Gr.tick = function (dt) {                                                    // called from the main loop while playing
    const s = S.state; if (!s || !s.player || !(dt > 0)) return; const g = st(); g.age += dt / (Gr.HOURS_PER_YEAR * 3600); acc += dt; if (acc < 3) return; acc = 0;
    const b0 = Gr.beardStage(), h0 = Gr.hairLen(); if (Gr.sync(false)) { Gr.dress(); const b1 = Gr.beardStage(), h1 = Gr.hairLen(); if (S.ui && S.ui.toast) { if (b1 > b0 && b1 === 1) S.ui.toast('Stubble is shadowing your jaw. You can shave at the mirror in your room.', 4200); else if (b1 > b0) S.ui.toast('Your beard is coming in properly now.', 3600); else if (h1 > h0 && h1 === 2) S.ui.toast('Your hair is getting long. Trim it at the mirror in your room if you like.', 4200); } }
  };
  Gr.cutHair = function () { const g = st(); g.cutAge = g.age; if (Gr.sync(true)) Gr.dress(); return true; };
  Gr.trimBeard = function () { const g = st(); g.style = (Gr.beardStyle() + 1) % 10; if (Gr.sync(true)) Gr.dress(); return Gr.STYLES[g.style]; };      // reshape the beard into the next style
  Gr.shave = function () { const g = st(); g.shaveAge = g.age; if (Gr.sync(true)) Gr.dress(); return true; };
  /* the mirror in your room: two small buttons while you look at yourself */
  let mb = null;
  function mirrorUI(on) {
    if (!doc) return; if (!mb) {
      const css = doc.createElement('style'); css.textContent = '.gr-mir{position:fixed;right:calc(env(safe-area-inset-right,0px) + 18px);top:50%;transform:translateY(-50%);z-index:45;display:none;flex-direction:column;gap:9px;font-family:"Barlow Condensed",system-ui,sans-serif}.gr-mir.on{display:flex}.gr-mir .n{color:#e5c77a;font:600 13px/1 "Barlow Condensed",sans-serif;letter-spacing:.16em;text-align:right;text-shadow:0 1px 3px #000}.gr-mir button{min-height:42px;padding:0 20px;border:1px solid #c9a45c;background:linear-gradient(180deg,rgba(139,42,32,.95),rgba(80,22,16,.95));color:#fff1d0;font:600 15px "Barlow Condensed",sans-serif;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;touch-action:manipulation}.gr-mir button[disabled]{opacity:.4}'; doc.head.appendChild(css);
      mb = doc.createElement('div'); mb.className = 'gr-mir'; doc.body.appendChild(mb);
    }
    mb.classList.toggle('on', !!on); if (!on) return; mb.textContent = ''; const g = st(), n = doc.createElement('div'); n.className = 'n'; n.textContent = Gr.label().toUpperCase(); mb.append(n);
    const mk = (t, dis, fn) => { const b = doc.createElement('button'); b.type = 'button'; b.textContent = t; b.disabled = dis; b.onclick = e => { e.stopPropagation(); fn(); mirrorUI(true); }; mb.append(b); };
    mk('Trim hair', Gr.hairLen() === 0, () => { Gr.cutHair(); S.ui && S.ui.toast && S.ui.toast('Trimmed.', 1800); });
    mk('Trim beard: ' + Gr.STYLES[(Gr.beardStyle() + 1) % 10], Gr.beardStage() < 2, () => { const n = Gr.trimBeard(); S.ui && S.ui.toast && S.ui.toast('Trimmed into a ' + n.toLowerCase() + '.', 2200); });
    mk('Shave', Gr.beardStage() === 0, () => { Gr.shave(); S.ui && S.ui.toast && S.ui.toast('Clean shaven.', 1800); });
    void g;
  }
  S.on('mirror:view', mirrorUI);
  S.on('state:loaded', () => { try { if (Gr.sync(false)) { /* applied when the actor is built */ } } catch (e) { } });
  S.on('state:reset', () => { acc = 0; });
  S.registerEffect && S.registerEffect('age', e => Gr.addYears(+e.value || 0));
  if (typeof module !== 'undefined' && module.exports) module.exports = Gr;
})(typeof window !== 'undefined' ? window : globalThis);
