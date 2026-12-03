/* Ashes of the Walls — relationships.
   People in the district remember you. A bond is EARNED over days, never bought in one sitting:
     • one real conversation with a person counts once per in-game day (talking to them ten times in a day is worth the same as once);
     • coming back on consecutive days adds a small streak bonus;
     • the stages also need a minimum number of different days, so friendship takes a couple of weeks of coming back.
   Stages: stranger → acquaintance → friend → close friend.
   Romance, partners and a family are written into the design but stay LOCKED while the player's character is a child: they open only when the story has made the character an adult (S.rel.adult()),
   and only with adults. Nothing here changes the main story; it is a layer of everyday life on top.
   State lives in S.state.rel (saved with the game):  { id: { name, pts, days, last, streak, stage, g, age } } */
(function (root) {
  'use strict';
  const S = root.STORY, REL = S.rel = {};
  const STAGES = REL.STAGES = [
    { id: 'stranger', label: 'Stranger', pts: 0, days: 0 },
    { id: 'acquaintance', label: 'Acquaintance', pts: 12, days: 2 },
    { id: 'friend', label: 'Friend', pts: 45, days: 6 },
    { id: 'close', label: 'Close friend', pts: 110, days: 15 }];
  const DAILY = 6, STREAK = 2, STREAK_MAX = 4;
  const day = () => (S.state && S.state.day) || 1;
  const book = () => (S.state.rel = S.state.rel || {});
  REL.stageOf = e => { let k = 0; if (e) STAGES.forEach((s, i) => { if (e.pts >= s.pts && e.days >= s.days) k = i; }); return k; };
  REL.get = id => book()[id] || null;
  REL.adult = () => { const p = S.state && S.state.player; return !!(p && (p.age | 0) >= 18); };             // the characters of this story start as children: the gate stays shut until the story ages them
  REL.romanceOpen = e => REL.adult() && !!e && e.age !== 'child' && REL.stageOf(e) >= 3;
  /* one conversation with person `id` (name, g: 'm'|'f', age: 'child'|'adult'|'elder'); returns what changed */
  REL.talked = (id, name, g, age) => {
    if (!id || !S.state) return null; const b = book(), d = day();
    const e = b[id] = b[id] || { name: name || 'Someone', pts: 0, days: 0, last: 0, streak: 0, stage: 0, g: g || null, age: age || null };
    if (name && !e.name) e.name = name; const was = e.stage;
    if (e.last === d) return { gained: 0, stage: e.stage, up: false };                                  // already counted today
    e.streak = e.last && d - e.last === 1 ? Math.min(STREAK_MAX, (e.streak || 0) + 1) : 0; const gain = DAILY + (e.streak ? Math.min(STREAK_MAX, e.streak) * STREAK / 2 : 0);
    e.pts += gain; e.days += 1; e.last = d; e.stage = REL.stageOf(e);
    const up = e.stage > was; if (up) S.emit('rel:stage', { id, name: e.name, stage: e.stage, label: STAGES[e.stage].label }); S.emit('rel:talk', { id, gained: gain });
    return { gained: gain, stage: e.stage, up };
  };
  /* progress to the next stage, 0..1 (both points and days must be met) */
  REL.progress = e => { const k = REL.stageOf(e), nx = STAGES[k + 1]; if (!nx) return 1; const a = STAGES[k]; return Math.max(0, Math.min(1, Math.min((e.pts - a.pts) / (nx.pts - a.pts), (e.days - a.days) / (nx.days - a.days)))); };
  REL.list = () => Object.keys(book()).map(id => Object.assign({ id }, book()[id])).filter(e => e.stage > 0 || e.pts > 0).sort((a, c) => c.stage - a.stage || c.pts - a.pts);
  REL.stageLabel = e => STAGES[REL.stageOf(e)].label;
  REL.nextHint = e => { const k = REL.stageOf(e), nx = STAGES[k + 1]; if (!nx) return REL.adult() ? '' : 'Closer ties come later in life.'; const dl = Math.max(0, nx.days - e.days); return dl > 0 ? 'Keep coming back: about ' + dl + ' more day' + (dl > 1 ? 's' : '') + ' of talking.' : 'Talk to them again.'; };
  /* wiring: a street conversation, and the story's own bond changes */
  if (S.on) {
    S.on('crowd:talk', d => { try { const n = S.crowd && S.crowd.byId && S.crowd.byId(d.id); if (n) REL.talked(n.id, n.name, n.g, n.age); } catch (e) { } });
    S.on('bond', d => { try { if (d && d.delta > 0) { const sp = S.speaker(d.id); if (sp && sp.name) REL.talked('s:' + d.id, sp.name); } } catch (e) { } });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = REL;
})(typeof window !== 'undefined' ? window : globalThis);
