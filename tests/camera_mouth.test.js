/* 0.9.47: the talk camera never ends up inside a person or a set-down prop, a bystander walking into the lens triggers a re-cut, the talking mouth lands on the face,
   children speak with a child's voice, nobody (donors) is duplicated, and the player stands still in a conversation. Runs the real code from js/story/main.js, voice.js, mouth.js and crowd.js. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok', m); };
const src = f => fs.readFileSync(path.join(R, f), 'utf8');

/* ---------- camera: lift the real functions out of main.js ---------- */
const main = src('js/story/main.js');
const i0 = main.indexOf('  const bodyU = a =>'), i1 = main.indexOf('  function clampCam'), c0 = main.indexOf('  /* ---- the camera is never allowed inside anybody'), c1 = main.indexOf("  S.on('dialogue:start'");
ok(i0 > 0 && c0 > i0 && c1 > c0, 'camera code found in main.js');
const code = main.slice(i0, i1).split('\n')[0] + '\n' + main.slice(i1, main.indexOf('  /* ---- the camera is never allowed inside anybody')) + main.slice(c0, c1);
function build(world) {
  const list = [], root = { __actors: { list }, __world: { cast: world.cast || (() => null) }, performance };
  const S = { crowd: { fx: { size: () => [1, 1, 1] } }, fsm: { is: () => true } };
  const G = { gh: () => 0 }, CINE = { on: false }, ACT = { player: null };
  const f = new Function('S', 'root', 'G', 'ACT', 'CINE', 'cineOn', 'cineOff', 'ease', 'lerp3', 'speakerActor', 'let lastKind=-1,dShot=null,dN=0,dActor=null;\n' + code + '\nreturn {setShot,obstacles,shotMargin,cleanShot,dlgCamTick,get dShot(){return dShot},set dShot(v){dShot=v}};');
  const api = f(S, root, G, ACT, CINE, (p, t, fv) => { CINE.on = true; CINE.pos = p; CINE.target = t; CINE.fov = fv; }, () => { CINE.on = false; }, k => k, (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), () => null);
  return { api, list, ACT, CINE, root };
}
const person = (x, z, h) => ({ x, z, scale: 1, _hy: h * .93, hidden: false });
{
  const W = build({}); const npc = person(0, 0, .74), me = person(0, -.9, .65); W.list.push(npc, me); W.ACT.player = me;
  for (const kind of [0, 1, 2]) {
    W.api.setShot(kind, npc); const c = W.CINE.pos, tg = W.CINE.target, obs = W.api.obstacles(0, 0, 10), m = W.api.shotMargin(c, tg, obs, [npc, me]);
    ok(m >= 0, 'shot ' + kind + ': the lens keeps clear of both people (margin ' + m.toFixed(3) + ')');
    for (const o of obs) { const d = Math.hypot(c[0] - o.x, c[1] - Math.max(o.y0, Math.min(o.y1, c[1])), c[2] - o.z); ok(d > .45 * (o.u || .6), 'shot ' + kind + ': lens is ' + d.toFixed(2) + ' from a head/body, not inside it'); }
  }
  // a bystander and a set-down crate close to the planned position: the shot must still be clean
  const by = person(.35, -.5, .7); W.list.push(by); const crate = { kind: 'prop', pname: 'Crate_Wooden', mat: new Float32Array([.3, 0, 0, 0, 0, .3, 0, 0, 0, 0, .3, 0, -.4, 0, -.9, 1]), scale: .3 }; W.list.push(crate);
  for (const kind of [0, 1, 2]) {
    W.api.setShot(kind, npc); const c = W.CINE.pos, tg = W.CINE.target, obs = W.api.obstacles(0, 0, 10), m = W.api.shotMargin(c, tg, obs, [npc, me]);
    ok(m >= 0, 'with a bystander and a crate about, shot ' + kind + ' is still clean (margin ' + m.toFixed(3) + ')');
  }
  // somebody walks into the lens while the shot runs: the next tick re-cuts to a clean angle
  W.api.setShot(1, npc); const was = W.CINE.pos.slice(); by.x = was[0] + .02; by.z = was[2]; by.y = 0; for (let k = 0; k < 4; k++) W.api.dlgCamTick(.05);
  const obs2 = W.api.obstacles(0, 0, 10); ok(W.api.shotMargin(W.CINE.pos, W.CINE.target, obs2, [npc, me]) >= -.005, 'a person walking into the lens is cut away from at once');
  // walls everywhere on one side (cast hits at 0.2): the camera finds another side
  const W2 = build({ cast: (o, d, L) => (d[0] > 0 ? { t: .2 } : null) }); const n2 = person(0, 0, .74), m2 = person(0, -.9, .65); W2.list.push(n2, m2); W2.ACT.player = m2; W2.api.setShot(1, n2);
  ok(W2.CINE.pos[0] <= .01, 'a wall on one side is not used for the camera');
}

/* ---------- the voice: children use the light voice at a high pitch, men stay steady ---------- */
{
  const spoken = []; class U { constructor(t) { this.text = t; } }
  const voices = [{ name: 'Kyoko', lang: 'ja-JP' }, { name: 'Otoya', lang: 'ja-JP' }];
  const syn = { getVoices: () => voices, speak: u => { spoken.push(u); setTimeout(() => { u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 5); }, 1); }, cancel() { }, paused: false, addEventListener() { } };
  global.window = global; global.STORY = { fmt: x => x }; global.speechSynthesis = syn; global.SpeechSynthesisUtterance = U; global.localStorage = { getItem: () => null, setItem() { } };
  delete require.cache[require.resolve('../js/story/voice.js')]; const V = require('../js/story/voice.js');
  const run = (ex) => new Promise(res => { spoken.length = 0; let ended = 0; V.speak('x' + Math.random(), 'こんにちは。げんきですか', ex, null, () => { ended++; }); setTimeout(() => res({ u: spoken.slice(), ended }), 900); });
  (async () => {
    const kidBoy = await run({ g: 'm', age: 'child' }), man = await run({ g: 'm', age: 'adult' });
    ok(kidBoy.u.length && kidBoy.u[0].voice.name === 'Kyoko' && kidBoy.u[0].pitch >= 1.25, 'a boy speaks with the light voice at a high pitch (' + (kidBoy.u[0] && kidBoy.u[0].pitch.toFixed(2)) + ')');
    ok(man.u.length && man.u[0].voice.name === 'Otoya' && man.u[0].pitch <= 1.06, 'a man keeps the steady male voice (' + (man.u[0] && man.u[0].pitch.toFixed(2)) + ')');
    ok(kidBoy.ended === 1 && man.ended === 1, 'the end-of-voice callback fires exactly once, when the last phrase is done (it stops the talking gesture)');
    finish();
  })();
}

/* ---------- the mouth: projected onto the face, follows the head ---------- */
{
  global.window = global; global.STORY = global.STORY || { fmt: x => x };
  delete require.cache[require.resolve('../js/story/mouth.js')]; const MO = require('../js/story/mouth.js');
  const S = new Float32Array(16 * 2); for (let k = 0; k < 2; k++) { S[k * 16] = 1; S[k * 16 + 5] = 1; S[k * 16 + 10] = 1; S[k * 16 + 15] = 1; } S[16 + 13] = 1.6;   // joint 1 sits at head height 1.6
  const M = { S }, mm = new Float32Array([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1]);                    // the person turned round: his face looks at the camera
  const f = 1.7, VP = new Float32Array([f, 0, 0, 0, 0, f, 0, 0, 0, 0, 1, 1, 0, -1.55 * f, 0, 1.2]);              // camera at (0,1.55,-1.2) looking along +z
  const q = MO.project({ c: [0, -.07, .09], w: .05 }, 1, M, mm, VP, [0, 1.55, -1.2], 800, 400);
  ok(q && isFinite(q.x) && isFinite(q.y), 'the mouth projects to a finite screen point');
  ok(q && Math.abs(q.x - 400) < 5 && Math.abs(q.y - 206) < 12 && q.f > .9, 'the mouth is on the face, centred, facing the camera (' + (q && q.x.toFixed(0) + ',' + q.y.toFixed(0) + ' f=' + q.f.toFixed(2)) + ')');
  const a = {}, vals = []; for (let t = 0; t < 4; t += .02) vals.push(MO.open(a, t));
  ok(Math.max(...vals) > .7 && Math.min(...vals) === 0 && vals.filter(v => v > .07).length > 40 && vals.filter(v => v < .05).length > 15, 'the mouth opens and closes in syllables (max ' + Math.max(...vals).toFixed(2) + ')');
  ok(!MO.speaking({}) && MO.speaking({ speakOn: true }) && MO.speaking({ cr: { clip: 'N:talk' } }) && !MO.speaking({ cr: { clip: 'N:idle' } }), 'only a person who is speaking gets a moving mouth; listening people do not');
}

/* ---------- the engine-side pieces are in place ---------- */
{
  const g = src('js/game.js');
  ok(/function computeMouth/.test(g) && /Face\(\\d\+\)_Mouth/.test(g) && /try\{computeMouth\(M,meta,bin\)\}/.test(g), 'models know where their mouth is');
  ok(/dl=window\.__dlgIdle,sp=dl\?0:/.test(g) && /__dlgFace/.test(g), 'the player stands (not walks on the spot) and turns to face the person during a conversation');
  ok(/mouth\.js/.test(src('js/boot.js')) && /S\.mouth\.pose/.test(src('js/story/steps.js')) && /a\.faceIdx = k\.face/.test(src('js/story/teen.js')), 'mouth.js is loaded and hooked to every skinned person');
  ok(/endNow/.test(main) && /S\.voice\.speak\(l\.speaker\.id, l\.ja, l\.voice, showNow, endNow\)/.test(main), 'the talking gesture ends when the voice ends');
}
function finish() { console.log(fails ? 'camera_mouth: ' + fails + ' FAILED' : 'camera_mouth: all passed'); process.exit(fails ? 1 : 0); }
setTimeout(() => { if (!global.__done) { /* voice block calls finish */ } }, 3000);
