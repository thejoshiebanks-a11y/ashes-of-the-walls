/* 0.9.50: the Emotional Intelligence & Relationship System: gradual bonds, memory, moods, gifts, activities played through the real conversation engine,
   romance locked for a child character and fully working for an adult, save round-trip, calendar. Runs the real relations.js and chat.js. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'); let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok', m); }, src = f => fs.readFileSync(path.join(R, f), 'utf8');
global.window = global; const ev = [];
global.ODM = { hour: 9 };
const S = global.STORY = { state: { day: 1, player: { name: 'Ren', age: 13, gender: 'm' }, clock: { hour: 9 }, bonds: {} }, emit: (k, d) => ev.push([k, d]), on() { }, speaker: id => id === 'narr' ? { id: 'narr', name: '', mono: '' } : { id, name: id }, bond: () => 0, addBond() { }, fmt: x => x, data: { chat: JSON.parse(src('data/story/chat.json')) } };
let gen = null; S.dialogue = { startDyn: g => { gen = g; return true; }, cur: null };
require('../js/story/items.js'); const L = require('../js/story/relations.js'); delete require.cache[require.resolve('../js/story/chat.js')]; const CH = require('../js/story/chat.js');
const person = (id, extra) => Object.assign({ id, name: 'Mira Voss', first: 'Mira', g: 'f', age: 'adult', occ: 'baker', pers: 'kind', x: 0, z: 0 }, extra || {});
const mira = person('p1'), day = d => { while (L.day() < d) L._t.rollDay(); };

/* --- gradual progression: coming back is what counts --- */
L.talk(mira); L.talk(mira); const e = L.get('p1');
ok(e.days === 1 && L.stageOf(e) === 0, 'talking twice in a day counts once, still a stranger');
for (let d = 2; d <= 12; d++) { day(d); ODM.hour = 9; L.talk(mira); }
ok(L.stageOf(e) >= 1 && L.stageOf(e) <= 2, 'twelve days of only chatting reach acquaintance/friend, not close friend (stage ' + L.stageOf(e) + ', fam ' + e.fam.toFixed(0) + ')');
ok(L.stageOf(L.get('p1')) < 3, 'chat alone never makes a close friend');

/* --- activities need familiarity, hour and mood --- */
const fresh = person('p2', { name: 'Tomas Reyn', first: 'Tomas', g: 'm', pers: 'gruff', occ: 'guard' }); L.talk(fresh);
ok(!L.menu(L.get('p2')).some(x => x.kind === 'train' && x.ok), 'a new acquaintance will not train with you yet');
const t0 = ODM.hour; ODM.hour = 23; ok(L.can(e, 'eat').ok === false && /hour/i.test(L.can(e, 'eat').why), 'no meal together at 23:00'); ODM.hour = 12;
const e2 = L.get('p2'); e2.fam = 40; e2.acts = {};
const day0 = L.day(), r = L.perform(fresh, 'train'); ok(r.ok && r.narr && r.say && r.act === 'N:chop', 'training together plays a scene with an animation clip');
ok(e2.resp > 0 && Math.abs(ODM.hour - 13.5) < .01 || L.day() > day0, 'the activity moves game time forward (' + ODM.hour.toFixed(1) + ')');
ok(L.perform(fresh, 'train').ok === false, 'the same activity cannot be repeated on the same day');
ok(L.get('p2').mem.some(m => /Trained/.test(m.t)), 'the activity is remembered');
const elder = person('p3', { age: 'elder', first: 'Old' }); L.talk(elder); L.get('p3').fam = 40; ok(!L.menu(L.get('p3')).some(x => x.kind === 'train'), 'an elder is not offered sparring');
const kid = person('p4', { age: 'child' }); L.talk(kid); L.get('p4').fam = 40; ok(!L.menu(L.get('p4')).some(x => /confess|date|propose|marry/.test(x.kind)), 'a child is never offered anything romantic');

/* --- gifts: taste, discovery, diminishing returns --- */
const P = L.profile(L.get('p1')), like = P.likes[0], bad = P.bad[0]; S.items.add(like, 3); S.items.add(bad, 3);
const fr0 = e.fr; const g1 = L.perform(mira, 'gift', like); ok(g1.ok && g1.level === 'love' && e.fr > fr0 && e.known.likes.includes(like), 'a liked gift raises friendship and the taste becomes known');
e.acts = {}; const fr1 = e.fr; L.perform(mira, 'gift', like); const d2 = e.fr - fr1; e.acts = {}; const g3 = L.perform(mira, 'gift', bad); ok(d2 < 4.8 && g3.level === 'bad' && e.known.bad.includes(bad), 'repeating a gift gives less; a disliked gift is noticed');
ok(L.moodNow(e) === 'sad', 'a gift they dislike leaves them downcast');
const inv = L.perform(mira, 'life'); ok(inv.ok && inv.topic && inv.lead, 'asking about their life is available to acquaintances');

/* --- mood: insults upset, an upset person refuses --- */
L.insult(fresh); ok(L.moodNow(L.get('p2')) === 'irritated' && L.can(L.get('p2'), 'eat').ok === false, 'after an insult they refuse to spend time with you');
ok(/forgotten what you said/.test(L.greeting(fresh).en), 'and they bring it up when you return');
L.get('p2').until = L.day() - 1; ok(L.moodNow(L.get('p2')) === 'calm', 'moods fade with time');

/* --- memory-based greeting --- */
e.mood = 'calm'; e.until = 0; e.mem.push({ d: L.day(), k: 'train', t: 'Trained together' }); const g = L.greeting(mira); ok(g && g.en && g.ja, 'a friend greets you with something they remember');

/* --- romance: locked for a child, complete for an adult --- */
Object.assign(e, { fam: 80, trust: 80, resp: 60, fr: 80, aff: 0, acts: {}, days: 12, status: 'none', rej: 0 });
ok(!L.adult() && !L.romanceOpen(e) && !L.menu(e).some(x => x.kind === 'confess'), 'child character: no romance options, even with a close friend');
L.perform(mira, 'spend'); ok(e.aff === 0, 'affection never grows while the character is a child');
S.state.player.age = 19; e.acts = {}; day(L.day() + 1); ODM.hour = 18;
for (let i = 0; i < 14 && e.aff < 55; i++) { day(L.day() + 1); ODM.hour = 12; e.acts = {}; L.perform(mira, 'spend'); L.perform(mira, 'eat'); L.perform(mira, 'invite'); }
ok(e.aff >= 30, 'with an adult character affection grows through shared time (' + e.aff.toFixed(0) + ')');
const keep = L.profile(e).orient; e.fr = 90; e.trust = 90;
let tries = 0; while (e.aff < 52 && tries++ < 40) { day(L.day() + 1); ODM.hour = 12; e.acts = {}; L.perform(mira, 'spend'); L.perform(mira, 'invite'); S.items.add('flower', 3); L.perform(mira, 'gift', 'flower'); }
ODM.hour = 12; e.acts = {}; const early = L.compatible(e); const c1 = L.perform(mira, 'confess');
if (early) { ok(c1.ok && e.status === 'dating', 'a compatible, close adult accepts a confession and you are together'); }
else { ok(c1.ok && e.status === 'none', 'an incompatible person kindly declines'); e.status = 'dating'; }
for (let i = 0; i < 6; i++) { day(L.day() + 1); ODM.hour = 17; e.acts = {}; L.perform(mira, 'date'); }
ok(e.dates >= 5 && L.menu(e).some(x => x.kind === 'date' && x.ok === false) === false || e.dates >= 5, 'dates build up over days');
e.aff = 95; e.trust = 90; day(L.day() + 1); ODM.hour = 12; e.acts = {}; const pr = L.perform(mira, 'propose'); ok(pr.ok && e.status === 'engaged', 'a long, close relationship can lead to an engagement');
ok(L.perform(mira, 'marry').ok === false, 'the wedding waits a couple of days after the engagement'); day(L.day() + 2); ODM.hour = 12; e.acts = {}; const mr = L.perform(mira, 'marry'); ok(mr.ok && e.status === 'married' && S.state.life.fam.home === 'p1', 'marriage works and records a household for the future family update');
ok(ev.some(x => x[0] === 'rel:status') && S.state.life.log.some(l => /married/.test(l.t)), 'big moments are logged');
ok(L.family.ready === false && Array.isArray(L.family.kids()), 'family life is only a reserved, empty structure');

/* --- calendar --- */
ODM.hour = 23.5; L.tick(); const d3 = L.day(); ODM.hour = .4; L.tick(); ok(L.day() === d3 + 1, 'the life calendar advances when the game clock passes midnight');
const d4 = L.day(); ODM.hour = 22; L.advance(3); ok(L.day() === d4 + 1 && ODM.hour < 2, 'activities that run past midnight start a new day');
S.state.inv = {}; L._t.rollDay(); L._t.rollDay(); ok(Object.keys(L.pack()).length === 0, 'nothing appears from nowhere: a new day gives you no items');

/* --- save round trip --- */
const snap = JSON.parse(JSON.stringify(S.state)); S.state = snap; ok(L.get('p1').status === 'married' && L.get('p1').mem.length > 3 && L.pack(), 'everything survives a save and load');

/* --- the conversation engine plays it --- */
S.state.player.age = 13; S.state.life.ppl.p5 = undefined; delete S.state.life.ppl.p5;
const n5 = Object.assign(person('p5', { first: 'Anja', name: 'Anja Holt', pers: 'cheerful' }), { q: [], actor: null }); L.talk(n5); L.get('p5').fam = 30; ODM.hour = 12; CH.open(n5);
const first = gen.first(); ok(first.choices && first.choices.some(c => c.social), 'every conversation offers “Do something together…”');
gen.cur = first; const soc = gen.next(first.choices.findIndex(c => c.social)); ok(soc.choices && soc.choices.some(c => c.act === 'eat') && soc.choices.some(c => c.back) && soc.choices.some(c => c.act === 'gift'), 'the menu lists what is possible now, with a way back');
S.dialogue.cur = { dyn: gen }; gen.cur = soc; ODM.hour = 12; const nar = gen.next(soc.choices.findIndex(c => c.act === 'eat'));
ok(nar.speaker.id === 'narr' && /meal/i.test(nar.t) && nar.act === 'N:interact2', 'eating together starts with a narrated scene and plays a clip');
const rep = gen.next(null); ok(rep.speaker.id !== 'narr' && rep.ja && rep.t, 'then they answer in character, with Japanese speech');
let guard = 0, cur = rep; while (cur && !cur.choices && guard++ < 5) cur = gen.next(null); ok(cur && cur.choices, 'the conversation returns to normal afterwards');
gen.cur = cur; const gm = gen.next(cur.choices.findIndex(c => c.social)); gen.cur = gm; const gi = gen.next(gm.choices.findIndex(c => c.act === 'gift')); ok(!gi.choices.some(c => c.gift), 'with an empty bag there is nothing to give'); S.items.add('flower', 1); gen.cur = cur; const gm2 = gen.next(cur.choices.findIndex(c => c.social)); gen.cur = gm2; const gi2 = gen.next(gm2.choices.findIndex(c => c.act === 'gift')); ok(gi2.choices.some(c => c.gift) && gi2.choices.some(c => c.back), 'the gift menu lists what is really in your bag');
ok(/function gazeTick/.test(src('js/story/main.js')) && /npc: node\.npc/.test(src('js/story/dialogue.js')) && /speaker\.id === 'narr'\) return/.test(src('js/story/main.js')), 'the speaking person is known to the talk animation and mouth (the real cause of the missing mouth), narration never moves a mouth');
ok(/relations\.js/.test(src('js/boot.js')) && /life_ui\.js/.test(src('js/boot.js')) && /data-m="life"/.test(src('js/game.js')) && /KeyL/.test(src('js/story/main.js')) && /Life & Relationships/.test(src('js/story/main.js')), 'menu, HUD heart and the L key are wired');
console.log(fails ? 'eirs: ' + fails + ' FAILED' : 'eirs: all passed'); process.exit(fails ? 1 : 0);
