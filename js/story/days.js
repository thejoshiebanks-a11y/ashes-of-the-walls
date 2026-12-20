/* Ashes of the Walls — the three days before the breach: the glue between the world and the quest engine (no DOM, no assets).
   The quests themselves are data (data/story/quests.json, world.json, dialogue.json). This file only turns things the player DOES into the events
   those objectives wait for, and marks the hours of the day.
     got3:veg        three vegetables harvested at the farm                       (d1_harvest)
     horse:mount / horse:trot / horse:gallop / horse:fed   emitted by horse.js     (d1_stable, d2_training)
     train:bag5      five punches on the bag at home                              (d2_training)
   and the day phase (dawn, morning, afternoon, evening, night) with a quiet toast when it changes. */
(function (root) {
  'use strict';
  const S = root.STORY, D = S.days = {};
  const VEG = { potato: 1, carrot: 1, cabbage: 1 };
  D.phase = h => (h < 5 ? 'Night' : h < 8 ? 'Dawn' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : h < 20 ? 'Evening' : 'Night');
  D.line = h => ({ Dawn: 'Dawn. The district is waking.', Morning: 'Morning. Shutters open, carts roll.', Afternoon: 'Afternoon. The light is long and warm.', Evening: 'Evening. Lamps are being lit.', Night: 'Night. The streets go quiet. Your bed is waiting.' })[D.phase(h)];
  const fl = k => (S.state && S.state.flags && S.state.flags[k]) | 0, set = (k, v) => S.setFlag(k, v);
  const active = id => S.quests && S.quests.status(id) === 'active';

  S.on('item:got', d => {                                                    // only real farm harvest counts (not a quest reward)
    if (!d || !d.items || !/farm/.test(d.from || '') || !active('d1_harvest')) return;
    let n = 0; for (const id in d.items) if (VEG[id]) n += d.items[id] | 0; if (!n) return;
    set('veg_n', fl('veg_n') + n); if (fl('veg_n') >= 3) S.emit('got3:veg');
  });
  S.on('bag:hit', () => {
    if (!active('d2_training')) return; set('bag_n', fl('bag_n') + 1); if (fl('bag_n') === 5) S.emit('train:bag5');
    else if (fl('bag_n') < 5 && S.ui && S.ui.toast && fl('bag_n') === 2) S.ui.toast('Keep going: ' + (5 - fl('bag_n')) + ' more punches.');
  });
  S.on('quest:start', e => { if (e && e.id === 'd1_harvest') set('veg_n', 0); if (e && e.id === 'd2_training') set('bag_n', 0); });

  /* a save made before the Day 1 restructure: mark the new steps that were already done */
  const sync = () => {
    const st = S.state, q = st && st.quests && st.quests.d1_morning; if (!q || q.status !== 'active') return;
    const done = (id, o) => { const x = st.quests[id]; return x && (x.status === 'done' || (o && x.done && x.done[o])) };
    const mark = o => { if (!q.done[o]) S.quests.objDone('d1_morning', o) };
    if (q.done.talk_anchor) mark('wake');
    if (done('d1_harvest', 'pick')) mark('harvest');
    if (done('d1_stable', 'mount')) mark('ride');
  };
  S.on('state:loaded', () => { try { sync() } catch (e) { } });

  let last = '';
  D.tick = () => {
    const st = S.state; if (!st || !root.ODM || typeof root.ODM.hour !== 'number' || !S.fsm || !S.fsm.is('play') || (S.mode === 'free')) return;
    const ph = D.phase(root.ODM.hour); if (ph === last) return; const first = !last; last = ph;
    if (!first && S.ui && S.ui.toast && (st.day || 1) <= 3) S.ui.toast(D.line(root.ODM.hour)); S.emit('phase', ph);
  };
  if (root.setInterval) root.setInterval(() => { try { D.tick() } catch (e) { } }, 4000);
  S.on('state:loaded', () => { last = '' }); S.on('state:reset', () => { last = '' });
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
