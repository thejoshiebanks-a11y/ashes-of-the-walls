/* 0.9.49: relationships are earned over days; romance/family stay locked while the character is a child. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'); let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok', m); };
global.window = global; const ev = []; global.STORY = { state: { day: 1, player: { age: 13 } }, emit: (k, d) => ev.push([k, d]), on() { } };
const REL = require('../js/story/relations.js'), S = global.STORY;
let r = REL.talked('p1', 'Mira', 'f', 'adult'); ok(r.gained >= 6 && r.stage === 0, 'one talk gives points but no friendship');
for (let i = 0; i < 10; i++) REL.talked('p1', 'Mira');
ok(REL.get('p1').days === 1 && REL.get('p1').pts === r.gained, 'talking ten times on one day counts once (no grinding)');
const stages = []; for (let d = 2; d <= 40; d++) { S.state.day = d; const x = REL.talked('p1', 'Mira'); if (x.up) stages.push([d, x.stage]); }
ok(stages.length === 3 && stages[0][1] === 1 && stages[1][1] === 2 && stages[2][1] === 3, 'daily visits climb acquaintance → friend → close friend');
ok(stages[1][0] >= 6 && stages[2][0] >= 15 && stages[2][0] <= 30, 'friend takes ≥6 days, close friend ≥15 days (days ' + stages.map(s => s[0]).join(',') + ')');
S.state.day = 100; REL.talked('p2', 'Tomas'); S.state.day = 103; REL.talked('p2', 'Tomas'); S.state.day = 106; REL.talked('p2', 'Tomas');
ok(REL.stageOf(REL.get('p2')) <= 1, 'rare visits barely move a bond');
ok(!REL.adult() && !REL.romanceOpen(REL.get('p1')), 'romance and family stay locked for a child character, even at close friend');
S.state.player.age = 19; ok(REL.romanceOpen(REL.get('p1')) && !REL.romanceOpen({ pts: 999, days: 99, age: 'child' }), 'they unlock only for an adult character, and never with a child');
ok(ev.some(e => e[0] === 'rel:stage') && REL.list()[0].name === 'Mira' && REL.progress(REL.get('p1')) === 1 && /Closer ties/.test((S.state.player.age = 13, REL.nextHint(REL.get('p1')))), 'events, list and hints work');
const b = fs.readFileSync(path.join(R, 'js/boot.js'), 'utf8'); ok(/relations\.js/.test(b) && /0\.9\.49/.test(b), 'relations.js is loaded; version 0.9.49');
console.log(fails ? 'relations: ' + fails + ' FAILED' : 'relations: all passed'); process.exit(fails ? 1 : 0);
