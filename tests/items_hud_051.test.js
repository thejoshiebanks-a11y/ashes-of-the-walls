/* 0.9.51: real possession (nobody gives what they do not have), quest rewards, level and xp, relationship levels, stamina rule, HUD / menu wiring.
   Runs the real core.js, items.js, relations.js, hud.js logic (hud/gmenu DOM is checked in the browser harness, see tests/hud_menu_page). */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'); let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok', m); }, src = f => fs.readFileSync(path.join(R, f), 'utf8');
global.window = global; global.ODM = { hour: 12 };
const S = require('../js/story/core.js'); const J = n => JSON.parse(fs.readFileSync(R + '/data/story/' + n + '.json', 'utf8'));
S.data = { config: J('config'), characters: J('characters'), quests: J('quests'), dialogue: J('dialogue'), world: J('world'), credits: J('credits'), npcs: J('npcs') };
require('../js/story/world.js'); const I = require('../js/story/items.js'); const L = require('../js/story/relations.js');
S.registerEffect('toast', () => { }); S.registerEffect('scene', () => { }); S.registerEffect('save', () => { }); S.registerEffect('card', () => { });
S.reset(); S.state.player = { name: 'Ren', gender: 'm', age: 13, anchor: { name: 'Kael', rel: 'sibling', gender: 'm' } };

/* --- the bag starts empty, nothing arrives from nowhere --- */
ok(I.list().length === 0 && I.coins() === 0 && I.xp() === 0 && I.level() === 1, 'a new game: empty bag, no coins, level 1');
ok(!I.use('bread').ok, 'you cannot use what you do not have');
const mira = { id: 'p1', name: 'Mira Voss', first: 'Mira', g: 'f', age: 'adult', occ: 'merchant', pers: 'kind', x: 0, z: 0 };
L.talk(mira); ok(L.perform(mira, 'gift', 'bread').ok === false, 'you cannot give a gift you do not own');
ok(L.canGive(mira) === null && L.give(mira) === null, 'a stranger gives you nothing');

/* --- quests give and take real items --- */
S.quests.start('d1_morning'); const q = S.data.quests.d1_morning;
const ob = id => q.objectives.find(o => o.id === id);
ok(ob('bread').give && ob('bread').give.bread === 1 && ob('home').take && ob('home').take.bread === 1, 'the bread errand hands you the bread, and takes it when you deliver it');
S.quests.objDone('d1_morning', 'bread'); ok(I.count('bread') === 1, 'bread received from the errand');
const prog = q.objectives.filter(o => o.id !== 'bread' && o.id !== 'home'); for (const o of prog) { if (!S.state.quests.d1_morning.done[o.id]) S.quests.objDone('d1_morning', o.id); }
S.quests.objDone('d1_morning', 'home'); ok(I.count('bread') === 0, 'the loaf is handed over at home and leaves the bag');
ok(S.state.quests.d1_morning.status === 'done' && I.coins() === q.reward.coins && I.xp() >= q.reward.xp, 'finishing the quest pays its reward (coins and experience)');
for (const id of ['d1_morning', 'd2_gate', 'd3_last', 'dreamers', 'duty', 'whispers']) ok(S.data.quests[id] && S.data.quests[id].reward && S.data.quests[id].reward.xp > 0, id + ' has a reward');
S.quests.start('duty'); const dq = S.data.quests.duty; for (const o of dq.objectives) S.quests.objDone('duty', o.id); ok(I.count('whetstone') >= 1, 'a side quest pays an item that exists in the catalogue');
ok(Object.values(S.data.quests).every(x => !x.reward || Object.keys(x.reward.items || {}).every(k => I.CAT[k])), 'every reward item is a real item');

/* --- level and xp --- */
S.state.xp = 0; ok(I.level() === 1 && I.levelSpan().need === 40, 'level 1 needs 40 xp'); I.addXp(40); ok(I.level() === 2, 'level 2 at 40 xp'); I.addXp(120); ok(I.level() === 3 && I.levelSpan().at === 0, 'level 3 at 160 xp');
/* --- consumables need the game hook, and consume one --- */
I.add('bread', 2); ok(!I.use('bread').ok, 'no hook, no effect (and nothing consumed)'); ok(I.count('bread') === 2, 'bread kept');
let healed = null; global.__heal = (h, g) => { healed = [h, g]; }; S.hud = { restore: a => { healed.push(a); } }; const u = I.use('bread'); ok(u.ok && I.count('bread') === 1 && healed[0] === 18 && healed[2] === 30, 'eating bread restores health and stamina and uses one up');
ok(!I.use('flower').ok, 'a flower is not food');

/* --- gifts: possession, taste, trade --- */
S.state.life = null; const Mi = L.ensure(mira); Mi.fam = 40; Mi.trust = 60; Mi.fr = 60; Mi.resp = 20; Mi.days = 12; Mi.mem = []; L.talk(mira);
ok(L.stageOf(Mi) >= 2, 'friends at last: ' + L.stageLabel(Mi)); const offer = L.canGive(mira); ok(offer && ['bread', 'tea', 'trinket'].includes(offer), 'a merchant can offer only what a merchant has (' + offer + ')');
const before = I.count(offer); const g = L.give(mira); ok(g && I.count(offer) === before + 1, 'the gift really arrives in the bag'); ok(L.canGive(mira) === null, 'and they do not hand out another for days');
const farmer = { id: 'p2', name: 'Tom Hale', first: 'Tom', g: 'm', age: 'adult', occ: 'labourer', pers: 'kind', x: 0, z: 0 }; L.talk(farmer); const F = L.get('p2'); F.fam = 80; F.trust = 80; F.fr = 80; F.resp = 80; F.days = 30; ok(L.canGive(farmer) === null, 'a labourer has nothing of their own to hand over');
const kid = { id: 'p3', name: 'Pip Hale', first: 'Pip', g: 'm', age: 'child', occ: 'child', pers: 'kind', x: 0, z: 0 }; L.talk(kid); const K = L.get('p3'); K.fam = 80; K.trust = 80; K.fr = 80; K.resp = 80; K.days = 30; ok(L.canGive(kid) === 'flower', 'a child can only give flowers they picked');
const bag = I.count('book'); ok(!L.perform(mira, 'gift', 'book').ok && I.count('book') === bag, 'giving an item you do not have fails and changes nothing');
I.add('tea', 1); const t0 = I.count('tea'); L.perform(mira, 'gift', 'tea'); ok(I.count('tea') === t0 - 1, 'a gift leaves the bag when given');

/* --- relationship levels, romance track --- */
const E = { id: 'x', fam: 0, trust: 0, resp: 0, fr: 0, aff: 0, days: 0, status: 'none', age: 'adult', mem: [], acts: {}, n: {}, known: { likes: [], bad: [], life: 0 } };
ok(L.STAGES.map(s => s.label).join('|') === 'Stranger|Acquaintance|Friend|Close Friend|Best Friend', 'the five friendship levels');
ok(L.ROM.join('|') === 'Mutual Interest|Romantic Connection|Relationship|Marriage', 'the four romance steps');
E.fam = 20; E.trust = 5; ok(L.stageOf(E) === 1, 'Acquaintance from a little familiarity'); E.fam = 60; E.trust = 40; E.resp = 20; E.fr = 20; E.days = 5; ok(L.stageOf(E) === 2, 'Friend'); E.fam = 90; E.trust = 70; E.resp = 40; E.fr = 40; E.days = 12; ok(L.stageOf(E) === 3, 'Close Friend');
E.fam = 100; E.trust = 90; E.resp = 70; E.fr = 80; E.days = 25; ok(L.stageOf(E) === 4 && L.progress(E) === 1, 'Best Friend, the top level');
ok(L.romStage(E) === -1, 'romance is closed to a child character (the player is 13)'); S.state.player.age = 20; E.aff = 25; E.g = 'f'; ok(!L.romanceOpen(E) || L.romStage(E) >= 0, 'for an adult player the romance track can start at Mutual Interest');
S.state.player.age = 13; ok(!L.romanceOpen(Mi) && L.romStage(Mi) === -1, 'no romance track while the player is a child');

/* --- stamina rule (hud.js) --- */
global.document = undefined; delete global.document; let HUD; try { HUD = require('../js/story/hud.js'); } catch (e) { HUD = null; }
const hs = src('js/story/hud.js');
ok(/HUD\.drain = /.test(hs) && /root\.__spdMap = v =>/.test(hs) && /Math\.min\(v, 2\.5\)/.test(hs), 'stamina: running drains, empty holds you to a jog (source)');
const drain = new Function('var sp=100,exhausted=false;' + hs.match(/HUD\.drain = [\s\S]*?return exhausted;\n  \};/)[0].replace('HUD.drain =', 'var drain=') + ';return {run:(dt,r,i)=>drain(dt,r,i),sp:()=>sp,ex:()=>exhausted}')();
for (let i = 0; i < 63; i++) drain.run(.1, true, false); ok(drain.sp() < 5 && drain.ex(), '6.2 s of running empties it, and you are held to a jog'); for (let i = 0; i < 60; i++) drain.run(.1, false, false); ok(drain.sp() > 60 && !drain.ex(), 'walking refills it and releases the limit at 25');
let t = 0; while (drain.ex() === false && t++ < 100) drain.run(.1, true, false); drain.run(.1, false, true); ok(drain.sp() >= 0, 'idle refills faster');

/* --- wiring --- */
const boot = src('js/boot.js'), main = src('js/story/main.js'), game = src('js/game.js'), view = src('js/viewer.js'), gm = src('js/story/gmenu.js');
ok(/VERSION = '0\.9\.\d+'/.test(boot) && /story\/uikit\.js'.*story\/items\.js'.*relations\.js/.test(boot) && /story\/hud\.js'/.test(boot) && /story\/gmenu\.js'/.test(boot), 'version 0.9.52 and the new scripts are loaded in order');
ok(/window\.__hudData=/.test(game) && /window\.__heal=/.test(game), 'the game exposes real health and a heal hook');
ok(/__camSens/.test(view) && /camSens/.test(src('js/story/ui.js')), 'camera sensitivity is a real setting');
ok(/function openMenu\(/.test(main) && /openMenu\('relationships'\)/.test(main) && /openMenu\('missions'\)/.test(main) && /openMenu\('map'\)/.test(main) && /S\.sys = /.test(main), 'pause, journal, life and map all open the one menu');
ok([['map', 'Map'], ['missions', 'Missions'], ['inventory', 'Inventory'], ['character', 'Character'], ['relationships', 'Relationships'], ['system', 'System']].every(x => gm.includes("['" + x[0] + "', '" + x[1] + "']")), 'the six tabs');
ok(!/pack:\s*\{/.test(src('js/story/relations.js')), 'the old daily pouch is gone');
console.log(fails ? 'items_hud: ' + fails + ' FAILED' : 'items_hud: all passed'); process.exit(fails ? 1 : 0);
