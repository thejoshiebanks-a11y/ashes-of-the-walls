/* Ashes of the Walls — conversation engine for the district's people.
   Nothing here is a fixed script. Every reply is built when you speak, from: who the person is (personality, trade, age, whether they are a child or an elder),
   what hour it is, which day of the story you are on, what the two of you have already talked about, how well they know you, and where you both stand in the district.
   You pick a question or TYPE anything you like (a keyword reader maps your words to what they can talk about; anything else gets an in-character answer).
   HONEST LIMIT: this is a hand-built dialogue generator (no AI model runs in the game), so it holds many varied, grounded conversations but cannot reason about arbitrary things.
   Every line exists in English (subtitle) and Japanese (speech). */
(function (root) {
  'use strict';
  const S = root.STORY, CH = S.chat = {};
  const mem = {};                                                     // id -> { topics:{}, turns, talked }
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const hash = s => { let h = 2166136261; for (let i = 0; i < String(s).length; i++) h = Math.imul(h ^ String(s).charCodeAt(i), 16777619); return h >>> 0; };
  const tod = h => h < 11 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night';
  const hourNow = () => (S.state && S.state.clock && S.state.clock.hour != null) ? S.state.clock.hour % 24 : 12;
  /* how each kind of person speaks Japanese: elders say じゃ, women soften sentence ends, children are bright */
  function style(ja, n) {
    let s = ja;
    if (n.age === 'elder') s = s.replace(/だよ/g, 'じゃよ').replace(/だ([。！])/g, 'じゃ$1').replace(/ね([。！])/g, 'のう$1');
    else if (n.g === 'f' && n.age !== 'child') s = s.replace(/だよ/g, 'よ').replace(/だ([。！])/g, 'わ$1');
    else if (n.age === 'child') s = s.replace(/だよ/g, 'だよっ').replace(/([^！])。$/, '$1！');
    return s;
  }
  const OPEN = { cheerful: [['Ha, good question! ', 'いい質問だね！ ']], shy: [['Um... ', 'えっと…']], gruff: [['Hm. ', 'ふん。']], curious: [['Oh, that! ', 'ああ、それか！ ']], stern: [['', '']], nervous: [['Well... ', 'その…']], kind: [['Well, dear, ', 'そうねえ、']] };
  const WEIGHT = { cheerful: ['rumour', 'food', 'weather', 'work'], shy: ['weather', 'food', 'work', 'family'], gruff: ['work', 'garrison', 'advice', 'walls'], curious: ['rumour', 'walls', 'family', 'garrison'], stern: ['garrison', 'walls', 'work', 'advice'], nervous: ['walls', 'rumour', 'self', 'family'], kind: ['family', 'advice', 'self', 'food'] };
  const DEEP = { self: 2, advice: 1 };                                 // topics that open up only once they know you a little

  function speakerOf(n) { return { id: 'c_' + n.id, name: n.first, color: n.age === 'child' ? '#9bc0a1' : n.g === 'f' ? '#c79bb0' : '#a9b8c9', mono: n.first[0], faction: 'civilian' }; }
  const voiceOf = n => ({ g: n.g, age: n.age });
  const pair = (p, n) => ({ en: p[0], ja: style(p[1], n) });
  const join = (...ps) => ({ en: ps.map(p => p.en).join(''), ja: ps.map(p => p.ja).join('') });

  function intentOf(text, D) {
    const t = String(text || '').toLowerCase().trim(); if (!t) return null;
    for (const it of D.intents) if (new RegExp(it[1], 'i').test(t)) return it;
    return null;
  }
  function dirWord(dx, dz, D) {                                        // x grows east, z grows south
    const a = Math.atan2(dx, -dz), k = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((a + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4)) % 8]; return D.dirs[k];
  }
  function nearest(list, x, z) { let b = null, bd = 1e9; for (const s of list || []) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } return b ? { s: b, d: bd } : null; }
  function directions(what, n, D) {
    const si = S.crowd && S.crowd.sitesData; if (!si) return null; const x = n.x, z = n.z, WS = 0.4333;
    const set = what === 'market' ? si.stalls : what === 'well' ? si.wells : si.shops, name = { market: ['The market stalls are', '市場'], well: ['There is a well', '井戸'], shop: ['The shops are', '店'] }[what];
    const f = nearest(set, x, z); if (!f) return null; const m = Math.round(f.d / WS / 5) * 5 || 5, w = dirWord(f.s.x - x, f.s.z - z, D);
    return { en: 'Head ' + w[0] + ' from here. ' + name[0] + ' about ' + m + ' paces off. You can’t miss it.', ja: w[1] + 'のほうへ行きなさい。' + name[1] + 'は、ここからおよそ' + m + '歩のところよ。すぐわかるわ。' };
  }

  CH.open = function (n) {
    const D = S.data && S.data.chat; if (!D || !S.dialogue || !S.dialogue.startDyn) return false;
    const m = mem[n.id] = mem[n.id] || { topics: {}, turns: 0, talked: 0 }, sv = (S.state.crowd = S.state.crowd || { met: {}, bought: {}, seen: 0 }), seen = sv.met[n.id] || 0;
    sv.met[n.id] = seen + 1; sv.seen++; m.talked++;
    const pers = D.greet[n.pers] ? n.pers : 'kind', sp = speakerOf(n), vo = voiceOf(n);
    const day = (S.state && S.state.day) || 1, bond = S.bond ? S.bond(n.id) : 0, ctx = { pers, day, bond, hour: hourNow() };
    const LF = S.life, memG = LF ? LF.greeting(n) : null; if (LF) LF.talk(n);                      // what they remember of you; today's talk is counted
    let mood = null, lastTopic = null, ended = false, queue = [], inMenu = false;

    const choicesFor = () => {                                          // three things you could ask now: unused topics, weighted by this person's character, plus a way out
      const used = m.topics, pool = Object.keys(D.topics).filter(t => !(DEEP[t] > (m.talked + bond + Math.min(2, seen)) && !used[t])).filter(t => !(t === 'where' && false));
      const pref = WEIGHT[pers] || [], score = t => (used[t] ? 3 : 0) + (pref.indexOf(t) >= 0 ? pref.indexOf(t) * .6 : 2.4) + Math.random() * 1.6 + (t === 'rumour' && day >= 2 ? -.8 : 0) + (t === 'where' ? .9 : 0);
      const picks = pool.sort((a, b) => score(a) - score(b)).slice(0, LF ? 2 : 3);
      const out = picks.map(t => { const q = rnd(D.topics[t].ask); return { t: q[0], ja: q[1], topic: t }; });
      if (LF) out.push({ t: 'Do something together…', social: true });
      out.push({ t: rnd(D.bye_player)[0], bye: true }); return out;
    };
    const node = (p, md, end) => ({ speaker: sp, t: p.en, ja: p.ja, mood: md || null, voice: vo, end: !!end, choices: end ? null : choicesFor(), free: !end, npc: n });

    /* ---- life layer: things to do together (js/story/relations.js decides what is possible and what it does) ---- */
    const NARR = S.speaker('narr'), nar = (txt, act) => ({ speaker: NARR, t: txt, ja: null, act: act || null, npc: n, choices: null, free: false, end: false });
    const socialMenu = () => {
      const e = LF.ensure(n), items = LF.menu(e), ch = items.map(x => ({ t: x.label + (x.ok ? '' : ' — ' + (x.why || 'Not yet')), act: x.kind, off: !x.ok }));
      ch.push({ t: 'Never mind', back: true }); inMenu = true;
      return { speaker: sp, t: e.status === 'married' ? 'Yes, love?' : LF.stageOf(e) >= 2 ? 'What shall we do?' : 'Oh? What did you have in mind?', ja: style(e.status === 'married' ? 'なあに？' : LF.stageOf(e) >= 2 ? 'どうしましょうか？' : 'あら、何かしら？', n), voice: vo, end: false, choices: ch, free: false, npc: n };
    };
    const giftMenu = () => {
      const pk = LF.pack(), ch = Object.keys(pk).filter(k => pk[k] > 0).map(k => ({ t: LF.ITEMS[k].name + ' ×' + pk[k], gift: k })); ch.push({ t: 'Never mind', back: true });
      return { speaker: sp, t: 'Oh?', ja: style('おや？', n), voice: vo, end: false, choices: ch, free: false, npc: n };
    };
    function doAct(kind, arg) {
      const r = LF.perform(n, kind, arg); if (!r.ok) return node(pair([r.why || 'Not now.', 'また今度ね。'], n));
      const seq = []; if (r.narr) seq.push(nar(r.narr, r.act));
      if (kind === 'life') { const rp = reply(r.topic); rp.t = r.lead[0] + rp.t; rp.ja = style(r.lead[1], n) + rp.ja; rp.choices = null; rp.free = false; seq.push(rp); }
      else if (r.say) seq.push({ speaker: sp, t: r.say.en, ja: style(r.say.ja, n), mood: r.mood, voice: vo, end: false, choices: null, free: false, npc: n });
      if (r.cost >= 1) seq.push(nar(r.cost >= 2 ? 'Hours pass.' : 'Some time passes.', null));
      inMenu = false; const first = seq.shift(); queue = seq; queue.push('menu'); return first;
    }
    function reply(topic, sub) {
      const T = D.topics[topic]; if (!T) return deflect();
      const first = !m.topics[topic]; m.topics[topic] = (m.topics[topic] || 0) + 1; lastTopic = topic; m.turns++;
      let body;
      if (topic === 'work') { const L = T.occ[n.occ] || T.occ.civilian; body = pair(rnd(L), n); }
      else if (topic === 'walls') { body = pair(rnd(T.by[pers] || T.by.kind), n); if (Math.random() < .6) body = join(body, { en: ' ', ja: '' }, pair(rnd(T.tail), n)); }
      else if (topic === 'rumour') {
        let L = T.lines; if (day >= 2) L = L.concat(L.slice(0, 2), L.slice(0, 2)); if (day < 2) L = L.filter((_, i) => i > 1);        // the watch and the hum only become talk once day 2 has begun
        body = pair(rnd(L), n);
      }
      else if (topic === 'where') { const w = directions(sub || 'market', n, D); body = w ? pair([w.en, w.ja], n) : pair(T.plain[0], n); }
      else if (topic === 'weather') { body = pair(rnd(T.lines), n); }
      else body = pair(rnd(T.lines), n);
      if (n.age === 'child' && (topic === 'garrison' || topic === 'walls')) body = pair(['Soldiers are so cool! One day I want to wear the wings too.', '兵隊さんって、かっこいいよね！ いつか僕も自由の翼をつけたいな。'], n);
      let out = body;
      if (!first) out = join(pair(['As I said... ', 'さっきも言ったけど…'], n), body);
      else if (Math.random() < .55 && (OPEN[pers] || [])[0] && OPEN[pers][0][0]) out = join(pair(OPEN[pers][0], n), body);
      if (Math.random() < .28 && m.turns > 1) { const tl = D.tod[tod(ctx.hour)]; out = join(out, { en: ' ', ja: '' }, pair(rnd(tl), n)); }
      mood = topic === 'walls' && pers === 'nervous' ? 'fear' : null;
      if (S.addBond && first && m.turns === 3) S.addBond(n.id, 1);
      return node(out, mood);
    }
    function deflect() { m.turns++; return node(pair(rnd(D.deflect[pers] || D.deflect.kind), n)); }
    function say(text) {                                                // typed words
      const it = intentOf(text, D); if (!it) return deflect();
      const [id, , a, b] = it;
      if (id === 'farewell') return bye();
      if (['thanks', 'name', 'greet', 'love', 'insult'].includes(id)) {
        m.turns++; const p = rnd([a, b].filter(Boolean)); let en = p[0].replace('{me}', n.first), ja = p[1].replace('{me}', n.first);
        if (id === 'insult') { if (S.addBond) S.addBond(n.id, -1); if (LF) LF.insult(n); }
        return node(pair([en, ja], n), id === 'insult' ? 'fear' : null);
      }
      if (id === 'where') { const t = String(text).toLowerCase(); return reply('where', /well/.test(t) ? 'well' : /shop|store/.test(t) ? 'shop' : 'market'); }
      return reply(id);
    }
    function bye() { ended = true; const b = pair(rnd(D.bye[pers] || D.bye.kind), n); const nd = node(b, null, true); nd.end = true; return nd; }

    const nm0 = x => x.first || x.name || 'They';
    const gen = {
      id: 'chat:' + n.id, npc: n,
      first() {
        const g = pair(rnd(D.greet[pers]), n); let out = g;
        if (seen > 0 && Math.random() < .7) out = join(g, { en: ' ', ja: '' }, pair(rnd(D.known), n));
        else if (Math.random() < .35) out = join(g, { en: ' ', ja: '' }, pair(rnd(D.tod[tod(ctx.hour)]), n));
        if (memG) out = join(g, { en: ' ', ja: '' }, pair([memG.en, memG.ja], n));
        const gv = LF && LF.give ? LF.give(n) : null;                                          // a friend may hand over something of their trade — real, and only now
        if (gv) { const f = node(join(out, { en: ' ', ja: '' }, pair([gv.say.en, gv.say.ja], n))); f.choices = null; f.free = false; queue = [nar(nm0(n) + ' hands you ' + gv.item.name.toLowerCase() + '.', 'N:interact2'), 'menu']; return f; }
        return node(out);
      },
      next(i) {
        if (ended) return null; const c = this.cur;
        if (i == null && queue.length) { const q = queue.shift(); if (q === 'menu') return inMenu ? socialMenu() : node(pair(rnd(D.more), n)); return q; }
        if (i == null) { return c && c.end ? null : node(pair(rnd(D.more), n)); }
        const ch = c && c.choices && c.choices[i]; if (!ch) return null;
        if (ch.bye) return bye();
        if (ch.social) return socialMenu();
        if (ch.back) { inMenu = false; return node(pair(rnd(D.more), n)); }
        if (ch.off) return socialMenu();
        if (ch.act === 'gift') return giftMenu();
        if (ch.gift) return doAct('gift', ch.gift);
        if (ch.act) return doAct(ch.act);
        if (ch.topic === 'where') return reply('where', ['market', 'well', 'shop'][(m.turns + i) % 3]);
        return reply(ch.topic);
      },
      say: text => say(text),
      close() { m.talked = Math.max(m.talked, 1); }
    };
    return S.dialogue.startDyn(gen);
  };
  CH._t = { intentOf, style, directions, mem, tod };
  if (typeof module !== 'undefined' && module.exports) module.exports = CH;
})(typeof window !== 'undefined' ? window : globalThis);
