/* 0.9.48: nobody realistic is left in the town, repeated donors differ, a conversation partner is idle + mouth shut unless the voice is running,
   looks at you, and puts a carried load down with the real bend clip. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'); let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok', m); }, src = f => fs.readFileSync(path.join(R, f), 'utf8');
const npcs = JSON.parse(src('data/story/npcs.json'));
ok(Object.entries(npcs).every(([k, n]) => (n.kind !== 'fuse' && !/fuse/.test(n.model)) || (['hannes', 'eld', 'nanaba'].includes(k) && n.model === 'npc_' + k && n.fallback === 'creator')), 'no story NPC uses a realistic fuse body (only the canon soldiers Hannes, Eld and Nanaba, each with an anime-body fallback)');
ok(Object.entries(npcs).filter(([k, n]) => n.kind === 'creator').length >= 2 && ['marta', 'oswin'].every(k => npcs[k].kind === 'creator' && npcs[k].g && npcs[k].seed) && npcs.hannes.fallback === 'creator' && npcs.hannes.g && npcs.hannes.seed, 'marta and oswin are anime creator bodies; hannes is the canon model with an anime fallback');
const act = src('js/story/actors.js'); ok(!/key = an\.gender === 'm' \? 'fuse_man'/.test(act) && /A\.creatorBody/.test(act) && /id: 'anchor'/.test(act), 'the family anchor is an anime body too');
const crowd = src('js/story/crowd.js'); ok(!/key: n\.g === 'f' \? 'fuse_woman'/.test(crowd) && /return cre\(ck\) \? \{ key: ck, kind: 'creator' \} : null/.test(crowd), 'the crowd never falls back to a fuse body');
ok(/DTINT/.test(crowd) && /DVAR/.test(crowd) && /a\.tintFn = tc\[0\]/.test(crowd) && /DLIM = \{ npc_farmer: 3/.test(crowd), 'repeats of a donor get their own colour, height and build');
{ // distinct variants among repeats
  const tint = crowd.match(/const DTINT = (\[\[.*?\]\]);/)[1], vars = crowd.match(/const DVAR = (\[.*?\]);/)[1]; const T = eval(tint), V = eval(vars.replace(/(\w+):/g, '"$1":'));
  ok(new Set(T.map(t => t.join())).size === T.length && T.length >= 6 && V.length >= 4 && new Set(V.map(v => JSON.stringify(v))).size === V.length, 'the colour and size variants are all different from each other');
}
ok(/t\.ph = \(t\.drop && n\.carry/.test(crowd) && /N:pick_up/.test(crowd) && /C\.busy/.test(crowd) && /t\.ph = 'up'/.test(crowd), 'a load is put down and picked up with the bend animation, not teleported');
const main = src('js/story/main.js');
ok(/waitFor/.test(main) && /S\.crowd\.busy/.test(main), 'the first words wait until the person has put their load down');
ok(/UI\.dialogue\.onChoices = allQuiet/.test(main) && /onChoices\(\)/.test(src('js/story/ui.js')), 'the moment your answers appear the other person stops talking');
ok(!/ACT\.talking\(id, l\.speaker\.id === id\)/.test(main), 'nobody starts the talking gesture before their voice starts');
ok(/function gazeTick/.test(main) && /pa\.lookPt/.test(main) && /a\.lookPt/.test(src('js/game.js')), 'the person you talk to turns body and head to you');
global.window = global; global.STORY = { fmt: x => x }; const MO = require('../js/story/mouth.js');
ok(!MO.speaking({ _dlg: true, cr: { clip: 'N:talk' } }) && MO.speaking({ _dlg: true, speakOn: true }) && MO.speaking({ cr: { clip: 'N:talk' } }), 'in a conversation only the real voice moves the mouth; street chat still does');
console.log(fails ? 'talk_idle_048: ' + fails + ' FAILED' : 'talk_idle_048: all passed'); process.exit(fails ? 1 : 0);
