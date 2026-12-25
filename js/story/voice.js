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
  V.available = () => { if (!V.supported()) return false; if (!voices.length) load(); return voices.length > 0 };      // iOS fills its voice list late: look again every time until it is there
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
  const QUAL = v => (/premium/i.test(v.name) ? 3 : /enhanced|siri/i.test(v.name) ? 2 : /compact/i.test(v.name) ? -1 : 0) + (v.localService ? .1 : 0);
  function pick(g) {                                                  // the best-sounding installed Japanese voice of the wanted gender (enhanced / premium first)
    if (!voices.length) return null;
    const want = g === 'f' ? FEM : MAL, hit = voices.filter(v => want.test(v.name)), pool = (hit.length ? hit : voices).slice().sort((a, b) => QUAL(b) - QUAL(a)); return pool[0];
  }
  /* what the device should actually pronounce: names in katakana, no stage marks, no leftover braces */
  const SAY = { Eren: 'エレン', Armin: 'アルミン', Mikasa: 'ミカサ', Hannes: 'ハンネス', Marta: 'マルタ', Oswin: 'オズウィン', Garrison: '駐屯兵団', Levi: 'リヴァイ', Titan: '巨人', Titans: '巨人' };
  V.prep = t => { let s = S.fmt ? S.fmt(t) : String(t); for (const k in SAY) s = s.split(k).join(SAY[k]); return s.replace(/\{[^}]*\}/g, '').replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim(); };
  /* a line is spoken as short phrases (one breath each): long utterances are what makes phone speech stutter, stall or run on, and a phrase-by-phrase delivery
     lets the voice breathe, lift on a question, press on an exclamation and hang on a trailing "…" the way an actor does */
  V.chunks = (text, soft) => {
    const out = [], re = /[^。！？!?、…]+[。！？!?、…]*/g; let m, buf = '';
    const push = (t, end) => { t = t.replace(/[…]+/g, '').trim(); if (!t) return; const q = /[？?]/.test(end), x = /[！!]/.test(end), el = /…/.test(end), comma = /、/.test(end) && !q && !x && !el; out.push({ t: t.replace(/[。、]+$/g, ''), q, x, el, comma, last: false, gap: el ? 380 : q || x ? 250 : comma ? 110 : 230 }); };
    while ((m = re.exec(text))) { const piece = m[0], end = (piece.match(/[。！？!?、…]+$/) || [''])[0], body = piece.slice(0, piece.length - end.length); buf += body; if (/、/.test(end) && !/[。！？!?…]/.test(end) && (buf + '').length < (soft ? 18 : 7)) { buf += '、'; continue; } push(buf, end); buf = ''; }
    if (buf) push(buf, ''); if (out.length) { out[out.length - 1].last = true; out[out.length - 1].gap = 0; } return out;
  };
  const estDur = (ch, r) => ch.reduce((a, c) => a + c.t.length * .13 / Math.max(.6, r) + (c.gap || 0) / 1000, .12);
  function duck(on) { if (on === ducked) return; ducked = on; try { if (S.audio && S.audio.duck) S.audio.duck(on ? .28 : 1, on ? .2 : .9); } catch (e) { } }
  V.stop = () => { tok++; clearTimeout(timer); clearTimeout(V._wd); cur = null; if (V.supported()) { try { syn.cancel(); } catch (e) { } } duck(false); };
  V.speaking = () => !!cur;
  /* speak(id, japaneseText, {g, age}, onStart) — returns false when nothing will be said. onStart({dur}) is called the instant the first sound leaves the speaker (dur = estimated seconds
     for the whole line), so the subtitle can start in step with the voice instead of before or after it. */
  V.speak = (id, ja, ex, onStart, onEnd) => {
    V.stop(); if (!store.on || !V.available() || !ja) return false;
    const text = V.prep(ja); if (!text) return false; const ch = V.chunks(text); if (!ch.length) return false;
    if (/^ありがとう[。！]?$/.test(text) && (V.profile(id, ex).g !== 'f') && S.audio && S.audio.hasSample && S.audio.hasSample('ari') && S.audio.arigatou()) { tok++; const me2 = tok; setTimeout(() => { if (me2 === tok) try { onStart && onStart({ dur: 1.44 }); } catch (e) { } }, 0); setTimeout(() => { if (me2 === tok) try { onEnd && onEnd(); } catch (e) { } }, 1500); return true; }       // a real recorded "arigatou"
    const pr = V.profile(id, ex), kid = !!(ex && ex.age === 'child'), male = pr.g !== 'f' && !kid, me = tok, v = pick(kid ? 'f' : pr.g);      // children (boys too) use the light voice at a high pitch: a child never sounds like a grown man
    /* men: the phone's male voice turns robotic when pushed down in pitch or varied phrase by phrase, so it is kept at its natural pitch, a touch slower, steady across the whole line, in longer unbroken phrases */
    const base = kid ? Math.min(1.48, 1.3 + (pr.p - 1.38) * .6) : male ? Math.max(.94, Math.min(1.04, .98 + (pr.p - .78) * .22)) : 1 + (pr.p - 1) * .55, rate0 = male ? Math.max(.84, Math.min(1.0, pr.r * .96)) : Math.max(.7, Math.min(1.25, kid ? pr.r + .02 : pr.r));
    if (male && ex !== 'chunked') ch.length = 0, V.chunks(text, true).forEach(c => ch.push(c));
    const est = estDur(ch, rate0); let began = false;
    const begin = () => { if (began || me !== tok) return; began = true; duck(true); try { onStart && onStart({ dur: est }); } catch (e) { } };
    const play = i => {
      if (me !== tok) return; if (i >= ch.length) { cur = null; duck(false); try { onEnd && onEnd(); } catch (e) { } return; }
      const c = ch[i], u = new Utter(c.t), j = () => male ? 1 : 1 + (Math.random() - .5) * .05;
      if (v) u.voice = v; u.lang = (v && v.lang) || 'ja-JP';
      u.pitch = Math.max(.8, Math.min(kid ? 1.5 : 1.3, base * j() * (c.q ? 1.07 : c.x ? 1.03 : c.last && !c.el ? .96 : 1))); u.rate = Math.max(.6, Math.min(1.3, rate0 * j() * (c.x ? 1.05 : c.el ? .9 : 1))); u.volume = c.x ? 1 : .94;
      let fin = false; const next = () => { if (fin || me !== tok) return; fin = true; clearTimeout(V._wd); timer = setTimeout(() => play(i + 1), c.gap); };
      u.onstart = () => { V._real = 1; if (i === 0) begin(); }; u.onend = next; u.onerror = e => { if (e && (e.error === 'interrupted' || e.error === 'canceled')) return; next(); };
      clearTimeout(V._wd); V._wd = setTimeout(() => { if (fin || me !== tok) return; try { syn.cancel(); } catch (e) { } next(); }, 1500 + c.t.length * 420 / rate0);       // a phrase that never finishes (a known phone quirk) is dropped, not allowed to stall the line
      cur = u; try { if (syn.paused) syn.resume(); syn.speak(u); } catch (e) { cur = null; next(); }
      if (i === 0) setTimeout(begin, 1100);                                                                     // if the device never reports a start, the subtitle must not wait for it
    };
    timer = setTimeout(() => play(0), 60);                                                                      // phones drop a speak() that directly follows cancel(); a short gap makes it reliable
    return true;
  };
  /* iOS only lets speech start after a tap: any first touch prepares the engine silently */
  V.unlock = () => {
    if (!V.supported() || V._real) return; load();
    try { const u = new Utter('あ'); u.volume = 0.01; u.rate = 2; u.lang = 'ja-JP'; const v = voices[0]; if (v) u.voice = v; u.onstart = () => { V._real = 1; }; if (syn.paused) syn.resume(); syn.speak(u); } catch (e) { }
  };                                                       // every touch keeps trying until the phone has really started a (silent) utterance: only then does it let timers speak
  if (root.addEventListener) { root.addEventListener('pointerdown', V.unlock, { passive: true }); root.addEventListener('touchend', V.unlock, { passive: true }); root.addEventListener('click', V.unlock, { passive: true }); }
  if (typeof module !== 'undefined' && module.exports) module.exports = V;
})(typeof window !== 'undefined' ? window : globalThis);
