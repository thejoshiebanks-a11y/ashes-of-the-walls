/* Ashes of the Walls — voices. Everybody speaks JAPANESE (as in the anime) through the phone's own Japanese speech voice (Web Speech API);
   the English line stays on screen as the subtitle. One voice at a time: a new line always cuts the previous one, nothing can overlap, and the music dips while someone talks.
   HONEST LIMIT: these are the device's text-to-speech voices (iOS: Kyoko / O-Ren / Otoya), not recorded actors. If the device has no Japanese voice nothing is spoken (the subtitles remain),
   because an English voice reading Japanese would only produce noise. */
(function (root) {
  'use strict';
  const S = root.STORY, V = S.voice = {};
  const syn = root.speechSynthesis, Utter = root.SpeechSynthesisUtterance;
  const store = { on: true };
  try { Object.assign(store, JSON.parse(root.localStorage.getItem('ashes_voice') || '{}')); } catch (e) { }
  V.settings = store;
  V.setOn = v => { store.on = !!v; try { root.localStorage.setItem('ashes_voice', JSON.stringify(store)); } catch (e) { } if (!v) V.stop(); };
  V.supported = () => !!(syn && Utter);
  let voices = [], tok = 0, cur = null, timer = 0, ducked = false;
  const load = () => { try { voices = (syn.getVoices() || []).filter(v => /^ja([-_]|$)/i.test(v.lang)); } catch (e) { voices = []; } };
  if (V.supported()) { load(); try { syn.addEventListener('voiceschanged', load); } catch (e) { syn.onvoiceschanged = load; } }
  V.available = () => V.supported() && voices.length > 0;
  V.voiceNames = () => voices.map(v => v.name);

  /* ---- who sounds like what: g = voice gender, p = pitch, r = rate. Story cast first, then anybody by age. ---- */
  const CAST = { narr: { g: 'm', p: .82, r: .9 }, eren: { g: 'm', p: 1.12, r: 1.08 }, armin: { g: 'm', p: 1.3, r: 1.02 }, mikasa: { g: 'f', p: .9, r: .94 }, hannes: { g: 'm', p: .74, r: .92 }, oswin: { g: 'm', p: .58, r: .8 }, marta: { g: 'f', p: .92, r: .96 } };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
  V.profile = (id, ex) => {
    if (CAST[id]) return CAST[id];
    if (id === 'anchor') { const a = S.state && S.state.player && S.state.player.anchor; return { g: a && a.gender === 'f' ? 'f' : 'm', p: a && a.gender === 'f' ? .95 : .85, r: .96 }; }
    const x = ex || {}, k = hash(String(id)), g = x.g === 'f' ? 'f' : 'm';
    if (x.age === 'child') return { g, p: 1.38 + k * .2, r: 1.06 };
    if (x.age === 'elder') return { g, p: (g === 'f' ? .78 : .55) + k * .1, r: .8 };
    return { g, p: (g === 'f' ? .92 : .72) + k * .24, r: .9 + k * .16 };
  };
  const FEM = /kyoko|o-?ren|nanami|haruka|ayumi|sayaka|mizuki|female|woman|premium.*f/i, MAL = /otoya|ichiro|keita|takumi|male(?!.*fe)|man\b/i;
  function pick(g) {
    if (!voices.length) return null;
    const want = g === 'f' ? FEM : MAL, hit = voices.filter(v => want.test(v.name));
    const pool = hit.length ? hit : voices; return pool.find(v => /enhanced|premium|siri/i.test(v.name)) || pool[0];
  }
  /* what the device should actually pronounce: names in katakana, no stage marks, no leftover braces */
  const SAY = { Eren: 'エレン', Armin: 'アルミン', Mikasa: 'ミカサ', Hannes: 'ハンネス', Marta: 'マルタ', Oswin: 'オズウィン', Garrison: '駐屯兵団', Levi: 'リヴァイ', Titan: '巨人', Titans: '巨人' };
  V.prep = t => { let s = S.fmt ? S.fmt(t) : String(t); for (const k in SAY) s = s.split(k).join(SAY[k]); return s.replace(/\{[^}]*\}/g, '').replace(/[…]+/g, '、').replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim(); };

  function duck(on) { if (on === ducked) return; ducked = on; try { if (S.audio && S.audio.duck) S.audio.duck(on ? .3 : 1, on ? .25 : .9); } catch (e) { } }
  V.stop = () => { tok++; clearTimeout(timer); cur = null; if (V.supported()) { try { syn.cancel(); } catch (e) { } } duck(false); };
  V.speaking = () => !!cur;
  /* speak(id, japaneseText, {g, age}) — returns false when nothing will be said */
  V.speak = (id, ja, ex) => {
    V.stop(); if (!store.on || !V.available() || !ja) return false;
    const text = V.prep(ja); if (!text) return false;
    const pr = V.profile(id, ex), me = ++tok;
    timer = setTimeout(() => {                                   // iOS drops a speak() that directly follows cancel(); a short gap makes it reliable
      if (me !== tok) return;
      const u = new Utter(text), v = pick(pr.g); if (v) u.voice = v; u.lang = (v && v.lang) || 'ja-JP';
      u.pitch = Math.max(.1, Math.min(2, pr.p * (pr.g === 'f' && v ? 1 : 1))); u.rate = Math.max(.5, Math.min(1.6, pr.r)); u.volume = 1;
      u.onstart = () => { if (me === tok) duck(true); };
      u.onend = u.onerror = () => { if (me === tok) { cur = null; duck(false); } };
      cur = u; try { syn.speak(u); } catch (e) { cur = null; duck(false); }
    }, 70);
    return true;
  };
  /* iOS only lets speech start after a tap: any first touch prepares the engine silently */
  V.unlock = () => { if (!V.supported() || V._u) return; V._u = 1; try { load(); const u = new Utter(' '); u.volume = 0; syn.speak(u); } catch (e) { } };
  if (root.addEventListener) root.addEventListener('pointerdown', V.unlock, { once: true, passive: true });
  if (typeof module !== 'undefined' && module.exports) module.exports = V;
})(typeof window !== 'undefined' ? window : globalThis);
