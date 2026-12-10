/* Ashes of the Walls — boat crews.
   Every boat on the canal has people on it: the big barges have a captain at the helm and deckhands working the ropes and cargo, the small row boats a rower. They are real actors (the town's own donor bodies), carried by the boat: each frame they are placed on the boat's moving, bobbing,
   rolling deck from the engine's boat transforms, so they ride with it, face the way it is going, and go under the bridges with it (the engine lowers the boat's upper works under every bridge, see Engine.updateBoats).
   Pure placement maths is exported for the tests (B.place). */
(function (root) {
  'use strict';
  const S = root.STORY, B = S.boats = { crew: [], on: false };
  /* seats / posts in the boat's own frame: x = to the right, z = forward (bow), y = height above the boat's waterline origin; yaw is relative to the bow; clip = the activity played there.
     deck heights were measured from the hull mesh (rail 2.2 m, deck about 0.9 m above the waterline) */
  B.SPOTS = {
    big: [
      { x: 0, z: -11.2, y: 1.0, yaw: 0, clip: 'N:guard_idle', role: 'captain', model: 'npc_monk' },
      { x: -2.4, z: 11.0, y: 1.0, yaw: .5, clip: 'N:repair', role: 'deckhand', model: 'npc_farmer' },
      { x: 2.4, z: 7.0, y: 1.0, yaw: -.4, clip: 'N:interact', role: 'deckhand', model: 'npc_tunic' },
      { x: 2.5, z: -6.0, y: 1.0, yaw: Math.PI * .5, clip: 'N:talk', role: 'deckhand', model: 'npc_farmer' }
    ],
    row: [{ x: 0, z: -0.15, y: .62, yaw: 0, clip: 'N:sit', role: 'rower', model: 'npc_tunic' }]
  };
  /* where does a point of the boat's frame land in the world? R is the boat's 3x3 (rows), p the boat origin */
  B.place = function (xf, s, px) {
    const R = xf.R, lx = s.x, ly = s.y * (xf.k && s.role !== 'captain' ? 1 : 1), lz = s.z;
    return { x: xf.px + R[0][0] * lx + R[0][1] * ly + R[0][2] * lz, y: xf.py + R[1][0] * lx + R[1][1] * ly + R[1][2] * lz, z: xf.pz + R[2][0] * lx + R[2][1] * ly + R[2][2] * lz };
  };
  const TINT = [[1, 1, 1], [.78, .86, 1.04], [1.05, .82, .72], [.82, .98, .8]];
  const tintOf = t => !t || (t[0] === 1 && t[1] === 1) ? null : (mat => /skin|face|head|eye|mouth|hand/i.test(String(mat || '')) ? null : [t[0], t[1], t[2], 2]);
  let ticking = false, ready = false;
  B.start = async function () {
    if (B.on || !root.__actors || !root.AotEngine) return; B.on = true;
    try { await S.actors.ensure(['npc_farmer', 'npc_tunic', 'npc_monk']); } catch (e) { B.on = false; return; }
    ready = true; if (!ticking) { ticking = true; root.setInterval(B.tick, 33); }
  };
  B.stop = function () { for (const c of B.crew) { try { c.a.hidden = true; } catch (e) { } } };
  B.tick = function () {
    const E = root.__E, xs = E && E.boatXf; if (!ready || !xs || !xs.length) return;
    const A = root.__actors; if (!A) return;
    if (!B.crew.length) {
      for (const xf of xs) {
        const spots = xf.row ? B.SPOTS.row : B.SPOTS.big;
        spots.forEach((sp, j) => {
          if (!A.has(sp.model)) return;
          const a = A.add({ key: sp.model, kind: 'donor', x: xf.px, z: xf.pz, yaw: 0, scale: S.actors.scaleFor(S.actors.bodyH ? S.actors.bodyH(sp.model) : 1.7, 1.7 * 0.4333 * (xf.row ? 1 : 1.04)), look: null, idle: sp.clip, npcId: 'boat' + xf.i + '_' + j, walk: 0, static: false });
          if (!a) return; a.noCollide = true; a.carried = true; a.boat = xf.i; a.forceClip = [sp.clip, sp.clip === 'N:sit' ? 1 : .9]; a.tintFn = tintOf(TINT[(xf.i + j) % TINT.length]); a.talkGest = false;
          B.crew.push({ a, i: xf.i, sp });
        });
      }
    }
    for (const c of B.crew) {
      const xf = xs.find(q => q.i === c.i); if (!xf) continue;
      const p = B.place(xf, c.sp); const cp = E.camPos; c.a.hidden = !!(cp && Math.hypot(cp[0] - p.x, cp[2] - p.z) > 150);  c.a.x = p.x; c.a.z = p.z; c.a.gy = p.y; c.a.yaw = xf.yaw + c.sp.yaw + (xf.fwd < 0 ? 0 : 0); c.a.fly = 0;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
