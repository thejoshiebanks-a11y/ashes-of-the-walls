/* Ashes of the Walls — items, coins, experience.
   Everything the player owns is real: it comes from the story (quest objectives and rewards) or from people who hand it over, and it can only be given away while it is in the bag.
   Nobody can give something they do not have: the player's gifts are taken out of the bag, and people only hand over goods of their own trade (see relations.js).
   State (saved with the game): S.state.inv {id: count}, S.state.coins, S.state.xp. Quest data may carry:
     objective.give {item: n}   objective.take {item: n}   quest.reward {coins, xp, items:{item:n}} */
(function (root) {
  'use strict';
  const S = root.STORY, I = S.items = {};
  const CAT = I.CATS = ['Equipment', 'Consumables', 'Materials', 'Special'];
  const CAT_ITEMS = I.CAT = {
    bread: { name: 'Fresh bread', cat: 'Consumables', ja: 'パン', gift: true, desc: 'A warm loaf from the Old Square. Eating it restores health and stamina.', use: { hp: 18, sp: 30 } },
    tea: { name: 'Tea leaves', cat: 'Consumables', ja: 'お茶', gift: true, desc: 'Dried leaves for a calming cup. Drinking a cup restores stamina.', use: { hp: 6, sp: 45 } },
    flower: { name: 'Wild flowers', cat: 'Special', ja: '花', gift: true, desc: 'A small bunch picked by the canal. Pretty, and a gentle gift.' },
    trinket: { name: 'Little trinket', cat: 'Special', ja: '小物', gift: true, desc: 'A small curiosity that someone might treasure.' },
    book: { name: 'Old book', cat: 'Special', ja: '本', gift: true, desc: 'A worn book of stories. Readers like to be given these.' },
    whetstone: { name: 'Whetstone', cat: 'Materials', ja: '砥石', gift: true, desc: 'A stone for sharpening blades. Soldiers and smiths value it.' },
    meat: { name: 'Smoked meat', cat: 'Consumables', ja: '燻製肉', gift: true, desc: 'A thick cut of smoked meat, hard-won in a walled town. Eating it restores health and stamina.', use: { hp: 22, sp: 12 } },
    bandage: { name: 'Linen bandage', cat: 'Consumables', ja: '包帯', gift: true, desc: 'Clean rolled linen for binding a wound. Using it restores a little health.', use: { hp: 14 } },
    potato: { name: 'Potatoes', cat: 'Consumables', ja: 'じゃがいも', gift: true, desc: 'Firm potatoes dug at the farm west of the old square. Eating them restores health and stamina.', use: { hp: 12, sp: 24 } },
    carrot: { name: 'Carrots', cat: 'Consumables', ja: 'にんじん', gift: true, desc: 'Sweet carrots pulled from the farm. Eating them restores stamina.', use: { hp: 6, sp: 30 } },
    cabbage: { name: 'Cabbage', cat: 'Consumables', ja: 'キャベツ', gift: true, desc: 'A heavy green cabbage from the farm. Eating it restores health.', use: { hp: 20, sp: 8 } },
    wheat: { name: 'Wheat', cat: 'Materials', ja: '小麦', desc: 'A sheaf of golden wheat from the farm. Bakers and millers need it.' },
    tonic_red: { name: 'Red tonic', cat: 'Consumables', ja: '赤い薬', desc: 'A bitter red tonic from an apothecary. Restores a good deal of health.', use: { hp: 40 } },
    tonic_green: { name: 'Green tonic', cat: 'Consumables', ja: '緑の薬', desc: 'A sharp green tonic. Restores stamina.', use: { sp: 60 } },
    tonic_blue: { name: 'Blue tonic', cat: 'Consumables', ja: '青い薬', desc: 'A cool blue tonic, said to clear the head. Restores a little of both.', use: { hp: 10, sp: 30 } },
    cloak: { name: 'Survey Corps cloak', cat: 'Equipment', ja: 'マント', desc: 'The green cloak of the Survey Corps. It carries the Wings of Freedom. Issued to members; no stat bonus.' },
    jacket: { name: 'Scout jacket', cat: 'Equipment', ja: 'ジャケット', desc: 'A brown leather jacket with the Wings stitched on the chest. Issued once you are a Scout.' },
    shirt: { name: 'Harness shirt', cat: 'Equipment', ja: 'シャツ', desc: 'A white shirt with leather straps for the manoeuvre gear. Issued once you are a Scout.' },
    odmgear: { name: 'Manoeuvre gear', cat: 'Equipment', ja: '立体機動装置', desc: 'The gas-and-wire gear soldiers use to move through the air. Issued in training.' },
    blade: { name: 'Steel blade', cat: 'Equipment', ja: 'ブレード', desc: 'A thin, hard steel blade for the gear. Issued in training.' },
    key: { name: 'Brass key', cat: 'Special', ja: '鍵', desc: 'An old brass key. It opens something, somewhere in the district.' },
    map: { name: 'District map', cat: 'Special', ja: '地図', desc: 'A worn paper map of the town streets.' },
    badge: { name: 'Wings badge', cat: 'Special', ja: '紋章', desc: 'A badge bearing the Wings of Freedom.' }
  };
  const st = () => { const s = S.state; if (!s.inv) s.inv = {}; if (s.coins == null) s.coins = 0; if (s.xp == null) s.xp = 0; return s; };
  I.count = id => (st().inv[id] | 0);
  I.has = (id, n) => I.count(id) >= (n || 1);
  I.add = (id, n, why) => { if (!CAT_ITEMS[id]) return false; n = n || 1; st().inv[id] = I.count(id) + n; S.emit('item:add', { id, n, why }); return true; };
  I.remove = (id, n) => { n = n || 1; if (I.count(id) < n) return false; st().inv[id] = I.count(id) - n; if (!st().inv[id]) delete st().inv[id]; S.emit('item:remove', { id, n }); return true; };
  I.coins = () => st().coins;
  I.addCoins = n => { st().coins = Math.max(0, st().coins + (n | 0)); S.emit('coins', st().coins); };
  I.list = cat => Object.keys(st().inv).filter(id => CAT_ITEMS[id] && I.count(id) > 0 && (!cat || CAT_ITEMS[id].cat === cat)).map(id => Object.assign({ id, n: I.count(id) }, CAT_ITEMS[id]));
  I.gifts = () => I.list().filter(x => x.gift);
  /* using an item: only consumables with an effect the game really has */
  I.use = id => { const d = CAT_ITEMS[id]; if (!d || !d.use || !I.has(id)) return { ok: false }; if (!root.__heal) return { ok: false, why: 'Not now.' }; I.remove(id, 1); root.__heal(d.use.hp || 0, 0); if (S.hud) S.hud.restore(d.use.sp || 0); S.emit('item:use', { id }); return { ok: true, text: d.name + ' used.' }; };

  /* ---- experience and level: level n starts at 40·(n-1)² xp ---- */
  I.xp = () => st().xp;
  I.level = (xp) => 1 + Math.floor(Math.sqrt((xp == null ? st().xp : xp) / 40));
  I.levelSpan = () => { const l = I.level(), a = 40 * (l - 1) * (l - 1), b = 40 * l * l; return { from: a, to: b, at: st().xp - a, need: b - a }; };
  I.addXp = (n, why) => { if (!n) return; const was = I.level(); st().xp += n | 0; S.emit('xp', { n, why }); if (I.level() > was) S.emit('level', I.level()); };

  /* ---- rewards come from real story events ---- */
  const grant = (map, why) => { for (const id in (map || {})) I.add(id, map[id], why); };
  if (S.on) {
    S.on('quest:obj', d => {
      try {
        const o = d.def.objectives.find(x => x.id === d.obj); if (!o) return;
        if (o.give) { grant(o.give, 'objective'); S.emit('item:got', { items: o.give }); }
        if (o.take) for (const id in o.take) I.remove(id, o.take[id]);
        I.addXp(o.xp || 8, 'objective');
      } catch (e) { console.warn('[items]', e); }
    });
    S.on('quest:complete', d => {
      try {
        const r = d.def && d.def.reward; if (!r) { I.addXp(30, 'quest'); return; }
        if (r.coins) I.addCoins(r.coins); if (r.items) { grant(r.items, 'quest'); S.emit('item:got', { items: r.items }); } I.addXp(r.xp || 30, 'quest');
      } catch (e) { console.warn('[items]', e); }
    });
    S.on('rel:stage', () => I.addXp(20, 'friendship'));
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
