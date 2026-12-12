/* Ashes of the Walls — Emotional Intelligence & Relationship System (EIRS), core.
   An optional life-simulation layer on top of the district's people. It never gates the campaign: nothing here is required, and every bit of it is saved with the game (S.state.life).

   • PEOPLE have a personality (from the conversation engine), likes and dislikes, a mood that changes with how you treat them, and a memory of what you did together.
   • FIVE DIMENSIONS grow gradually: familiarity, trust, respect, friendship and affection (0..100). Each action moves them by a different amount, once per action per day, so a bond is built by coming back.
   • STAGES: Stranger → Acquaintance → Friend → Close friend. Each stage also needs a minimum number of different days you spent with the person.
   • ROMANCE (affection, confessing, dating, engagement, marriage) is fully built but only opens for an ADULT player character with an ADULT, compatible person. The characters of this story begin as children:
     while the character is a child (S.state.player.age < 18) romance and marriage are locked and affection never grows. Friendship and everything else work from the start.
   • TIME: the story's `day` counter only moves with the plot, so the life layer keeps its own calendar (S.state.life.day), advanced by the game clock passing midnight and by shared activities.
   • FUTURE: S.life.family holds the (empty) data for children and a household. Nothing is implemented there yet.
   Actions: talk, life (ask about their life), train, eat, spend, gift, invite, confess, date, propose, marry. Each returns the lines for the scene; js/story/chat.js plays them as a conversation. */
(function (root) {
  'use strict';
  const S = root.STORY, L = S.life = S.rel = {};
  const clamp = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 100 : b, v));
  const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const ITEMS = L.ITEMS = { bread: { name: 'Fresh bread', ja: 'パン' }, flower: { name: 'Wild flowers', ja: '花' }, tea: { name: 'Tea leaves', ja: 'お茶' }, trinket: { name: 'Little trinket', ja: '小物' }, book: { name: 'Old book', ja: '本' }, whetstone: { name: 'Whetstone', ja: '砥石' }, meat: { name: 'Smoked meat', ja: '燻製肉' }, bandage: { name: 'Linen bandage', ja: '包帯' }, potato: { name: 'Potatoes', ja: 'じゃがいも' }, carrot: { name: 'Carrots', ja: 'にんじん' }, cabbage: { name: 'Cabbage', ja: 'キャベツ' } };
  const PERS = L.PERS = {
    cheerful: { trait: 'Cheerful', like: ['bread', 'flower'], act: 'eat', blurb: 'Warm and talkative; happiest around a shared table.' },
    shy: { trait: 'Shy', like: ['book', 'flower'], act: 'spend', blurb: 'Quiet. Opens up slowly, to people who keep coming back.' },
    gruff: { trait: 'Gruff', like: ['whetstone', 'tea'], act: 'train', blurb: 'Blunt and proud. Respect is earned with effort, not words.' },
    curious: { trait: 'Curious', like: ['book', 'trinket'], act: 'invite', blurb: 'Always asking questions. Loves a new place or a strange object.' },
    stern: { trait: 'Stern', like: ['whetstone', 'tea'], act: 'train', blurb: 'Serious and disciplined. Trusts those who prove steady.' },
    nervous: { trait: 'Anxious', like: ['tea', 'flower'], act: 'spend', blurb: 'Worries a lot. Calm company means more than anything grand.' },
    kind: { trait: 'Kind', like: ['flower', 'bread'], act: 'eat', blurb: 'Gentle and patient. Remembers every small kindness.' }
  };
  const ACTS = L.ACTS = {            // cost = game hours; need = what the person must feel before they agree
    talk: { label: 'Talk', cost: 0 },
    life: { label: 'Ask about their life', cost: .3, need: { fam: 8 } },
    train: { label: 'Train together', cost: 1.5, need: { fam: 15 }, hours: [6, 20], noAge: ['child', 'elder'], clip: 'N:chop' },
    eat: { label: 'Eat together', cost: 1, need: { fam: 15 }, hours: [6, 22], clip: 'N:interact2' },
    spend: { label: 'Spend time', cost: 1.5, need: { fam: 10 }, clip: 'N:relaxed' },
    gift: { label: 'Give a gift', cost: .1, need: {} },
    invite: { label: 'Invite somewhere', cost: 1.5, need: { trust: 30 }, hours: [7, 21], clip: 'N:relaxed' },
    confess: { label: 'Confess your feelings', cost: .3, need: { fr: 55, aff: 30 }, romance: true },
    date: { label: 'Go on a date', cost: 2.5, need: { aff: 45 }, hours: [16, 22], romance: true, clip: 'N:relaxed' },
    propose: { label: 'Propose', cost: .3, need: { aff: 85, trust: 80 }, romance: true },
    marry: { label: 'Hold the wedding', cost: 2, need: {}, romance: true, hours: [10, 20] }
  };
  const DELTA = {                    // [fam, trust, resp, fr, aff] at 'fine'; warm is ×1.45, cool ×.25
    talk: [3, 1, 0, 1, 0], life: [3, 3, 1, 1, 0], train: [2, 2, 5, 3, 0], eat: [3, 2, 0, 4, 1], spend: [3, 3, 0, 4, 1], invite: [3, 4, 1, 4, 2], date: [2, 3, 0, 3, 5]
  };
  const DIM = ['fam', 'trust', 'resp', 'fr', 'aff'];
  L.DIMS = [['fam', 'Familiarity'], ['trust', 'Trust'], ['resp', 'Respect'], ['fr', 'Friendship'], ['aff', 'Affection']];
  const STAGES = L.STAGES = [                       // score = familiarity + trust + respect + friendship (0..400)
    { id: 'stranger', label: 'Stranger', score: 0 },
    { id: 'acquaintance', label: 'Acquaintance', score: 25, fam: 15 },
    { id: 'friend', label: 'Friend', score: 110, days: 4, trust: 25 },
    { id: 'close', label: 'Close Friend', score: 220, days: 10, trust: 55 },
    { id: 'best', label: 'Best Friend', score: 320, days: 20, trust: 75, fr: 75 }];
  const ROM = L.ROM = ['Mutual Interest', 'Romantic Connection', 'Relationship', 'Marriage'];
  const STATUS = { none: '', dating: 'Dating', engaged: 'Engaged', married: 'Married' };

  /* ---------- state ---------- */
  const st = () => { const s = S.state; return s.life = s.life || { day: 1, h: null, ppl: {}, log: [], fam: { kids: [], home: null } }; };
  L.day = () => st().day;
  L.adult = () => { const p = S.state && S.state.player; return !!(p && (p.age | 0) >= 18); };           // the story's characters start as children: this stays false until the story ages them
  L.pack = () => { const o = {}; (S.items ? S.items.gifts() : []).forEach(x => { o[x.id] = x.n; }); return o; };   // the bag is the real inventory (items.js); there is no daily pouch
  L.family = { ready: false, kids: () => st().fam.kids, household: () => st().fam.home };              // reserved for a future update; nothing reads or grows it yet
  L.get = id => st().ppl[id] || null;
  L.all = () => Object.keys(st().ppl).map(id => st().ppl[id]);
  L.ensure = n => {                                                                                       // n: a crowd person ({id,name,first,g,age,occ,pers}) → their record
    const p = st().ppl; let e = p[n.id];
    if (!e) e = p[n.id] = { id: n.id, name: n.name || n.first || 'Someone', first: n.first || (n.name || 'Someone').split(' ')[0], g: n.g || null, age: n.age || 'adult', occ: n.occ || '', pers: n.pers || 'kind', fam: 0, trust: 0, resp: 0, fr: 0, aff: 0, days: 0, last: 0, streak: 0, n: {}, acts: {}, mood: 'calm', until: 0, mem: [], known: { likes: [], bad: [], life: 0 }, status: 'none', since: 0, dates: 0, rej: 0 };
    return e;
  };
  L.profile = e => {
    const P = PERS[e.pers] || PERS.kind, h = hash(e.id), pool = Object.keys(ITEMS).filter(k => P.like.indexOf(k) < 0);
    const like = P.like.slice(), swap = h % 3 === 0 ? 1 : 0; if (swap) like[1] = pool[(h >>> 3) % pool.length];                    // one favourite is personal
    const rest = Object.keys(ITEMS).filter(k => like.indexOf(k) < 0), bad = [rest[(h >>> 6) % rest.length]];
    const o = h % 100, orient = o < 70 ? 'any' : o < 85 ? 'm' : 'f';
    return { trait: P.trait, blurb: P.blurb, likes: like, bad, act: P.act, orient };
  };
  L.compatible = e => { const pl = S.state && S.state.player, g = pl && pl.gender, o = L.profile(e).orient; return o === 'any' || !g || g === 'x' || o === g; };
  L.romanceOpen = e => L.adult() && !!e && e.age === 'adult' && L.compatible(e);
  L.score = e => e ? Math.round(e.fam + e.trust + e.resp + e.fr) : 0;
  L.stageOf = e => { let k = 0; if (!e) return 0; const sc = L.score(e); STAGES.forEach((s, i) => { if ((s.score || 0) <= sc && (s.fam || 0) <= e.fam && (s.trust || 0) <= e.trust && (s.fr || 0) <= e.fr && (s.days || 0) <= e.days) k = i; }); return k; };
  /* the romance track is separate from friendship: -1 none yet, 0 Mutual Interest ... 3 Marriage. Only exists for an adult player and an adult, compatible person. */
  L.romStage = e => { if (!e || !L.romanceOpen(e)) return -1; if (e.status === 'married') return 3; if (e.status === 'dating' || e.status === 'engaged') return 2; if (e.aff >= 45 && e.fr >= 55) return 1; if (e.aff >= 20) return 0; return -1; };
  L.romLabel = e => { const k = L.romStage(e); return k < 0 ? '' : e.status === 'engaged' ? 'Relationship · Engaged' : ROM[k]; };
  L.stageLabel = e => (STATUS[e.status] ? STATUS[e.status] + ' · ' : '') + STAGES[L.stageOf(e)].label;
  L.nextLevel = e => STAGES[L.stageOf(e) + 1] || null;
  L.tag = id => { const e = L.get(id); if (!e) return ''; const k = L.stageOf(e); return STATUS[e.status] || (k >= 2 ? STAGES[k].label : ''); };
  L.progress = e => { const k = L.stageOf(e), nx = STAGES[k + 1]; if (!nx) return 1; const lo = STAGES[k].score || 0; let m = clamp((L.score(e) - lo) / (nx.score - lo), 0, 1); for (const d of ['fam', 'trust', 'fr', 'days']) if (nx[d]) m = Math.min(m, (e[d] || 0) / nx[d]); return clamp(m, 0, 1); };
  L.nextHint = e => {
    const k = L.stageOf(e), nx = STAGES[k + 1]; if (!nx) return L.romanceOpen(e) ? 'Your bond is deep.' : (e.age === 'adult' && !L.adult() ? 'Deeper ties come later in life.' : '');
    const need = []; if (L.score(e) < nx.score) need.push('more time together'); if (nx.days && e.days < nx.days) need.push((nx.days - e.days) + ' more day' + (nx.days - e.days > 1 ? 's' : '') + ' together'); if (nx.fr && e.fr < nx.fr) need.push('more shared moments'); if (nx.trust && e.trust < nx.trust) need.push('more trust');
    return need.length ? 'Needs ' + need.join(', ') + '.' : 'Spend time together again.';
  };
  L.list = () => L.all().filter(e => e.fam > 0 || e.days > 0).sort((a, c) => ((c.status !== 'none') - (a.status !== 'none')) || (L.stageOf(c) - L.stageOf(a)) || (c.fam - a.fam));

  /* ---------- memory & mood ---------- */
  const remember = (e, k, t) => { const m = { d: L.day(), k, t }; e.mem.push(m); if (e.mem.length > 14) e.mem.shift(); if (L.snap) try { L.snap(m); } catch (x) { } };   // L.snap (set by the menu layer) may attach a thumbnail of the moment
  const major = (e, t) => { const l = st().log; l.push({ d: L.day(), id: e.id, name: e.name, t }); if (l.length > 40) l.shift(); };
  const setMood = (e, m, days) => { e.mood = m; e.until = L.day() + (days || 1); };
  L.moodNow = e => (e.until && L.day() > e.until ? 'calm' : e.mood);
  L.moodLabel = e => ({ happy: 'Happy', calm: 'Calm', sad: 'Lonely', irritated: 'Upset' })[L.moodNow(e)] || 'Calm';

  /* ---------- calendar ---------- */
  const rollDay = () => {
    const s = st(); s.day++;
    for (const e of L.all()) {
      if (e.until && s.day > e.until) { e.mood = 'calm'; e.until = 0; }
      const gone = s.day - (e.last || s.day), k2 = L.stageOf(e);
      if (gone >= 5 && k2 >= 1) { e.fr = Math.max([0, 0, 29, 60, 70][k2] || 0, e.fr - 1); if (k2 >= 2 && e.mood === 'calm') setMood(e, 'sad', 2); }
      if (gone >= 4 && e.status === 'dating') e.aff = Math.max(40, e.aff - .5);
    }
    S.emit('life:day', s.day);
  };
  L.tick = () => {
    const O = root.ODM; if (!O || typeof O.hour !== 'number' || !S.state) return; const s = st(), h = O.hour;
    if (s.h != null && h < s.h - 6) rollDay(); s.h = h;
  };
  L.advance = dh => {                                                                                    // game hours pass because of something you did together
    const O = root.ODM, s = st(); if (!O || typeof O.hour !== 'number' || !dh) return; const old = O.hour, nw = old + dh;
    O.hour = nw % 24; if (nw >= 24) rollDay(); s.h = O.hour;
  };
  if (root.setInterval) setInterval(() => { try { L.tick(); } catch (e) { } }, 2000);

  /* ---------- what can be done now ---------- */
  const hourNow = () => { const O = root.ODM; return O && typeof O.hour === 'number' ? O.hour % 24 : 12; };
  L.can = (e, kind) => {
    const A = ACTS[kind]; if (!A) return { ok: false };
    const m = L.moodNow(e); if (A.noAge && A.noAge.indexOf(e.age) >= 0) return { ok: false, hide: true };
    if (A.romance && !(L.romanceOpen(e))) return { ok: false, hide: true };
    if (kind === 'confess' && e.status !== 'none') return { ok: false, hide: true };
    if ((kind === 'date') && e.status === 'none') return { ok: false, hide: true };
    if (kind === 'propose' && e.status !== 'dating') return { ok: false, hide: true };
    if (kind === 'marry' && e.status !== 'engaged') return { ok: false, hide: true };
    if (kind === 'gift') return L.pack() && Object.keys(L.pack()).length ? { ok: true } : { ok: false, why: 'You have nothing to give. Earn or be given something first.' };
    if (e.acts[kind] === L.day() && kind !== 'talk') return { ok: false, hide: true, done: true };
    for (const d of Object.keys(A.need || {})) if (e[d] < A.need[d]) return { ok: false, hide: !A.romance, why: 'Not yet.' };
    if (A.hours && (hourNow() < A.hours[0] || hourNow() >= A.hours[1])) return { ok: false, why: 'Not at this hour.' };
    if (kind === 'confess' && e.rej && L.day() - e.rej < 3) return { ok: false, why: 'Give them a few days.' };
    if (kind === 'marry' && L.day() - e.since < 2) return { ok: false, why: 'Give the engagement a little time.' };
    if (m === 'irritated' && kind !== 'life' && kind !== 'gift') return { ok: false, why: 'They are upset with you right now.' };
    return { ok: true };
  };
  L.menu = e => Object.keys(ACTS).filter(k => k !== 'talk').map(k => Object.assign({ kind: k, label: ACTS[k].label }, L.can(e, k))).filter(x => !x.hide);

  /* ---------- the scene lines (en + ja); chat.js styles the Japanese for the speaker ---------- */
  const SAY = {
    life: { warm: ['I don’t tell many people this. ', 'あまり人には話さないんだけど。'], fine: ['Since you ask. ', 'せっかく聞いてくれたから。'], cool: ['That’s private. ', 'それは話したくない。'] },
    train: { warm: ['You’ve got more fight in you than I thought. Again tomorrow?', '思ったより根性があるな。明日もやろう？'], fine: ['Not bad. Keep your guard up.', '悪くない。ガードは下げるな。'], cool: ['I’m not in the mood to fight today.', '今日は戦う気分じゃないんだ。'] },
    eat: { warm: ['I haven’t laughed over a meal like this in ages.', 'こんなふうに食卓で笑ったのは久しぶりだ。'], fine: ['Good bread. Thanks for sitting with me.', 'いいパンだ。付き合ってくれてありがとう。'], cool: ['I’ve already eaten, sorry.', 'もう食べたの、ごめんね。'] },
    spend: { warm: ['Doing nothing with someone is a rare thing. Thank you.', '誰かと何もしない時間って、貴重だよ。ありがとう。'], fine: ['It’s nice to just sit.', 'ただ座っているのも、いいものだね。'], cool: ['I have things to do. Another time.', 'やることがあるんだ。またね。'] },
    invite: { warm: ['I’m glad you asked me out here.', '誘ってくれて嬉しいよ。'], fine: ['Nice spot. Thanks for thinking of me.', 'いい場所だね。誘ってくれてありがとう。'], cool: ['Not today, maybe later.', '今日はやめておく。また今度ね。'] },
    date: { warm: ['This is the best part of my day.', '一日で一番いい時間だよ。'], fine: ['I like being here with you.', 'あなたとここにいるのが好きよ。'] },
    gift: { love: ['This is just what I like! Thank you.', 'まさに好きなものだ！ ありがとう。'], fine: ['Oh, for me? Thank you.', '私に？ ありがとう。'], bad: ['Um... thanks. I suppose.', 'えっと…ありがとう。一応ね。'] },
    confessYes: ['…I feel the same. I’d like to try, with you.', '…私も同じ気持ちよ。あなたと、やってみたい。'],
    confessNo: ['You’re dear to me, but not in that way. I’m sorry.', '大切な人だけど、そういう気持ちじゃないの。ごめんなさい。'],
    confessEarly: ['That’s… sudden. I don’t know you well enough yet.', 'それは…急ね。まだあなたをよく知らないの。'],
    proposeYes: ['Yes. Yes, I will.', 'ええ。もちろん。'], proposeWait: ['I love you, but I need a little more time.', '愛してる。でも、もう少し時間がほしいの。'],
    marry: ['Now the long part begins.', 'ここからが、長い道のりね。']
  };
  const NARR = {
    life: '{n} tells you a little about their life.', train: 'You and {n} spar with practice staves behind the houses until your arms ache.', eat: 'You share a simple meal with {n}, and the talk wanders.',
    spend: 'You sit with {n} for a while, watching the district go by.', invite: '{n} walks with you to {place}.', date: 'You and {n} spend the evening together at {place}.',
    marry: 'In the quiet of the evening, with a few neighbours watching, you and {n} are wed.'
  };
  const pickOf = (a, seed) => a[hash(seed) % a.length];
  const react = (e, kind) => {
    const m = L.moodNow(e), P = L.profile(e), fav = P.act === kind;
    if (m === 'irritated') return 'cool'; if (m === 'sad' && (kind === 'train')) return 'cool';
    return (fav || m === 'happy' || (m === 'sad' && (kind === 'spend' || kind === 'eat'))) ? 'warm' : 'fine';
  };
  const apply = (e, kind, mult) => {
    const D = DELTA[kind]; if (!D) return; const rom = L.romanceOpen(e);
    DIM.forEach((d, i) => { let v = D[i] * mult; if (d === 'aff') { if (!rom || e.fr < 55 && e.status === 'none') v = 0; if (e.status !== 'none') v *= 1.4; } e[d] = clamp(e[d] + v, 0, 100); });
  };
  const touch = e => {
    const d = L.day(); if (e.last === d) return;
    e.streak = e.last && d - e.last === 1 ? Math.min(4, (e.streak || 0) + 1) : 0; e.days++; e.last = d;
    if (e.streak) { e.fam = clamp(e.fam + e.streak * .5, 0, 100); }                                  // a small reward for coming back day after day
  };
  const stageCheck = (e, was) => { const k = L.stageOf(e); if (k > was) { const nm = STAGES[k].label.toLowerCase(); major(e, e.name + ' is now your ' + nm); S.emit('rel:stage', { id: e.id, name: e.name, stage: k, label: STAGES[k].label }); } };
  const placeName = () => { const si = S.crowd && S.crowd.sitesData; return si && si.wells && si.wells.length ? 'the well square' : 'the market lane'; };

  /* talk: counts once per day (the conversation itself is played by chat.js) */
  L.talk = n => {
    const e = L.ensure(n), was = L.stageOf(e), d = L.day(); touch(e); e.n.talk = (e.n.talk || 0) + 1;
    if (e.acts.talk !== d) { e.acts.talk = d; apply(e, 'talk', 1); if (!e.mem.some(m => m.d === d && m.k === 'talk')) remember(e, 'talk', 'Talked'); }
    stageCheck(e, was); return e;
  };
  L.insult = n => { const e = L.ensure(n); e.trust = clamp(e.trust - 5, 0, 100); e.fr = clamp(e.fr - 3, 0, 100); setMood(e, 'irritated', 3); remember(e, 'insult', 'You said something hurtful'); return e; };

  /* perform an action. arg: gift item for 'gift'. Returns { ok, narr, say:{en,ja}, act, mood, note } */
  L.perform = (n, kind, arg) => {
    const e = L.ensure(n), c = L.can(e, kind); if (!c.ok) return { ok: false, why: c.why };
    const A = ACTS[kind], P = L.profile(e), was = L.stageOf(e), d = L.day(), seed = e.id + kind + d + (arg || '');
    const nm = e.first || e.name, res = { ok: true, kind, act: A.clip || null, mood: null }; let say = null;
    const narr = k => (NARR[k] || '').replace('{n}', nm).replace('{place}', placeName());
    e.acts[kind] = d; e.n[kind] = (e.n[kind] || 0) + 1; touch(e);
    if (kind === 'gift') {
      if (!S.items || !S.items.has(arg)) return { ok: false, why: 'You don’t have that.' }; S.items.remove(arg, 1); const it = ITEMS[arg];
      const lvl = P.likes.indexOf(arg) >= 0 ? 'love' : P.bad.indexOf(arg) >= 0 ? 'bad' : 'fine'; const key = (e.gifts = e.gifts || {}); key[arg] = (key[arg] || 0) + 1; const dim = Math.max(.35, 1 - (key[arg] - 1) * .3);
      const f = lvl === 'love' ? 1.6 : lvl === 'bad' ? -.8 : .6; e.fam = clamp(e.fam + 2 * dim, 0, 100); e.trust = clamp(e.trust + 2.5 * f * dim, 0, 100); e.fr = clamp(e.fr + 3 * f * dim, 0, 100);
      if (L.romanceOpen(e) && e.fr >= 55) e.aff = clamp(e.aff + (arg === 'flower' ? 4 : 2) * f * dim * (e.status !== 'none' ? 1.4 : 1), 0, 100);
      if (lvl === 'love' && e.known.likes.indexOf(arg) < 0) e.known.likes.push(arg); if (lvl === 'bad' && e.known.bad.indexOf(arg) < 0) e.known.bad.push(arg);
      setMood(e, lvl === 'bad' ? 'sad' : lvl === 'love' ? 'happy' : e.mood, 1); res.mood = lvl === 'love' ? 'happy' : null; say = SAY.gift[lvl];
      remember(e, 'gift', lvl === 'love' ? 'Gave ' + it.name.toLowerCase() + ' (they loved it)' : lvl === 'bad' ? 'Gave ' + it.name.toLowerCase() + ' (not to their taste)' : 'Gave ' + it.name.toLowerCase());
      res.narr = 'You give ' + nm + ' the ' + it.name.toLowerCase() + '.'; res.item = arg; res.level = lvl;
    } else if (kind === 'life') {
      const r = react(e, 'spend'); apply(e, 'life', r === 'warm' ? 1.45 : 1); e.known.life++; res.topic = ['family', 'work', 'self', 'advice'][(e.known.life - 1) % 4]; res.lead = SAY.life[r]; remember(e, 'life', 'Learned about their ' + ({ family: 'family', work: 'work', self: 'worries', advice: 'hopes' })[res.topic]); res.narr = narr('life');
    } else if (kind === 'confess') {
      const ok = L.compatible(e) && e.aff >= 50 && e.trust >= 45;
      if (ok) { e.status = 'dating'; e.since = d; e.aff = clamp(e.aff + 8, 0, 100); setMood(e, 'happy', 3); say = SAY.confessYes; remember(e, 'romance', 'You confessed and they said yes'); major(e, 'You and ' + e.name + ' are together'); S.emit('rel:status', { id: e.id, name: e.name, status: 'dating' }); }
      else if (e.aff < 50 || e.trust < 45) { say = SAY.confessEarly; e.rej = d; remember(e, 'romance', 'You confessed; they needed more time'); setMood(e, 'calm', 1); }
      else { say = SAY.confessNo; e.rej = d; remember(e, 'romance', 'You confessed; they said no'); }
      res.narr = nm + ' listens, quietly, as you say what you feel.';
    } else if (kind === 'propose') {
      const ok = e.aff >= 85 && e.trust >= 80 && e.dates >= 5;
      if (ok) { e.status = 'engaged'; e.since = d; setMood(e, 'happy', 3); say = SAY.proposeYes; remember(e, 'romance', 'You proposed and they said yes'); major(e, 'You and ' + e.name + ' are engaged'); S.emit('rel:status', { id: e.id, name: e.name, status: 'engaged' }); }
      else { say = SAY.proposeWait; remember(e, 'romance', 'You proposed; they asked for more time'); }
      res.narr = 'You take a breath, and ask ' + nm + ' to spend their life with you.';
    } else if (kind === 'marry') {
      e.status = 'married'; e.since = d; e.aff = clamp(e.aff + 6, 0, 100); setMood(e, 'happy', 5); say = SAY.marry; remember(e, 'romance', 'You were married'); major(e, 'You married ' + e.name); st().fam.home = st().fam.home || e.id;
      S.emit('rel:status', { id: e.id, name: e.name, status: 'married' }); res.narr = narr('marry');
    } else {
      const r = react(e, kind); res.react = r; apply(e, kind, r === 'warm' ? 1.45 : r === 'cool' ? .25 : 1);
      if (kind === 'date') e.dates++; if (r === 'warm' && e.mood !== 'happy') setMood(e, 'happy', 1);
      say = (SAY[kind][r] || SAY[kind].fine); remember(e, kind, ({ train: 'Trained together', eat: 'Shared a meal', spend: 'Spent time together', invite: 'Went out together', date: 'Spent the evening together' })[kind]); res.narr = narr(kind);
    }
    res.say = say ? { en: say[0], ja: say[1] } : null; res.cost = A.cost; if (A.cost) L.advance(A.cost); stageCheck(e, was);
    return res;
  };
  /* ---------- people only hand over what they really have: goods of their own trade ---------- */
  const GOODS = L.GOODS = { merchant: ['bread', 'tea', 'trinket', 'meat', 'potato', 'cabbage'], shopkeeper: ['trinket', 'whetstone', 'book'], farmer: ['potato', 'carrot', 'cabbage', 'flower', 'meat'], craftsman: ['whetstone', 'trinket'], housekeeper: ['bread', 'tea', 'bandage', 'carrot'], child: ['flower'], elder: ['book', 'tea'], guard: ['whetstone', 'meat'] };
  const GIVE_SAY = { potato: ['These came out of the farm this morning. Take some home.', '今朝、畑で採れたんだ。持って帰って。'], carrot: ['Fresh from the farm beds. Sweet ones, this season.', '畑から採れたてだよ。今年は甘いんだ。'], cabbage: ['A good heavy cabbage from the farm. Make a soup.', '畑の立派なキャベツだよ。スープにするといい。'], bread: ['I baked too many. Take a loaf.', '焼きすぎちゃった。一つ持っていって。'], tea: ['Here, a few leaves. For a quiet evening.', 'はい、お茶っ葉。静かな夜にどうぞ。'], flower: ['I picked these. They made me think of you.', '摘んできたの。あなたを思い出して。'], trinket: ['Something I made. It’s yours.', '自分で作ったんだ。あなたにあげる。'], book: ['I’ve read it twice. You should have it.', '二度読んだよ。君に持っていてほしい。'], whetstone: ['Keep your edge sharp. Take this.', '刃は研いでおけ。これを持っていけ。'], meat: ['Smoked it myself. Keep your strength up.', '自分で燻したんだ。力をつけてくれ。'], bandage: ['Take a roll of linen. Just in case.', '包帯をどうぞ。念のため。'] };
  /* a person can offer something only if (1) their trade really supplies it, (2) they are at least a Friend, (3) they are not upset, (4) a few days passed since their last gift. Returns the offer without changing anything. */
  L.canGive = n => {
    const e = L.get(n.id); if (!e || !e.occ || !GOODS[e.occ] || L.stageOf(e) < 2 || L.moodNow(e) === 'irritated') return null;
    if (e.gaveAt && L.day() - e.gaveAt < 4) return null; const g = GOODS[e.occ], likes = L.profile(e).likes;
    return g.find(x => likes.indexOf(x) >= 0) || g[hash(e.id + L.day()) % g.length];
  };
  L.give = n => {                                                                                         // hand the item over for real (into the bag)
    const id = L.canGive(n); if (!id || !S.items) return null; const e = L.get(n.id);
    e.gaveAt = L.day(); S.items.add(id, 1, 'gift:' + e.id); remember(e, 'given', e.first + ' gave you ' + ITEMS[id].name.toLowerCase());
    S.emit('item:got', { items: { [id]: 1 }, from: e.name }); return { id, item: ITEMS[id], say: { en: GIVE_SAY[id][0], ja: GIVE_SAY[id][1] } };
  };
  /* what they say when you walk up again — built from what they remember. returns { en, ja } or null */
  L.greeting = n => {
    const e = L.get(n.id); if (!e || e.fam < 6) return null; const d = L.day(), out = [], k = L.stageOf(e), gone = d - (e.last || d), nm = (S.state.player && S.state.player.name) || '';
    const last = e.mem.slice().reverse().find(m => m.k !== 'talk');
    if (L.moodNow(e) === 'irritated') return { en: 'I haven’t forgotten what you said.', ja: 'あのときの言葉、忘れてないわ。' };
    if (e.status === 'married') out.push(['There you are. I was hoping you’d come home.', '来てくれたのね。帰りを待ってたの。']); else if (e.status === 'dating' || e.status === 'engaged') out.push(['There you are. I was hoping you’d come.', '来てくれたのね、待ってたの。']);
    if (gone >= 4 && k >= 2) out.push(['It’s been a while. I wondered if you’d forgotten me.', '久しぶりね。忘れられたのかと思ったわ。']);
    if (last) { const kk = last.k, t = { gift: ['That gift you gave me — I still think of it.', 'くれた贈り物、今でも思い出すわ。'], train: ['My arms still remember our sparring.', '手合わせの感触、まだ腕が覚えてるよ。'], eat: ['That meal was lovely. We should do it again.', 'あの食事、よかったわ。また行きましょう。'], spend: ['I enjoyed sitting with you the other day.', 'このあいだ一緒に座れて、楽しかったわ。'], invite: ['Thank you again for the walk.', '散歩に誘ってくれて、改めてありがとう。'], life: ['I’m glad I told you about myself.', '話を聞いてもらえて、よかったわ。'] }[kk]; if (t && d - last.d <= 6) out.push(t); }
    if (k >= 2) out.push([nm ? 'Good to see you, ' + nm + '.' : 'Good to see you.', nm ? nm + '、会えて嬉しいわ。' : '会えて嬉しいわ。']);
    if (!out.length) return null; const p = out[hash(e.id + d + e.n.talk) % out.length]; return { en: p[0], ja: p[1] };
  };
  /* the story's own bond changes feed the same book, so scripted characters appear in the Life menu too */
  if (S.on) S.on('bond', d => { try { if (d && d.delta > 0) { const sp = S.speaker(d.id); if (sp && sp.name && sp.id !== 'narr') { const e = L.ensure({ id: 's:' + d.id, name: sp.name, first: sp.name.split(' ')[0], age: 'adult', pers: 'kind', occ: '' }); e.fam = clamp(e.fam + d.delta * 8, 0, 100); e.trust = clamp(e.trust + d.delta * 4, 0, 100); e.fr = clamp(e.fr + d.delta * 5, 0, 100); touch(e); } } } catch (e) { } });
  L._t = { hash, rollDay, placeName };
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
