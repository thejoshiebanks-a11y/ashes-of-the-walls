/* Ashes of the Walls — story main: wires the story layer into the live game.
   Flow: tap gate -> splash (silence, wind, a Titan's footstep, a crow) -> title over the dawn district ->
   Begin journey: cold open (the wall, lightning, the Colossal) -> the registry -> three days in Shiganshina -> the breach. */
(function (root) {
  'use strict';
  const S = root.STORY, UI = S.ui, SV = S.save, AU = S.audio, ACT = S.actors, DST = S.destiny, doc = root.document;
  const VERSION = root.__APP_VERSION || '0.3.0';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const once = ev => new Promise(res => { const off = S.on(ev, d => { off(); res(d); }); });
  const getJSON = u => fetch(u + '?v=' + VERSION).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
  const tryA = (fn, tag) => { try { return fn(); } catch (e) { console.warn('[story] ' + (tag || 'actors') + ' failed', e); } };
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const anim = (ms, fn) => new Promise(res => { const t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / ms); try { fn(k); } catch (e) { console.warn(e); } k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });

  // The game must not run ODM, Titans or physics until the story layer says so.
  root.__freeze = true; root.__noOdm = true; root.__noTitan = true; root.__hideAvatar = true;
  const CINE = root.__cine = { on: false, pos: [0, 5, 0], target: [0, 5, 1], fov: 1.1 };
  const cineOn = (pos, target, fov) => { CINE.on = true; CINE.pos = pos; CINE.target = target; CINE.fov = fov || 1.1; };
  const cineOff = () => { CINE.on = false; };
  let mode = null, resumeState = 'play', dlgNpc = null, titleT0 = 0, stage = null, dayBusy = false;
  const DAY_Q = { 2: 'd2_gate', 3: 'd3_last' }, DAY_NAME = { 1: ['Day 1', 'Dawn. Shiganshina District, year 845'], 2: ['Day 2', 'The gate'], 3: ['Day 3', 'The last good day'] };

  /* ================= game bridge ================= */
  const G = {
    ready: () => !!(root.__ready && root.__E && root.__st && root.ODM && root.ODM.ready && root.__world && root.__actors && doc.querySelector('#odm .lv')),
    pos: () => { const H = root.__world.H(); return { x: H[0], y: H[1], z: H[2] }; },
    gh: (x, z) => root.__world.gh(x, z),
    clearKeys() { const K = root.ODM.tst.K; for (const k in K) K[k] = false; },
    teleport(x, z, yaw, pitch) {
      root.ODM.tst.setH([x, G.gh(x, z) + root.__actors.HH + 0.05, z]);
      if (yaw != null) root.__st.wyaw = yaw; if (pitch != null) root.__st.wpitch = pitch;
    },
    clearAt(x, z) {
      const W = root.__world, y = W.gh(x, z);
      if (!isFinite(y)) return false;
      if (W.inCanal && W.inCanal(x, z)) return false;
      if (W.cast([x, y + 1, z], [0, 1, 0], 5)) return false;
      for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) if (W.cast([x, y + 1, z], d, 0.9)) return false;
      return true;
    },
    snap(x, z) {
      if (G.clearAt(x, z)) return { x, z, moved: 0 };
      for (let r = 1.5; r <= 16; r += 1.5) for (let a = 0; a < 360; a += 30) {
        const rx = x + Math.cos(a * Math.PI / 180) * r, rz = z + Math.sin(a * Math.PI / 180) * r;
        if (G.clearAt(rx, rz)) return { x: rx, z: rz, moved: r };
      }
      return { x, z, moved: -1 };
    },
    project(x, y, z) {
      const m = root.__E.vp; if (!m) return null;
      return { cx: m[0] * x + m[4] * y + m[8] * z + m[12], cy: m[1] * x + m[5] * y + m[9] * z + m[13], cw: m[3] * x + m[7] * y + m[11] * z + m[15] };
    }
  };
  const yawTo = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
  async function settle(ms) { root.__freeze = false; await sleep(ms); applyFsm(); }

  /* ================= state machine side effects ================= */
  const HIDE_HUD = ['boot', 'intro', 'title', 'creator', 'credits', 'ending'];
  function applyFsm() {
    const st = S.fsm.state, b = doc.body;
    root.__freeze = st !== 'play' || mode === null;
    root.__dlgIdle = st === 'dialogue'; if (!root.__dlgIdle) root.__dlgFace = null;
    if (root.__freeze && G.ready()) G.clearKeys();
    b.className = b.className.replace(/\bsv-s-\S+/g, '').trim() + ' sv-s-' + st;
    b.classList.toggle('sv-hidehud', HIDE_HUD.includes(st) || mode === null || (st === 'dialogue' && resumeState === 'play'));
    b.classList.toggle('sv-story', mode === 'story'); b.classList.toggle('sv-sandbox', mode === 'roam'); b.classList.toggle('sv-noodm', !!root.__noOdm);
    const playing = st === 'play' && mode !== null;
    UI.setHudButtons(playing);
    if (!playing) { UI.setTalk(null); UI.syncMarkers([]); UI.track.hidden = true; } else refreshTracker();
  }
  S.on('fsm', applyFsm);

  /* ================= effects the data can call ================= */
  S.registerEffect('toast', e => UI.toast(e.text));
  S.registerEffect('card', e => UI.card(e.title, e.sub, e.ms));
  S.registerEffect('flash', e => UI.flash(e.ms));
  S.registerEffect('shake', e => UI.shake(e.ms));
  S.registerEffect('save', () => doSave('auto'));
  S.registerEffect('scene', e => { const f = scenes[e.id]; if (f) f().catch(err => console.error('[story] scene failed', e.id, err)); else console.warn('[story] unknown scene', e.id); });

  /* ================= dialogue wiring (with a shoulder camera) ================= */
  function speakerActor(id) { return id === 'anchor' ? ACT.anchor : ACT.npcs[id]; }
  /* Shots modelled on the game's conversations: an over-the-shoulder two-shot (your shoulder soft in the corner, the other person on the right third), a close-up on whoever speaks,
     and the reverse from behind them back to you. Everything is measured from the REAL head heights of both bodies (read from the skeleton), so it frames a child, a man or a giant correctly. */
  let lineSeq = 0, dShot = null, dN = 0, dActor = null, lastKind = -1;
  const bodyU = a => { const g = G.gh(a.x, a.z), hy = a._hy != null ? a._hy : g + Math.max(.45, a.scale * 1.7 * .93); return { g, hy, u: Math.max(.4, hy - g) }; };
  function clampCam(tg, c, minY) {                                 // never inside a wall, never under the ground
    const W = root.__world, dx = c[0] - tg[0], dy = c[1] - tg[1], dz = c[2] - tg[2], L = Math.hypot(dx, dy, dz) || 1;
    try { const h = W.cast(tg, [dx / L, dy / L, dz / L], L); if (h && h.t != null && h.t < L) { const k = Math.max(.3, h.t - .12) / L; c = [tg[0] + dx * k, tg[1] + dy * k, tg[2] + dz * k]; } } catch (e) { }
    const g = G.gh(c[0], c[2]); if (isFinite(g)) c[1] = Math.max(c[1], g + minY); return c;
  }
  /* ---- the camera is never allowed inside anybody or anything. Every person is a capsule (ground to just over the head) and every set-down prop a box-ish capsule; a shot is only used when the lens keeps a safe distance
     from all of them (more than the near plane and the head's own size), is not blocked by a bystander or a wall, and does not sit under the ground. Candidate shots are tried from the preferred angle outwards (sideways, further back, a little higher)
     until one is clean. While the shot runs, anybody who walks into it triggers an immediate re-cut to a clean angle. ---- */
  const PROPFX = () => S.crowd && S.crowd.fx;
  function obstacles(x, z, R) {
    const out = [], L = root.__actors && root.__actors.list || [], FX = PROPFX();
    for (const b of L) {
      if (!b || b.hidden) continue; const isProp = b.kind === 'prop' || b.key === 'props';
      if (isProp) {
        if (!b.pname || !b.mat || !FX || !FX.size) continue; const m = b.mat, bx = m[12], bz = m[14], dx = bx - x, dz = bz - z; if (dx * dx + dz * dz > R * R) continue;
        const sz = FX.size(b.pname), s = Math.hypot(m[0], m[2]) || b.scale || 1, r = Math.max(sz[0], sz[2]) * .5 * s * 1.05; if (m[13] > G.gh(bx, bz) + .5) continue;       // a prop in somebody's hands is part of its holder
        out.push({ b, prop: true, x: bx, z: bz, y0: m[13], y1: m[13] + sz[1] * s, r, need: r + .1 }); continue;
      }
      if (b.static) continue; const dx = b.x - x, dz = b.z - z; if (dx * dx + dz * dz > R * R) continue;
      const N = bodyU(b); out.push({ b, x: b.x, z: b.z, y0: N.g, y1: N.hy + .12 * N.u, r: .3 * N.u, u: N.u, need: .72 * N.u });
    }
    return out;
  }
  const segD = (c, o) => { const y = Math.max(o.y0, Math.min(o.y1, c[1])); return Math.hypot(c[0] - o.x, c[1] - y, c[2] - o.z); };
  function shotMargin(c, tg, obs, keep) {                                     // >= 0: clean. How far inside the nearest forbidden zone the lens is, or how blocked the view is, when negative
    let m = 1e9;
    for (const o of obs) {
      const sub = !o.prop && keep.indexOf(o.b) >= 0, need = sub ? o.need * .86 : o.need; m = Math.min(m, segD(c, o) - need);
      if (!sub) { const sx = tg[0] - c[0], sz = tg[2] - c[2], L2 = sx * sx + sz * sz || 1, t = ((o.x - c[0]) * sx + (o.z - c[2]) * sz) / L2; if (t > .03 && t < .97) { const hx = c[0] + sx * t - o.x, hz = c[2] + sz * t - o.z, ry = c[1] + (tg[1] - c[1]) * t; if (ry > o.y0 - .05 && ry < o.y1 + .05) m = Math.min(m, Math.hypot(hx, hz) - (o.r + .06)); } }
    }
    return m;
  }
  function wallOk(tg, c) { try { const dx = c[0] - tg[0], dy = c[1] - tg[1], dz = c[2] - tg[2], L = Math.hypot(dx, dy, dz) || 1, h = root.__world.cast(tg, [dx / L, dy / L, dz / L], L); return !(h && h.t != null && h.t < L + .06); } catch (e) { return true; } }
  const CANDS = (() => { const o = []; for (const a of [0, .32, -.32, .64, -.64, .96, -.96, 1.3, -1.3, 1.7, -1.7, 2.2, -2.2, Math.PI]) for (const r of [1, 1.3, 1.65, 2.1]) for (const h of [0, .16, .34]) o.push({ a, r, h, c: Math.abs(a) * .9 + (r - 1) * 1.1 + h * 2.2 }); return o.sort((p, q) => p.c - q.c); })();
  function cleanShot(tg, pos, u, keep) {
    const obs = obstacles(tg[0], tg[2], 12 * u + 3), base = Math.atan2(pos[0] - tg[0], pos[2] - tg[2]), rad = Math.hypot(pos[0] - tg[0], pos[2] - tg[2]) || u, minY = u * .12; let best = null, bm = -1e9;
    for (const k of CANDS) {
      const ang = base + k.a, r = rad * k.r; let c = [tg[0] + Math.sin(ang) * r, pos[1] + k.h * u, tg[2] + Math.cos(ang) * r];
      const g = G.gh(c[0], c[2]); if (isFinite(g) && c[1] < g + minY) c[1] = g + minY;
      let m = shotMargin(c, tg, obs, keep); if (m >= 0 && !wallOk(tg, c)) m = -.5 - k.c * .01;
      if (m >= 0) return c; if (m > bm) { bm = m; best = c; }
    }
    return best || pos;
  }
  /* the last line of defence: when no preferred angle is clean (you are backed against a wall, in a doorway, among a crowd) search a ring of wider and higher angles for one that is clear of every body
     and every wall; if even that fails the lens goes straight up above the two heads and looks down. A lens inside a head is never an option. */
  function safeShot(tg, pos, u, keep, obs) {
    const base = Math.atan2(pos[0] - tg[0], pos[2] - tg[2]); let best = null, bs = -1e9;
    for (const r of [1.2, 1.6, 2.1, 2.8, 3.6]) for (let i = 0; i < 24; i++) {
      const ang = base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .26;
      for (const h of [.25, .6, 1.0, 1.5]) {
        const c = [tg[0] + Math.sin(ang) * r * u, tg[1] + h * u, tg[2] + Math.cos(ang) * r * u], g = G.gh(c[0], c[2]); if (isFinite(g) && c[1] < g + u * .12) c[1] = g + u * .12;
        if (!wallOk(tg, c) || shotMargin(c, tg, obs, keep) < 0) continue;
        const sc = -(r * .6 + h * .5 + Math.abs(ang - base) * .4); if (sc > bs) { bs = sc; best = c; }
      }
    }
    if (best) return best;
    let top = tg[1]; for (const o of obs) top = Math.max(top, o.y1); return [tg[0] + .02, top + 1.0 * u, tg[2] + .02];
  }
  let shotArgs = null, reCut = 0;
  function setShot(kind, a) {
    const p = ACT.player; if (!a || !p) return cineOff(); lastKind = kind; shotArgs = [kind, a];
    const N = bodyU(a), P = bodyU(p), dx = a.x - p.x, dz = a.z - p.z, D = Math.hypot(dx, dz) || 1, d = [dx / D, dz / D], r = [d[1], -d[0]], u = Math.max(N.u, P.u * .9);
    let pos, tg, fov;
    if (kind === 1) { pos = [a.x - d[0] * u * 1.0 + r[0] * u * .2, N.hy - u * .03, a.z - d[1] * u * 1.0 + r[1] * u * .2]; tg = [a.x - r[0] * u * .02, N.hy - u * .06, a.z - r[1] * u * .02]; fov = .5; }                           // close-up on the speaker
    else if (kind === 2) { pos = [a.x + d[0] * u * .75 - r[0] * u * .38, N.hy + u * .02, a.z + d[1] * u * .75 - r[1] * u * .38]; tg = [p.x + r[0] * u * .13, P.hy - u * .05, p.z + r[1] * u * .13]; fov = .56; }                  // reverse: from behind them, to you
    else { pos = [p.x - d[0] * u * .62 + r[0] * u * .42, P.hy + u * .05, p.z - d[1] * u * .62 + r[1] * u * .42]; tg = [a.x - r[0] * u * .13, N.hy - u * .07, a.z - r[1] * u * .13]; fov = .6; }                                  // over your shoulder
    pos = clampCam(tg, cleanShot(tg, pos, u, [a, p]), u * .12);
    try { const obs = obstacles(tg[0], tg[2], 12 * u + 3); if (shotMargin(pos, tg, obs, [a, p]) < 0 || !wallOk(tg, pos)) pos = safeShot(tg, pos, u, [a, p], obs); } catch (e) { }
    const k = .05; dShot = { p0: pos.slice(), t0: tg.slice(), p1: [pos[0] + (tg[0] - pos[0]) * k, pos[1] + (tg[1] - pos[1]) * k, pos[2] + (tg[2] - pos[2]) * k], t: 0, fov, dur: 9, r, u, keep: [a, p] };
    cineOn(pos, tg, fov);
  }
  function dialogueCamera(charId) { const a = typeof charId === 'string' ? speakerActor(charId) : charId; dActor = a; root.__dlgFace = a || null; dN = 0; if (a) { a.onPose = a.onPose || (S.steps && S.steps.sense); } setShot(0, a); }
  /* the person you are talking to turns body and head to you, and keeps doing so if you shift; the head looks at your head */
  function gazeTick() {
    try {
      const pa = dActor, P = ACT.player; if (!pa || !P) return; pa._dlg = true; const hy = x => x._hy != null ? x._hy : (x.gy || G.gh(x.x, x.z)) + (x.scale || .4) * 1.7 * .93; pa.lookPt = [P.x, hy(P), P.z]; P.lookPt = [pa.x, hy(pa), pa.z]; P._dlgLook = true;          // eye to eye: the head height is the real, absolute one
      const n = lastChatNpc; if (n && n.actor === pa && n.q && n.q[0] && n.q[0].s === 'interacting') n.q[0].face = [P.x, P.z]; else if (!n || n.actor !== pa) pa.lookAt = [P.x, P.z];
    } catch (e) { }
  }
  function gazeOff() { try { if (dActor) { dActor.lookPt = null; dActor._dlg = false; } const P = ACT.player; if (P && P._dlgLook) { P.lookPt = null; P._dlgLook = false } } catch (e) { } }
  function dlgCamTick(dt) {                                       // a slow push-in and the faintest hand-held drift; and a watch that nobody (or nothing) has walked into the lens or in front of it
    gazeTick(); if (root.__camHold) return;
    if (!dShot || !CINE.on || !S.fsm.is('dialogue')) return; dShot.t = Math.min(dShot.dur, dShot.t + dt); const k = ease(dShot.t / dShot.dur), w = performance.now() * .001, sw = Math.sin(w * .7) * .003 * dShot.u, sh = Math.sin(w * .9 + 1) * .002 * dShot.u;
    CINE.pos = lerp3(dShot.p0, dShot.p1, k); CINE.pos = [CINE.pos[0] + dShot.r[0] * sw, CINE.pos[1] + sh, CINE.pos[2] + dShot.r[1] * sw]; CINE.target = dShot.t0; CINE.fov = dShot.fov * (1 - .04 * k);
    if (shotArgs && (reCut -= dt) <= 0) { reCut = .12; try { const obs = obstacles(CINE.pos[0], CINE.pos[2], 7 * dShot.u + 2); if (shotMargin(CINE.pos, dShot.t0, obs, dShot.keep) < -.005) { reCut = .3; setShot(shotArgs[0], shotArgs[1]); } } catch (e) { } }
  }
  S.on('dialogue:start', e => {
    if (!S.fsm.is('dialogue')) { resumeState = S.fsm.is('cutscene') ? 'cutscene' : 'play'; S.fsm.set('dialogue'); } UI.dialogue.open();
    const dyn = S.dialogue.cur && S.dialogue.cur.dyn;
    if (resumeState === 'play') { UI.letterbox(true); doc.body.classList.add('sv-letterbox'); }
    if (resumeState === 'play' && dyn && dyn.npc && dyn.npc.actor) tryA(() => dialogueCamera(dyn.npc.actor), 'camera');
    else if (resumeState === 'play' && mode === 'story' && dlgNpc) tryA(() => dialogueCamera(dlgNpc), 'camera');
  });
  S.on('dialogue:line', l => {                                       // a person who is carrying something first puts it down; only then do they speak
    const waitFor = l.npc || lastChatNpc, t0 = performance.now(), seq = lineSeq + 1; if (!(waitFor && S.crowd && S.crowd.busy && S.crowd.busy(waitFor))) return runLine(l);
    UI.dialogue.prep(l); const w = () => { if (S.dialogue.cur == null || lineSeq + 1 !== seq) return; if (S.crowd.busy(waitFor) && performance.now() - t0 < 2500) return setTimeout(w, 60); runLine(l); }; setTimeout(w, 60);
  });
  function runLine(l) {
    for (const id of [...Object.keys(ACT.npcs), 'anchor']) ACT.talking(id, false);      // nobody gestures until their voice actually starts (speakFlag)
    UI.dialogue.prep(l);                                             // name tab at once, old words gone
    const mine = ++lineSeq; let shown = false;
    if (l.act && l.npc && S.crowd && S.crowd.act) { try { S.crowd.act(l.npc, l.act); } catch (e) { } } else if (l.npc && S.crowd && S.crowd.act && l.speaker.id === 'narr') { try { S.crowd.act(l.npc, null); } catch (e) { } }
    const speakFlag = on => { try { if (l.speaker.id === 'narr') return; if (l.npc && S.crowd && S.crowd.setTalk) S.crowd.setTalk(l.npc, on); else { if (on && ACT.npcs[l.speaker.id]) lastStoryNpc = l.speaker.id; ACT.talking(l.speaker.id, on); const sa = ACT.npcs[l.speaker.id]; if (sa) sa.speakOn = on; } } catch (e) { } };
    const showNow = info => { if (shown || mine !== lineSeq || S.dialogue.cur == null) return; shown = true; UI.dialogue.show(l, info); speakFlag(true);
      const secs = (info && info.dur) || (String(l.text || '').length * .055 + .4); setTimeout(() => { if (mine === lineSeq) speakFlag(false); }, secs * 1000 + 1200); };         // safety net only; the real end of the voice (below) stops the gesture at once
    const endNow = () => { if (mine !== lineSeq) return; if (!shown) showNow(); speakFlag(false); };                    // the voice has finished: stop the talking gesture, stand and listen
    let spoke = false; if (S.voice) { try { spoke = S.voice.speak(l.speaker.id, l.ja, l.voice, showNow, endNow); } catch (e) { } }
    if (!spoke) showNow(); else setTimeout(() => showNow(), 1200);                  // the subtitle starts with the voice; if a phone never reports the start, it still appears
    if (resumeState === 'play' && dActor) {
      dN++; const isMe = l.speaker.id === 'player', sa = isMe ? null : (speakerActor(l.speaker.id) || dActor), needPic = !isMe && l.speaker.id !== 'narr' && !!l.speaker.name && S.faces && !S.faces.get(l.speaker.name),
        k = isMe ? 2 : needPic ? 1 : (dN === 1 ? 0 : lastKind === 1 ? 0 : 1);      // a speaker with no portrait yet is framed face-on (close-up) so the picture can be taken; YOUR lines show you from behind them
      tryA(() => setShot(k, k === 2 ? dActor : (sa || dActor)), 'camera');
    }
  }
  /* the moment your answers are on screen the other person stops talking: body idle, mouth shut, until they speak again */
  const allQuiet = () => { try { for (const id of [...Object.keys(ACT.npcs), 'anchor']) { ACT.talking(id, false); const sa = id === 'anchor' ? ACT.anchor : ACT.npcs[id]; if (sa) sa.speakOn = false; } if (S.crowd && S.crowd.setTalk && lastChatNpc) S.crowd.setTalk(lastChatNpc, false); const d = S.dialogue.cur && S.dialogue.cur.dyn; if (d && d.npc && S.crowd && S.crowd.setTalk) S.crowd.setTalk(d.npc, false); } catch (e) { } };
  UI.dialogue.onChoices = allQuiet;
  S.on('dialogue:choice', () => { AU.select(); allQuiet(); });
  S.on('rel:status', d => { if (mode === 'story') UI.toast(d.status === 'dating' ? 'You and ' + d.name + ' are together' : d.status === 'engaged' ? 'You and ' + d.name + ' are engaged' : 'You married ' + d.name); });
  S.on('rel:stage', d => { if (mode === 'story') UI.toast(d.stage === 1 ? d.name + ' knows you now' : d.name + ' is now your ' + d.label.toLowerCase()); autosaveSoon(); });
  /* once a mission talk is over the person is free: they walk off on their own business (a few metres away, a short stop there) and later stroll back to where the story finds them */
  let lastStoryNpc = null, strollTimer = 0;
  function sendAway(id) {
    const a = ACT.npcs && ACT.npcs[id], N = S.nav; if (!a || a.hidden || !N || !N.free) return;
    const hx = a.x, hz = a.z, rnd = Math.random, base = rnd() * 6.283;
    for (let t = 0; t < 14; t++) {
      const ang = base + t * 2.4, d = 7 + rnd() * 7, x = hx + Math.sin(ang) * d, z = hz + Math.cos(ang) * d; let ok = N.free(x, z);
      for (let k = 1; k < 12 && ok; k++) ok = N.free(hx + (x - hx) * k / 12, hz + (z - hz) * k / 12);
      if (ok) { a.pi = 0; a.wait = 0; a.path = [[x, z, 9 + rnd() * 8], [hx, hz, 1e9]]; a.lookAt = null; return; }
    }
  }
  S.sendAway = sendAway;
  S.on('dialogue:end', () => {
    if (S.voice) S.voice.stop();
    if (lastStoryNpc) { const id = lastStoryNpc; lastStoryNpc = null; clearTimeout(strollTimer); strollTimer = setTimeout(() => { try { if (!S.dialogue.active()) sendAway(id); } catch (e) { } }, 1200); }
    const dyn = S.dialogue.cur && S.dialogue.cur.dyn;
    gazeOff(); UI.dialogue.close(); for (const id of [...Object.keys(ACT.npcs), 'anchor']) ACT.talking(id, false); if (resumeState === 'play') { cineOff(); UI.letterbox(false); doc.body.classList.remove('sv-letterbox'); } dShot = null; dActor = null; dlgNpc = null;
    if (S.crowd && S.crowd.endTalk && lastChatNpc) { S.crowd.endTalk(lastChatNpc); lastChatNpc = null; }
    if (S.fsm.is('dialogue')) S.fsm.set(resumeState);
  });
  let lastChatNpc = null; S.on('crowd:talk', d => { lastChatNpc = S.crowd && S.crowd.byId ? S.crowd.byId(d.id) : null; if (lastChatNpc && G.ready()) { const me = G.pos(); root.__st.wyaw = yawTo(me.x, me.z, lastChatNpc.x, lastChatNpc.z); G.clearKeys(); } });

  /* ================= quests / tracker / autosave ================= */
  function refreshTracker() {
    const t = S.quests.tracked();
    const pd = S.state && S.state.pendingDay | 0;
    if (t && mode === 'story' && S.fsm.is('play')) UI.setTracker(S.quests.def(t.quest).title, t.text);
    else if (pd && mode === 'story' && S.fsm.is('play')) UI.setTracker('Day ' + (pd - 1) + ' is done', 'Go to bed in your house to begin Day ' + pd + ', or keep the day going');
    else UI.track.hidden = true;
  }
  S.on('quest:start', d => { if (mode === 'story') UI.toast('New: ' + d.def.title); refreshTracker(); autosaveSoon(); });
  S.on('quest:obj', () => { refreshTracker(); syncActors(); autosaveSoon(); });
  S.on('quest:complete', () => { refreshTracker(); autosaveSoon(); });
  let asT = 0; const autosaveSoon = () => { clearTimeout(asT); asT = setTimeout(() => { if (mode === 'story' && S.state.player) doSave('auto').catch(() => {}); }, 900); };
  function capture() { if (!G.ready()) return; const p = G.pos(); S.state.pos = (S.house && S.house.inside) ? { x: S.houseCfg.ext.x, z: S.houseCfg.ext.z, yaw: S.houseCfg.ext.yaw } : { x: p.x, z: p.z, yaw: root.__st.wyaw }; S.state.clock.hour = root.ODM.hour; }
  async function doSave(slot) { if (mode !== 'story' || !S.state.player) return; capture(); const r = SV.write(slot); try { S.gmenu && S.gmenu.snap && S.gmenu.snap(); } catch (e) { } return r; }
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && mode === 'story' && S.fsm.is('play', 'paused')) doSave('auto').catch(() => {}); });
  /* keep the player safe from a phone that runs short of memory: save every 40 s and when the page is hidden/closed, so if the browser ever reloads the tab "Continue" puts you back where you were;
     if the graphics context is lost, save, then reload cleanly instead of showing a frozen or broken frame */
  setInterval(() => { if (mode === 'story' && S.fsm.is('play') && !doc.hidden) doSave('auto').catch(() => {}); }, 40000);
  root.addEventListener('pagehide', () => { if (mode === 'story' && S.fsm.is('play', 'paused')) doSave('auto').catch(() => {}); });
  try {
    const cv = doc.querySelector('canvas');
    if (cv) { cv.addEventListener('webglcontextlost', e => { e.preventDefault(); doSave('auto').catch(() => {}); try { UI.toast('The graphics were interrupted — restoring…') } catch (x) { } }, false);
      cv.addEventListener('webglcontextrestored', () => { setTimeout(() => root.location.reload(), 400) }, false); }
  } catch (e) { }
  root.addEventListener('error', e => { try { console.error('[game] ' + (e.message || e)) } catch (x) { } });
  root.addEventListener('unhandledrejection', e => { try { e.preventDefault(); console.error('[game] ' + (e.reason && e.reason.message || e.reason)) } catch (x) { } });

  /* ================= points, actors, markers ================= */
  function resolvePoints() {
    const W = S.world; W.resolved = {};
    for (const p of W.points()) { const s = G.snap(p.x, p.z); if (s.moved) console.info('[story] point', p.id, s.moved < 0 ? 'could not be snapped (check the map)' : 'moved ' + s.moved + ' m to clear geometry'); W.resolved[p.id] = { x: s.x, z: s.z }; }
  }
  const pointById = id => S.world.points().find(p => p.id === id);
  const nameOf = p => p.label || (p.char === 'anchor' ? S.speaker('anchor').name : (S.data.characters[p.char] || {}).name || p.id);
  async function ensureModels(keys) { try { await ACT.ensure(keys); } catch (e) { console.warn('[story] models unavailable, using markers only', e); } }
  const CAST = ['oswin', 'marta', 'hannes', 'nanaba', 'eld'];                  // the story people who stand at their points while the story needs them
  async function spawnCast() {
    anchorCalled = false; const pl = S.state.player; ACT.clearAll(); root.__hudPortrait = pl && pl.body === 'teen' && pl.look ? (pl.portrait || 'assets/teen/ui/base_' + ((pl.look.base | 0) % 11) + '.webp') : null;   // the HUD face is a snapshot of the character the player made (old saves fall back to the base thumbnail)
    const need = new Set(); if (pl && pl.body === 'teen') { need.add('teen'); S.teen.want = [S.teen.keyFor(pl.look)]; } else if (pl && pl.body) need.add(pl.body);   /* an old save's own legacy body still loads, nobody else uses it */ await ensureModels([...need]); try { await S.teen.load(['boy', 'girl']); } catch (e) { console.warn('[story] anime bodies unavailable', e); } await ensureModels(['npc_hannes', 'npc_eld', 'npc_nanaba']);
    tryA(() => {
      const me = G.pos(); ACT.spawnPlayer(pl, me.x, me.z, root.__st.wyaw, true);
      const at = id => { const q = S.world.pos(pointById(id)); return q; }, face = (q, ref) => yawTo(q.x, q.z, ref.x, ref.z);
      const ah = at('anchor_home'); ACT.spawnAnchor(pl, ah.x, ah.z, face(ah, me));
      for (const id of CAST) { const q = at(id); ACT.spawnNpc(id, q.x, q.z, face(q, me)); }
    });
    syncActors();
    if (S.boats && S.boats.start) S.boats.start();                       // the people on the canal boats (js/story/boats.js)
    if (S.crowd && S.crowd.start) await S.crowd.start();                // the town's civilians (js/story/crowd.js); never blocks or breaks the story if it cannot load
  }
  function syncActors() {                                   // the Anchor stands wherever the story needs them
    if (!ACT.anchor || !S.world.points().length) return;
    const gate = pointById('anchor_gate'), home = pointById('anchor_home'), usegate = gate && S.world.convFor(gate), q = S.world.pos(usegate ? gate : home);
    ACT.anchor.x = q.x; ACT.anchor.z = q.z;
    /* story people stand at their spot ONLY while the story needs them (the point's `show` rule); once you are done with them they are simply gone from it,
       and one who is still in view stays until you have walked away, so nobody ever vanishes in front of you or mid-conversation */
    const me = G.pos(), talking = S.dialogue && S.dialogue.active();
    for (const id of CAST) {
      const a = ACT.npcs && ACT.npcs[id], p = pointById(id); if (!a || !p) continue;
      const want = !!S.world.convFor(p), q = S.world.pos(p), far = Math.hypot(me.x - q.x, me.z - q.z) > 14;
      if (want) a.hidden = false; else if (!talking && far) a.hidden = true;
    }
  }
  /* the player's own footsteps: one sound per REAL foot contact (js/story/steps.js reads the ankles from the skeleton). This part only tells it whether you are on the ground,
     adds the tired breath while running, a landing thud, and — only if the skeleton cannot be read on some device — a distance-based fallback so the feet are never silent. */
  const FT = { x: 0, z: 0, ok: false, acc: 0, air: 0, runT: 0, lastV: 0 }, STP = S.steps;
  if (STP) STP.pos = () => { const p = G.pos(); return [p.x, p.z]; };
  if (STP) STP.onStep = (a, run) => { AU.foot(run, 1, run ? 1 : .8, 0); if (run) { FT.runT++; if (FT.runT > 5) AU.breath(Math.min(1.3, .6 + FT.runT / 60)); } };
  function footTick(dt) {
    if (!G.ready() || S.dialogue.active() || root.__freeze) { FT.ok = false; if (STP) STP.playerGround = true; return; }
    const p = G.pos(), HH = (root.__actors && root.__actors.HH) || 1.6, ground = p.y - HH <= G.gh(p.x, p.z) + 0.22; if (STP) STP.playerGround = ground;
    if (!FT.ok) { FT.x = p.x; FT.z = p.z; FT.ok = true; FT.acc = 0; return; }
    const d = Math.hypot(p.x - FT.x, p.z - FT.z); FT.x = p.x; FT.z = p.z;
    const v = d / Math.max(dt, 1e-3); FT.lastV = FT.lastV + (v - FT.lastV) * Math.min(1, dt * 8);
    if (d > 6) { FT.acc = 0; return; }
    if (!ground) { FT.air += dt; FT.acc = 0; return; }
    if (FT.air > .28) AU.land(Math.min(1.6, .5 + FT.air)); FT.air = 0;
    if (FT.lastV < .5) { if (FT.runT > 14) AU.breath(.7, true); FT.runT = 0; return; }                      // you stop after a long run: one slower breath out
    const sensed = STP && STP.ok && performance.now() / 1000 - STP.lastPlayer < .9;                      // the real feet are being heard: no fallback
    if (sensed) return; const run = FT.lastV > 3.2; FT.acc += d;
    if (FT.acc >= (run ? 1.25 : .78)) { FT.acc = 0; AU.foot(run, 1, run ? 1 : .8, 0); }
  }
  let wasPlaying = false, nTick = 0;
  function tick(dt, now) {
    if (S.fsm.is('title') && CINE.on) {                       // the creeping dawn camera
      const P = S.menu.cam(now);                                        // title drift -> menu shot (js/story/menu.js)
      CINE.pos = P.pos; CINE.target = P.target; CINE.fov = P.fov;
    }
    const playing = S.fsm.is('play') && mode !== null;
    if (!playing && mode === 'story' && S.fsm.is('dialogue')) { dlgCamTick(dt); if (S.crowd && S.crowd.on) S.crowd.update(dt); }       // everyone else carries on with their day while you talk
    if (!playing) { if (wasPlaying) { UI.syncMarkers([]); UI.setTalk(null); } wasPlaying = false; return; }
    wasPlaying = true; nTick++;
    if (mode !== 'story') return;
    S.state.playSec += dt; if (S.growth) S.growth.tick(dt);
    dlgCamTick(dt);
    if (S.crowd && S.crowd.on) S.crowd.update(dt);
    footTick(dt);
    const me = G.pos(); S.world.tick(me.x, me.z);
    if (nTick % 20 === 0) { syncActors(); ACT.faceTowards(me.x, me.z, 9); }
    const near = S.world.nearest(me.x, me.z);
    if (near && near.p.char === 'anchor' && S.anchorFirst() && !anchorCalled && near.conv && !(S.house && S.house.inside)) { anchorCalled = true; if (!root.__noAutoCall) setTimeout(() => { try { if (S.fsm.is('play') && S.anchorFirst()) startTalk(near); } catch (e) { } }, 450); }
    const cn = !near && S.crowd && S.crowd.on ? S.crowd.talkTarget() : null;       // a civilian in reach, when no story character is
    const hz = S.house && S.house.inside ? S.house.tick(me, dt) : null;           // the player's house: bed, chair, bag, mirror, bath, doors (js/story/house.js)
    if (S.house && S.house.inside) { UI.setTalk(hz ? hz.label : null, hz ? hz.run : null); UI._near = null; UI.syncMarkers([]); return; }
    const ho = S.house && !S.house.inside ? S.house.outTick(me) : null;       // outside: 'Enter your house' at your front door
    const hz2 = S.horse && S.horse.ready() && (S.horse.mounted() || !ho) ? S.horse.prompt(me) : null;       // horses: mount, dismount, feed, brush (js/story/horse.js)
    const sk = !ho && S.stable ? S.stable.prompt(me) : null;                       // the stable keeper: buy a horse, name it, dress it (js/story/stable.js)
    const fm = !ho && S.farm ? S.farm.tick(me) : null;                          // the farmland: harvest a ripe bed, buy vegetables at the stall (js/story/farm.js)
    const mh = S.horse && S.horse.mounted && S.horse.mounted(); if (mh) { UI.setTalk(hz2 ? hz2.label : null, hz2 ? hz2.run : null); UI._near = null; UI.syncMarkers([]); return; }
    UI.setTalk(near ? 'Talk to ' + nameOf(near.p) : hz2 ? hz2.label : ho ? ho.label : sk ? sk.label : fm ? fm.label : cn ? cn.label : null, near ? () => startTalk(near) : hz2 ? hz2.run : ho ? ho.run : sk ? sk.run : fm ? fm.run : cn ? cn.run : null); UI._near = near;
    const W = innerWidth, Hh = innerHeight, marks = S.quests.markers(), list = [];
    for (const a of S.world.active()) {
      const p = a.p, q = S.world.pos(p), d = Math.hypot(q.x - me.x, q.z - me.z), obj = marks[p.id];
      if (!obj && d > 38) continue;
      const pr = G.project(q.x, G.gh(q.x, q.z) + 2.4, q.z); if (!pr) continue;
      let nx = pr.cx / pr.cw, ny = pr.cy / pr.cw, edge = false, x, y, ang = 0;
      if (pr.cw <= 0 || Math.abs(nx) > 1.02 || Math.abs(ny) > 1.02) {
        if (!obj) continue; if (pr.cw <= 0) { nx = -pr.cx; ny = -pr.cy; }
        let dx = nx, dy = -ny; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        const s = Math.min((W / 2 - 46) / Math.max(Math.abs(dx), 1e-6), (Hh / 2 - 74) / Math.max(Math.abs(dy), 1e-6)); x = W / 2 + dx * s; y = Hh / 2 + dy * s; ang = Math.atan2(dx, -dy); edge = true;
      } else { x = (nx * 0.5 + 0.5) * W; y = (1 - (ny * 0.5 + 0.5)) * Hh; }
      list.push({ id: p.id, label: nameOf(p), x, y, ang, edge, dist: d, main: !!obj, talk: !obj && d < 25 });
    }
    UI.syncMarkers(list);
  }
  (function loop() { let last = performance.now(); const f = now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; try { tick(dt, now); } catch (e) { console.error('[story] tick', e); } requestAnimationFrame(f); }; requestAnimationFrame(f); })();

  /* the very first person you speak to in the game is your Anchor (blueprint: the emotional core). Until that first morning talk is done nobody else offers a conversation, and the Anchor calls you over the moment you are close. */
  S.anchorFirst = () => { try { return !!(S.state && S.state.player && S.state.player.anchor && (S.state.day || 1) === 1 && !Number(S.flag('talked_anchor_morning'))); } catch (e) { return false; } };
  let anchorCalled = false;
  function startTalk(n) {
    if (!n || !S.fsm.is('play')) return;
    const me = G.pos(), q = S.world.pos(n.p); root.__st.wyaw = yawTo(me.x, me.z, q.x, q.z); dlgNpc = n.p.char;
    if (ACT.player) ACT.player.yaw = yawTo(me.x, me.z, q.x, q.z);
    AU.hover(); S.dialogue.start(n.conv);
    if (!S.dialogue.active() && S.fsm.is('dialogue')) S.fsm.set('play');
  }

  /* ================= scenes ================= */
  const scenes = {
    async breach() {
      S.fsm.set('cutscene'); doc.body.classList.add('sv-letterbox'); UI.letterbox(true); AU.stopMusic(); AU.wind(0.02);
      await sleep(900); AU.thud(1); UI.shake(900); await sleep(1100);
      AU.lightning(); UI.flash(1200); UI.shake(1800); AU.crowd(5); AU.thud(1.2); if (S.crowd && S.crowd.on) { const me = G.pos(); S.crowd.alert(me.x, me.z, 'alarm', 600); } await sleep(1500);
      const done = once('dialogue:end'); S.dialogue.start('breach_fate'); await done;
      doc.body.classList.remove('sv-letterbox'); UI.letterbox(false); cineOff();
      capture(); await doSave('auto').catch(() => {});
      const choice = { hand: 'You seized {anchor}\u2019s hand and ran.', ahead: 'You ran ahead and shouted for {anchor} to follow.', frozen: 'You froze, and the world kept moving.' }[S.flag('breach_choice')] || '';
      const view = { home: 'You told {anchor} the walls were enough.', beyond: 'You told {anchor} you would go beyond them someday.', deflect: 'You changed the subject.' }[S.flag('wall_view')] || '';
      S.fsm.set('ending');
      UI.endCard({ title: 'The wall breaks', lines: [view, choice, 'This is where the current build ends. The escape through Shiganshina comes next, and everything you chose has been saved.'].filter(Boolean) },
        [{ text: 'Keep exploring the district', run: () => { UI.hideAll(); S.fsm.set('play'); } }, { text: 'Return to title', run: () => showTitle() }]);
    }
  };

  /* ================= the three days ================= */
  S.on('day:prompt', async day => {                              // the day's tasks are finished: the player chooses, the day is never skipped for him
    if (mode !== 'story' || !day) return; await new Promise(r => setTimeout(r, 2600));
    for (let i = 0; i < 40 && !S.fsm.is('play'); i++) await new Promise(r => setTimeout(r, 500));
    if (mode !== 'story' || !(S.state.pendingDay | 0)) return;
    const close = () => { UI.hideAll(); S.fsm.set('play'); applyFsm(); refreshTracker(); };
    S.fsm.set('ending');
    UI.endCard({ title: 'Day ' + (day - 1) + ' is done', lines: ['Everything you set out to do today is finished.', 'Go to bed now and wake up on Day ' + day + ', or stay up and keep the day going. Your bed is always waiting.'], crest: true },
      [{ text: 'Keep the day going', sub: 'Stay out in the district; your bed is always waiting', icon: 'sun', run: () => { close(); UI.toast('Sleep in your bed whenever you are ready to begin Day ' + day + '.', 4200); autosaveSoon(); } },
       { text: 'Sleep and begin Day ' + day, sub: 'Rest, and wake to the next morning', icon: 'moon', primary: true, run: () => { close(); S.advanceDay(); } }]);
  });
  S.on('state:loaded', () => { setTimeout(() => { try { refreshTracker(); } catch (e) { } }, 1500); });
  S.on('day:change', async day => {
    if (mode !== 'story' || dayBusy) return; dayBusy = true;
    try {
      S.fsm.set('cutscene'); await UI.fadeTo(true, 900);
      const w = S.data.world, s = G.snap(w.start.x, w.start.z); if (!(S.house && S.house.inside)) G.teleport(s.x, s.z, 0.6, 0.08); root.ODM.hour = S.state.clock.hour;
      tryA(() => { const me = G.pos(); if (ACT.player) { ACT.player.x = me.x; ACT.player.z = me.z; } syncActors(); });
      if (S.house) { try { await S.house.spawnInside(); } catch (e) { console.error('[house]', e); } }          // every new day begins in your own room, never on the street
      tryA(() => { const me = G.pos(); if (ACT.player) { ACT.player.x = me.x; ACT.player.z = me.z; } syncActors(); });
      if (DAY_Q[day]) S.quests.start(DAY_Q[day]);
      AU.music(day === 3 ? 'dread' : 'calm'); await settle(900); S.fsm.set('cutscene');
      await UI.fadeTo(false, 900); const nm = DAY_NAME[day] || ['Day ' + day, '']; await UI.card(nm[0], nm[1], 3000);
      await doSave('auto').catch(() => {}); S.fsm.set('play'); applyFsm();
    } finally { dayBusy = false; }
  });

  /* ================= opening: splash, title, cold open ================= */
  function tickerLines() {
    const out = [S.data.credits.disclaimer];
    for (const sec of S.data.credits.sections || []) if (sec.title === 'Models') for (const it of sec.items) out.push(it.what + ' \u2014 ' + [it.who, it.lic].filter(Boolean).join(', '));
    return out;
  }
  async function placeTitleShot() {
    const P = S.opening.titlePose(6), s = G.snap(P.pos[0], P.pos[2] + 150);   // keep the (hidden) player under the aerial camera so the town streams in
    root.__noTitan = true; root.__noOdm = true; root.__hideAvatar = true; ACT.clearAll();
    G.teleport(s.x, s.z, 0, 0.1); root.ODM.hour = S.menu.cfg.hour; await settle(900);
  }
  async function showTitle(placed) {                          // returning to the title: straight to the menu, never the cinematic, never touching saves
    mode = null; S.fsm.set('title'); applyFsm(); cineOff(); S.menu.leave(false);
    if (!placed) { await UI.fadeTo(true, 450); UI.hideAll(); ACT.removeColossal(); await placeTitleShot(); } else UI.hideAll();
    titleT0 = performance.now(); const P = S.menu.cam(titleT0); cineOn(P.pos, P.target, P.fov);
    titleInfo = { version: VERSION, latest: await latestSave() }; AU.wind(0.07); AU.music('title');
    await S.menu.enter({ stage: 'menu' }); if (!placed) await UI.fadeTo(false, 900);
  }
  async function latestSave() { try { const k = await SV.latest(); if (k) return (await SV.list())[k]; } catch (e) { console.warn('[story] save list failed', e); } return null; }
  /* The opening (studio logo, cinematic intro, stamp, title) lives in js/story/opening.js. This host is all it knows about the engine. */
  let titleInfo = { version: VERSION, latest: null };
  const openingHost = {
    has3D: true,
    setHour: h => { root.ODM.hour = h; },
    teleport: (x, z) => { const q = G.snap(x, z); G.teleport(q.x, q.z, 0, 0.1); },
    cineOn, gh: (x, z) => G.gh(x, z),
    project: (x, y, z) => { const E = root.__E, m = E && E.vp; if (!m) return null; return { cx: m[0] * x + m[4] * y + m[8] * z + m[12], cy: m[1] * x + m[5] * y + m[9] * z + m[13], cw: m[3] * x + m[7] * y + m[11] * z + m[15] }; },
    ensure: () => ensureModels(['colossal2', 'colossal']),
    ensureMenu: () => ensureModels(['jean']),
    gh2: (x, z) => G.gh(x, z),
    info: () => titleInfo,
    geo() {                                                 // the main gate: its passage has no collision, so rays can't measure it; these are its real measured bounds (front/back faces, roof)
      return { x0: 0, front: -2.07, back: 14.8, top: 47.1 };
    },
    async prepMenu() {                                     // title + menu scene: the district at sunset, camera already placed, nothing else
      mode = null; S.fsm.set('title'); applyFsm(); ACT.removeColossal(); await placeTitleShot();
      titleT0 = performance.now(); S.menu.state.t0 = titleT0; const P = S.menu.cam(titleT0); cineOn(P.pos, P.target, P.fov);
      titleInfo = { version: VERSION, latest: await latestSave() }; AU.wind(0.0);
    },
    async prepTitle() {                                    // everything the title needs, while the screen is black
      mode = null; S.fsm.set('title'); applyFsm(); ACT.removeColossal(); await placeTitleShot();
      titleT0 = performance.now(); const P = S.opening.titlePose(6); cineOn(P.pos, P.target, P.fov);
      titleInfo = { version: VERSION, latest: await latestSave() }; UI.setTicker(tickerLines()); AU.wind(0.07);
    }
  };
  S.openingHost = openingHost;
  async function opening() { S.fsm.set('intro'); applyFsm(); S.opening.runOpening(openingHost); }
  async function coldOpen() {                               // the cinematic now plays before the title (js/story/opening.js); here we only leave the menu
    mode = null; S.fsm.set('intro'); applyFsm(); S.opening.hideTitle(); AU.stopMusic(); AU.wind(0.03); UI.setTicker(null); UI.embers(false);
    await UI.fadeTo(true, 700); UI.hideAll(); ACT.clearAll(); await sleep(250);
  }

  /* ================= the registry ================= */
  const defaultDraft = () => ({ name: '', gender: 'm', body: 'teen', voice: 'steady', difficulty: 'soldier', wear: 0, look: Object.assign({}, S.teen.DEF) });
  const buildPlayer = (d, dest) => ({ name: d.name.trim(), gender: d.gender, body: d.body, voice: d.voice, difficulty: d.difficulty, wear: d.wear, look: Object.assign({}, d.look), portrait: d.portrait || null,
    bloodline: dest.bloodline, family: dest.family, destinySeed: dest.seed, anchor: Object.assign({}, dest.anchor) });
  async function openCreator() {
    AU.select(); await coldOpen();
    mode = null; S.fsm.set('creator'); applyFsm(); UI.hideAll();
    await UI.fadeTo(true, 10);
    try { if (!S.teen.ready()) UI.toast('Preparing the character studio…', 5000); } catch (e) { }
    let teenOk = true; try { await S.teen.load(); } catch (e) { teenOk = false; console.error('[creator] the character models failed to load', e); }
    if (!teenOk) { await UI.fadeTo(false, 300); await showTitle(true); try { UI.toast('The character model did not load: ' + (S.teen.lastError || 'unknown error') + '. Check your connection and try New Game again.', 8000); } catch (e) { } return; }
    setTimeout(() => { try { S.teen.preloadAll(); } catch (e) { } }, 2500);          // the other bases stream in while you build your character
    const dest = DST.pending(), draft = defaultDraft();
    root.__noTitan = true; root.__noOdm = true; root.__hideAvatar = true; ACT.clearAll(); root.ODM.hour = 17.65;
    const sp = G.snap(-176.5, -186.5); G.teleport(sp.x + 14, sp.z + 14, 0, 0.1);
    const yaw0 = Math.PI, gy = G.gh(sp.x, sp.z), stage = { x: sp.x, z: sp.z, gy, yaw: yaw0 };
    const mk = () => { tryA(() => { const pl = buildPlayer(draft, dest); if (!ACT.player) ACT.spawnPlayer(pl, sp.x, sp.z, yaw0, false); else ACT.updatePlayer(pl); }); };
    mk(); root.__cine.on = true;
    await settle(500); UI.hideAll(); AU.wind(0.04); AU.music('calm'); UI.embers(false);
    await S.creator.open({ cfg: S.data.config, draft, destiny: dest, stage, onChange: mk },
      d => { cineOff(); ACT.clearAll(); finishCreation(buildPlayer(d, dest), dest); }, () => { cineOff(); ACT.clearAll(); showTitle(); });
    await UI.fadeTo(false, 700);
  }
  async function finishCreation(player, dest) {              // creator -> straight into the prologue (no opening cinematic)
    DST.consume(); AU.blade();
    mode = null; S.fsm.set('intro'); applyFsm(); await UI.fadeTo(true, 500); UI.hideAll(); ACT.clearAll(); root.__noTitan = true; root.__noOdm = true; root.__hideAvatar = true;   // straight into the game: the opening cinematic is gone
    await startNewGame(player);
  }
  async function playCinematic() {
    mode = null; S.fsm.set('intro'); applyFsm(); await UI.fadeTo(true, 500); UI.hideAll(); ACT.clearAll(); root.__noTitan = true; root.__noOdm = true; root.__hideAvatar = true;
    await placeTitleShot(); AU.stopMusic(); AU.wind(0.03); await S.opening.cinematic(openingHost); cineOff(); ACT.clearAll(); ACT.removeColossal && ACT.removeColossal();
  }

  /* ================= story start / load ================= */
  function setPlayerName(n) { const e = doc.querySelector('#odm .lv'); if (e) e.textContent = n; }
  async function enterStory(isNew) {
    await UI.fadeTo(true, 500); UI.hideAll(); UI.setTicker(null); UI.embers(false); cineOff();
    mode = 'story'; root.__noOdm = !S.flag('odm_unlocked'); root.__noTitan = !S.flag('titans_active'); root.__hideAvatar = true;
    setPlayerName((S.state.player && S.state.player.name || 'You').toUpperCase());
    resolvePoints(); if (S.growth) { try { S.growth.sync(true); } catch (e) { } }
    if (S.house) { S.house.configure(S.data.world); S.house.load().catch(e => console.error('[house]', e)); }
    if (S.farm) { S.farm.configure(S.data.world); S.farm.load().catch(e => console.error('[farm]', e)); }
    if (S.horse) { S.horse.clear(); S.horse.spawn().then(() => S.stable && S.stable.spawn()).catch(e => console.error('[horse]', e)); }
    const w = S.data.world, st = S.state.pos; let x, z, yaw;
    if (isNew || !st) { const s = G.snap(w.start.x, w.start.z), a = S.world.resolved.anchor_home || { x: s.x + 5, z: s.z + 5 }; x = s.x; z = s.z; yaw = yawTo(x, z, a.x, a.z); S.state.clock.hour = w.start.hour; }
    else { x = st.x; z = st.z; yaw = st.yaw; }
    G.teleport(x, z, yaw, 0.08); root.ODM.hour = S.state.clock.hour;
    S.fsm.set('cutscene'); applyFsm();
    await spawnCast();
    await settle(1300); S.fsm.set('cutscene'); applyFsm();
    AU.music(S.state.day === 3 ? 'dread' : 'calm'); AU.wind(0.04);
    if (isNew && S.arrival) { try { const hp = S.world.resolved.anchor_home, s0 = G.snap(w.start.x, w.start.z); await S.arrival.play(openingHost, hp ? { home: [s0.x, s0.z, hp.x, hp.z, G.gh(s0.x, s0.z) || 0] } : null); } catch (e) { console.error('[arrival]', e); } cineOff(); G.teleport(x, z, yaw, 0.08); root.ODM.hour = S.state.clock.hour; AU.music(S.state.day === 3 ? 'dread' : 'calm'); AU.wind(0.04); }     // the arrival cinematic (js/story/arrival.js): the district at first light, YEAR 845, then your front door
    if (isNew && S.house) { try { await S.house.spawnInside(); } catch (e) { console.error('[house]', e); } }          // you wake up in your own room
    await UI.fadeTo(false, 900);
    if (isNew) {
      S.quests.start('d1_morning');
      const nm = DAY_NAME[1]; await UI.card(nm[0], nm[1], 3300);
      UI.toast(S.house && S.house.inside ? 'This is your room. Look around, then leave through the front door.' : 'Walk to {anchor}. Tap Talk when the prompt appears.', 4600); await doSave('auto').catch(() => {});
    }
    S.fsm.set('play'); applyFsm();
  }
  async function startNewGame(player) { S.reset(); S.state.player = player; S.state.act = 'prologue'; S.state.clock.hour = S.data.world.start.hour; await enterStory(true); }
  async function loadSlot(slot) {
    try { const snap = await SV.read(slot); if (!snap) return UI.toast('That slot is empty.'); S.load(snap.state); S.fsm.stack.length = 0; await enterStory(false); }
    catch (e) { console.error(e); UI.toast('Could not load: ' + e.message); }
  }
  async function startRoam() {                                // kept for the Training Grounds later; not on the menu
    await UI.fadeTo(true, 500); UI.hideAll(); cineOff(); ACT.clearAll(); mode = 'roam'; root.__noOdm = false; root.__noTitan = false; root.__hideAvatar = false; setPlayerName('LEVI');
    G.teleport(0, -38, 0, 0.05); root.ODM.hour = 15; S.fsm.set('cutscene'); applyFsm(); await settle(1200); await UI.fadeTo(false, 700); S.fsm.set('play'); applyFsm();
  }

  /* ================= pause / options / journal / saves / map ================= */
  function openPause() { openMenu(); }
  function closeOverlay() { UI.hideAll(); S.map.close(); if (S.gmenu) S.gmenu.close(); S.fsm.pop('play'); }
  /* the unified menu (js/story/gmenu.js): the world is frozen by the 'paused' state while it is open and resumes where it was */
  function openMenu(tab) {
    if (mode !== 'story' || !S.gmenu) { if (!S.fsm.is('play')) return; S.fsm.push('paused'); return legacyPauseMenu(); }
    if (S.gmenu.isOpen()) { S.gmenu.go(tab || S.gmenu.tab()); return; }
    if (!S.fsm.is('play')) return; S.fsm.push('paused'); UI.hideAll(); S.gmenu.open(tab);
  }
  S.sys = { resume: closeOverlay, save: () => { S.gmenu.hide(); openSaves('save'); }, load: () => { S.gmenu.hide(); openSaves('load'); }, credits: () => { S.gmenu.hide(); UI.credits(S.data.credits, showPauseMenu); },
    title: async () => { await doSave('auto').catch(() => {}); S.gmenu.close(); S.fsm.stack.length = 0; showTitle(); } };
  function showPauseMenu() { if (mode === 'story' && S.gmenu) { UI.hideAll(); S.gmenu.open('system'); return; } legacyPauseMenu(); }
  function legacyPauseMenu() {
    const items = [{ text: 'Resume', run: closeOverlay }];
    if (mode === 'story') items.push({ text: 'Map', run: openMapFromPause }, { text: 'Journal', run: () => UI.journal(showPauseMenu) }, { text: 'Life & Relationships', hint: 'Friends, memories, bonds', run: () => { UI.hideAll(); S.lifeUI.open(showPauseMenu); } }, { text: 'Save game', run: () => openSaves('save') }, { text: 'Load game', run: () => openSaves('load') });
    items.push({ text: 'Options', run: () => UI.optionsPanel(showPauseMenu) }, { text: 'Credits', run: () => UI.credits(S.data.credits, showPauseMenu) });
    items.push({ text: 'Return to title', hint: mode === 'story' ? 'Your progress is autosaved' : '', run: async () => { await doSave('auto').catch(() => {}); S.fsm.stack.length = 0; showTitle(); } });
    UI.pause(items);
  }
  async function openSaves(m, fromTitle) {
    const slots = await SV.list();
    UI.saves(m, slots, async slot => {
      if (m === 'save') { try { await doSave(slot); UI.toast('Game saved'); } catch (e) { UI.toast('Save failed: ' + e.message); } openSaves('save'); }
      else { UI.hideAll(); S.fsm.stack.length = 0; if (!fromTitle) S.fsm.set('play'); else { await S.menu.leave(true); ACT.clearAll(); } await loadSlot(slot); }
    }, fromTitle ? () => showTitle(true) : showPauseMenu);   // back from the saves list returns to the menu's System page
  }
  async function exportSaves() { try { const a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([await SV.exportAll()], { type: 'application/json' })); a.download = 'ashes-of-the-walls-saves.json'; a.click(); UI.toast('Backup downloaded'); } catch (e) { UI.toast('Export failed: ' + e.message); } }
  function importSaves() { const i = doc.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { const f = i.files[0]; if (!f) return; try { await SV.importAll(await f.text()); UI.toast('Saves imported'); } catch (e) { UI.toast('Import failed: ' + e.message); } }; i.click(); }
  function openLife() { openMenu('relationships'); }
  function openJournal() { if (mode === 'story' && S.gmenu) return openMenu('missions'); if (!S.fsm.is('play')) return; S.fsm.push('journal'); UI.journal(closeOverlay); }
  S.map.source({ player: () => { const p = G.pos(); return { x: p.x, z: p.z }; }, data: () => {
    const me = G.pos(), t = S.quests.tracked(), pt = t && t.marker && pointById(t.marker), objs = [];
    for (const id of S.quests.active()) { const o = S.quests.current(id), p2 = o && o.marker && pointById(o.marker); if (p2) { const q = S.world.pos(p2); objs.push({ x: q.x, z: q.z, name: nameOf(p2), main: S.quests.def(id).kind === 'main' }); } }
    const npcs = []; for (const id in ACT.npcs) npcs.push({ x: ACT.npcs[id].x, z: ACT.npcs[id].z, name: (S.data.characters[id] || {}).name || id }); if (ACT.anchor) npcs.push({ x: ACT.anchor.x, z: ACT.anchor.z, name: S.speaker('anchor').name });
    return { player: { x: me.x, z: me.z, yaw: ACT.player ? ACT.player.yaw : root.__st.wyaw }, npcs, objectives: objs, objective: t ? S.fmt(t.text) : '' };
  } });
  let mapFrom = 'hud';
  function openMap() { if (mode === 'story' && S.gmenu) return openMenu('map'); if (!S.fsm.is('play')) return; mapFrom = 'hud'; S.fsm.push('paused'); UI.show('map'); S.map.open(); }
  function openMapFromPause() { mapFrom = 'menu'; UI.show('map'); S.map.open(); }

  UI.handlers = {
    pause: openPause, journal: openJournal, life: openLife, map: openMap,
    closeMap: () => { S.map.close(); if (mapFrom === 'menu') showPauseMenu(); else closeOverlay(); },
    hover: () => AU.hover(), hoverBegin: () => AU.heartbeat(), locked: () => UI.toast('The training grounds open in Act 2.'),
    continue: () => { AU.select(); openSaves('load', true); },
    new: () => S.menu.leave(true).then(openCreator),
    options: () => { AU.select(); UI.optionsPanel(() => S.menu.back()); },
    credits: () => { AU.select(); UI.credits(S.data.credits, () => { UI.show('title'); }); }
  };

  /* ================= keyboard ================= */
  root.addEventListener('keydown', e => {
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const st = S.fsm.state;
    if (st === 'dialogue') {
      if (['Space', 'Enter', 'KeyF', 'ArrowRight'].includes(e.code) && !doc.querySelector('.sv-choice')) { e.preventDefault(); UI.dialogue.tap(); }
      else if (/^Digit[1-4]$/.test(e.code)) UI.dialogue.choose(+e.code.slice(5) - 1);
      return;
    }
    if (st === 'play' && mode) {
      if ((e.code === 'KeyG' || e.code === 'Enter') && mode === 'story' && UI._near) startTalk(UI._near);
      else if (e.code === 'Escape' || e.code === 'KeyP') openPause();
      else if (e.code === 'KeyJ' && mode === 'story') openJournal();
      else if (e.code === 'KeyL' && mode === 'story') openLife();
      else if (e.code === 'KeyM' && mode === 'story') openMap();
      else if (e.code === 'KeyI' && mode === 'story') openMenu('inventory');
      else if (e.code === 'KeyC' && mode === 'story') openMenu('character');
    } else if (st === 'paused' && e.code === 'Escape') { if (UI.current() === 'pause') closeOverlay(); else if (UI.current() === 'map') UI._cb('closeMap'); else showPauseMenu(); }
    else if (st === 'journal' && e.code === 'Escape') closeOverlay();
  });

  /* ================= boot ================= */
  async function boot() {
    UI.mount(); S.map.build(UI); if (S.hud) S.hud.init(); if (UI.settings.hud === false) doc.body.classList.add('sv-hud-off'); root.__camSens = UI.settings.camSens || 1; UI.fade.classList.add('on');
    const names = ['config', 'characters', 'quests', 'dialogue', 'world', 'credits', 'npcs', 'dialogue_ja', 'chat'];
    const [config, characters, quests, dialogue, world, credits, npcs, dialogue_ja, chat] = await Promise.all(names.map(n => getJSON('data/story/' + n + '.json').catch(() => ({}))));
    S.data = { config, characters, quests, dialogue, world, credits, npcs, dialogue_ja, chat };
    const backend = await SV.init(); console.info('[story] saves use', backend);
    for (let i = 0; i < 400 && !G.ready(); i++) await sleep(150);
    if (!G.ready()) throw new Error('The game did not finish loading.');
    S.fsm.set('intro'); applyFsm();
    ensureModels(['colossal', 'teen']);   // warm the model cache in the background
    await placeTitleShot(); document.documentElement.classList.remove('aow-boot'); await opening();          // the gate stays black until the first tap; the opening handles every fade after that
  }
  S.flow = { newGame: openCreator, openSaves: () => openSaves('load', true), latestKey: () => SV.latest(), readSave: k => SV.read(k), exportSaves, importSaves };
  root.STORY.debug = { G, scenes, get mode() { return mode; }, startRoam, startNewGame, loadSlot, showTitle, coldOpen, openCreator, spawnCast, syncActors };
  boot().catch(err => { console.error('[story] boot failed', err); document.documentElement.classList.remove('aow-boot'); const m = doc.getElementById('msg'); if (m) m.textContent = 'Story layer failed: ' + err.message; UI.fade && UI.fade.classList.remove('on'); S.fsm.set('play'); mode = 'roam'; root.__freeze = false; root.__noOdm = false; root.__noTitan = false; root.__hideAvatar = false; });
})(typeof window !== 'undefined' ? window : globalThis);
