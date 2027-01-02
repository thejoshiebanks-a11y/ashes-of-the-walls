# Changelog

## 0.9.78 (round 14)
- Titan arms: shifted rigs (beard, bighead, smile) drive the upper arm through the Clavicle bone with an outward bias, so arms hang naturally (no wing arms, no crossing, no shoulder tear). Hand roll keeps palms toward the body.
- Gait: Titans always use the Running clip at a rate matched to their speed; civilians use a foot-locked stride (speed never exceeds what the legs cover), so nobody glides.
- Titan AI: at most 2 Titans hunt the player; others are penalised for picking a victim another Titan is already after, so they spread through the district.
- Break-in opening: ~45 s calm storm build-up (clouds, rain, thunder, bolts) with the player free to move, slower Colossal reveal (9.5 s), slower gate kick (6.6 s, eased), the Colossal fades into steam/fog while roars grow closer, then the Titans pour in.
- Dock: Mara waits at the gangway and calls to you; boarding is now a 2.4 s walk onto the boat with a prompt; Titans that fall into the canal thrash and struggle for several seconds before going under.
- Not verified: on a phone; the leg retract after the kick (renders were hazy); dock boarding in a full run; sounds unheard.

## 0.9.78 (round 12)
- Crash/reload fix (iPhone "a problem occurred with this webpage"): every mesh added to the shared geometry (14 Titans, props, debris on Day Skip / the break-in) re-allocated and re-uploaded the whole ~15 MB vertex buffer, about 520 MB of throw-away copies in a few seconds. The buffers now grow with spare room and upload only the new range (about 46 MB total in the same test). engine.js addMesh.
- Forearms (root cause): muscular/bighead/beard Titans put the real elbow on the 'ForeTwist' bone and park 'Forearm' and 'Hand' together at the wrist, so the elbow never bent and the forearm skin tore into flat paddles/cuffs. Forearm is now re-hung under ForeTwist (bind position kept) and ForeTwist takes the forearm direction. All other skin-helper (twist) bones on every Titan now follow the upper arm/forearm by position along the arm instead of staying in the bind pose.
- Titan IQ: the nav grid treats the canal as solid, so Titans never crossed it. They are now routed over the nearest of the 7 real canal bridges (positions scanned from the bridges mesh) to reach civilians and the player anywhere in the district, and no longer bounce back or fall while on a bridge.
- Civilians: most runners now "mill" - they flee to random street points across the whole district and keep running, instead of queueing; only the dock crowd waits at the quay, the rest head to the boat late. A top-up spawner keeps at least 30 runners in the streets during phases 3-6.
- Not verified: on a phone; the late boat flow; deck walking.

## 0.9.78 (round 11)
- Reverted the round-10 swap: the full Titan cast is back (smile, skinny, fat, muscular, bighead, beard plus three arena bodies); all keep the arena-proportion stride from round 9.
- game.js `titanLimbs`: on EVERY Titan clip (walk, run, idle, attacks, eat) the wrists are held in line with the forearm and the clavicle's rise is clamped (tight for locomotion, looser for attacks), so hands and shoulders cannot fold or ride up.

## 0.9.78 (round 10)
- All invading Titans now use the arena Titan body and skeleton (the one without the bent shoulders/hands); variety comes from height, skin tone and gait. TKEYS now preloads it.

## 0.9.78 (round 9)
- Titan stride: every invader is now built on the arena Titan's proportions (4.3-6.4 units; they were 2.8-8.4) and uses the arena's own speed-to-animation pairing (Zombie Walk rate = speed / 0.53h, Running rate = speed / 1.53h, run above 1.1h), with smoothed speed, so the feet match the ground covered and a Titan no longer crosses the district in a few giant steps.
- Not verified: how it feels on a phone; Titans still lack the arena's grab/slam/choke attacks.

## 0.9.78 (round 8)
- Break-in is now watched from the player's own eye level (a step behind the shoulder), following him as he moves, with the Colossal and gate framed; handheld sway on the roar.
- Titans fan out across the district: every Titan hunts the person nearest to HIM (nobody is hunted by two), anyone near the player goes for the player, wider spacing between Titans.
- Civilians are scattered over the whole district (64 people, faster panic run); about 16 wait in a queue at the dock before the boat boards.
- Falling debris that reaches the canal now splashes, sinks and is gone (it used to hang in the air over the water).
- NPCs crossing the canal bridges stand on the bridge deck (game.js `npcFloor`); they no longer sink into the bed or switch to swimming.
- Not verified: phone run, sound, the new Titan spread beyond one headless run, deck walking.

## 0.9.78 (round 6)
- Colossal: 84 units tall, framed by a high, close director camera (the earlier far camera lost him in the distance haze); wide-scale golden branching lightning column and transformation ball like the anime.
- Gate: now broken by ONE kick (instant opening, shockwave, flash, big slabs then rubble waves) instead of crumbling brick by brick.
- Late boat: if you miss the boat it leaves, waits at the downstream landing (new point breach_out, new objective "meet"), and you must reach it on foot or horse; no teleporting aboard.
- Titans: three arena-model Titans join the cast; buildings are smashed with bigger holes (engine hole limit 4 -> 8); 40 civilians, 24 boat seats.
- Colossal now stops at chest level over the wall and stays there through the kick (sink 7), instead of rising to the waist.
- Titans: six invaders use the arena Titan body; a caught civilian is lifted from the hand to the mouth before being eaten.
- Boat: follow camera on the canal side with look-drag orbit (deck walking unchanged, still unverified).
- Not verified: phone run, sound, late-boat flow in render, deck walking with passengers.

## 0.9.78
- Round 3: the gate anchor now stands SOUTH of the canal bridge (world.json anchor_gate z=-72) and the whole break-in is seen from there; camera re-aimed to frame wall top + Colossal; anime-style white-gold lightning ball behind the wall top (drawBall) before the Colossal appears; debris chunks textured from the supplied dirty_stones_pile.glb (assets/debris/stones.jpg); boat passengers now move about the deck.
- Round 3b: new engine API `E.addMesh` (runtime instanced meshes) + `js/story/props3d.js`; the gate/wall/building debris is now REAL 3D (rocks and a rubble pile decimated from dirty_stones_pile.glb, plus bricks, ashlar, planks, beams and iron using the district's own materials) with physics and rubble mounds; buildings collapse progressively when Titans smash them; a real wooden dock (deck, piles, bollards, crates, barrels, lamps, gangplank) at the quay, civilians queue on it and board over the gangplank; Titans use the arena Titan's attack set (swat, combo, headbutt); new side quest 'A horse for tomorrow' (rent a horse at the stable) starts on Day 3.
- Round 2: the director camera for the strike/Colossal/kick is a far, high view from inside the district (you keep control); Season-1 style lightning column behind the wall with a yellow sky; textured stone/brick/plank/iron debris and a rubble heap in the opening; Titans scaled to the anime ratio against the 0.74 civilians, arms hang and swing against the legs (no zombie arms), they swat and hurt the player, fall into the canal when they step off a bank, and punch ragged holes through houses (engine supports four extra cut-outs); the stable's rental horse is lent for the escape; you walk the boat deck in the boat's own frame and stay in control during the getaway. Includes the 0.9.77 voice.js/horse.js.
- The Fall of Shiganshina: new Colossal Titan break-in sequence (js/story/breach.js): transformation burst with lightning, shockwave, fire and smoke; slow reveal of the Colossal over the wall; the Colossal kicks the lower gate, which breaks apart (real opening in the render, shadow and collision); the Colossal dissolves into steam.
- 14 Titans from the six AoTWA models (fat, skinny, muscular, big-headed, smiling, bearded; 5.5-15 m, each model used two or three times with a different height, build, tint and gait) run in through the gap two abreast, pair after pair,, spread over the streets, chase and eat civilians (no gore) with their own steering and collision.
- Civilians panic and run to the canal quay with varied reactions; a real canal boat docks at the quay, the captain stays, passengers board; a last Titan runs for the boat; the boat casts off along the real canal path.
- New mission "The Fall of Shiganshina" (normal quest UI) and a Mission complete card.
- Temporary developer entry: Game Settings > System > Development: skip Days 1-3 and jump to the break-in. It never writes a save and restores your campaign state afterwards.
- Engine: gate-hole support (main + shadow shader, collision cast). Titan clips: attack/bite poses no longer flip the body.
- New data: assets/npc.pack (6 Titan models), data/npc_models.json, quests.json, world.json (quay point), credits.

## 0.9.77
- Opening: the audible "ah" after Touch to Begin is gone (the iPhone speech unlock is now fully silent).
- Horses standing or galloping on a canal bridge now use the deck height, so their legs no longer sink into the canal bed.

## 0.9.76
- Trousers (Peasant, Merchant, Yeoman; all six male bases): skin weights re-derived from the same-side body so inner-thigh cloth no longer follows the other leg, leg-bridging triangles handed to one leg, weights relaxed over the mesh. Peak edge stretch in the run poses fell from ~6.5-7.3 to ~2-4 (p99.5 ~7 -> ~2; the body itself is ~1.3). Tool: tools/teen/fix_trousers.py. Gowns are not changed.
- Horse turning rewritten: capped angular rate, smooth acceleration into/out of turns, speed scrubs in hard turns, and the horse's path now trails its facing (real drift/slip) instead of snapping; pivot-in-place is slow and heavy.
- Opening Japanese narration: voice unlock hardened for iPhone (voiced near-silent primer retried on every touch until the device confirms speech), voices reload lazily, narration retries once if it stayed silent.
- Farm work is now physical: crates, sacks, barrels, buckets and a cart exist in the world at the barn, trough, stall and yard; items are lifted from piles, carried at the chest with the arms held steady (no hand flinging), and set down on the cart/stall/yard.

## 0.9.75
- Opening scene after character creation is now narrated in Japanese (device voice); skipping stops it.
- Speaker portraits: a dedicated head-and-shoulders studio capture with image validation, so the circle always fills (Mara and every NPC).
- "Day is done" card redesigned (crest, gold frame, sun/moon buttons).
- Stable keeper: the live head layer (which lifted his chin on the farmer model) is off; he stands and moves like other villagers.
- Stable shop rebuilt: sections, hero header, purse bar, two-step buy confirmation, clearer texts, rent stepper.
- Stable jobs are now real farm work (js/story/farmwork.js): carry crates, sacks and barrels, water beds, pick crops; props held in hands, gold beacon, give-up button, quick bonus.
- CALL horse button moved clear of joystick, minimap and jump; its stylesheet now loads even before the shop is opened.
- Hannes' talking mouth nudged 5 mm on X.

## 0.9.74
- Camera: dialogue shots can no longer put the camera inside a head or body (safe-position search + a draw guard); the Anchor, the first person you speak to on Day 1, now meets you, is framed face-on, and his portrait is captured before the talk. Nobody else offers conversation until you have met him.
- Outfit thumbnails use the royal-blue background. Dragon (men) and the white-and-blue Hallowed coat (women) are locked at the end of the grid until missions unlock them.
- Trousers and gowns: weights are now a smooth function of place (welded seams, left/right hand-over across the crotch, hip-hung long skirts), so nothing stretches into a spike while running and the legs stay inside long dresses when walking.
- Stable: Wendel keeps his post 07:00-19:00, moves about his chores and talks like everyone else; rent the one plain horse by the block of riding time (25 coins = 6 minutes, it walks home when the time is up); four work ranks (Stable hand, Groom, Farrier's mate, Head ostler) with real multi-step chores and rising pay.

## 0.9.73
- Day flow: finishing a day's mission no longer skips ahead. A card asks whether to keep the day going or sleep and begin the next day; the next day always starts INSIDE your house (also fixed the Day 1 card after the opening film).
- Horses: none can be ridden until bought from the stable keeper (Ember 1800, Marrow 2400, Thistle 3200, Willow 4800, Sable 6500 coins). Owned horses can be named, recoloured, given a saddle colour and CALLED from anywhere (button or H key). Earn coins by selling produce at the farm stall (4 each) or working stable shifts (+30).
- House: the camera is held inside the room's walls so you can never see outside; the street crowd is not simulated while you are indoors (no lag).
- Growing up: the character ages one year per 4 hours of play (and with story events): taller, broader and more defined (training adds more), hair grows through longer styles, and facial hair (stubble from about 15, a full beard from about 17) can come in. The mirror in the house lets you trim hair or shave.
- Menus: Character, Paused/Settings and Extras panels re-skinned (dark leather and gold). The bloodline is no longer shown anywhere in menus or the creator.
- Outfits: the old Furlan-based village suit is gone from the creator and every NPC. New fitted outfits from five supplied models: Peasant tunic (replaces Village clothes, old saves map to it), Merchant waistcoat, Yeoman vest, Village dress and Green gown. NPCs wear them (men: Peasant/Yeoman/Merchant/Dragon vest, women: Village dress and Green gown among the others).
- Beard styles: stubble, full beard, goatee, royal, circle, mutton chops, chin strap, chevron moustache, original moustache, balbo and anchor. Each man gets one at random (seeded from his destiny) when his beard grows in; at the mirror "Trim beard" reshapes it into the next style and "Shave" clears it (it regrows in his style). Placement is measured per face (lip line, nose base, chin, ear), so moustaches sit under the nose, never on the ears.
- Outfit fit: cracks along texture seams (skin showing through tunics, dresses and boots) fixed; boots now reach the trousers.
- Tools: tools/teen/add_outfits.py (fits garments), add_beards.py (beard shells), thumb_outfits.py (creator thumbnails).

## 0.9.72
- Riding controls reworked like real riding: push up to set off and keep pushing to step up walk, canter, gallop; the horse KEEPS its pace when you release the stick so you only steer; pull back to slow a step at a time, pull fully or press X to stop; a small steering dead zone; it stops by itself against a wall. A short hint shows on first mount.
- A ridden horse now snorts and neighs now and then (soft).
- Stability: autosave every 40 s and when the page is hidden, graphics-context-loss recovery (save then clean reload), and stray errors are logged instead of breaking the game.

## 0.9.71
- The arrival film after character creation is back; only the outdoor narration scene (the man talking before the room) is removed.
- Horse steering fixed: left now turns left and right turns right (the engine's yaw grows to the left); the on-screen JUMP button now makes the horse leap.
- Hoof strikes louder, brighter and closer to a real horse; still locked to the legs.
- A head can no longer twist round to look behind the body.
- New notification plate (Scout emblem in a gold ring, dark leather plate, light sweep) replaces the old black-and-green box.

## 0.9.70
- (replaced in 0.9.71: the arrival film is kept.)
- Day 1 restructured as "First light": leave the house, talk to your anchor, fetch the bread, harvest three vegetables at the farm, mount a horse, bring the bread home (older saves are brought up to date automatically).
- Horse: hoof sounds are now read from the playing clip's real hoof touchdowns (no independent loop), so they stay locked to the legs at every speed and gait; the long airborne float at low gallop speeds is gone (walk goes brisk up to 2.4 m/s, gallop starts at a true gallop pace and the in-between speeds are passed quickly).
- Mount and dismount are now quick fades (black, seated; black, standing beside the horse).
- Door markers are drawn in the world with real depth: a floor ring plus a thin column that fades as you step into it; walls and bodies hide them, nothing floats or covers the character.
- Punching bag: two-axis pendulum with capped speed and angle and extra damping when left alone; it cannot stick or wind up.

## 0.9.69
- Horse sound: the supplied galloping recording (Dragon Studio) now carries the gallop as a seamless loop whose speed follows the horse's stride; walk and trot use single recorded hoof strikes, much quieter and lower-pitched, with softer tack. Credit added.
- Rider: a new procedural seated pose. The torso rolls with each stride, leans with speed, braking, jumps and turns, the hands follow the head's nod and the inside rein pulls, legs grip the barrel. Mounting rises up the flank, swings over the saddle and drops into the seat (dismount reverses it) with no overlap of the two bodies.
- Controls: rider-relative. Push up = go (partial = walk, full = trot, held or Shift = gallop), left/right steer toward where you push, pull down = brake. Jump (Space / JUMP) now makes the horse leap while moving. The camera follows the horse's heading unless you drag it.
- Faces: when anyone talks, speaker and listeners look at each other's faces (absolute head height), including crowd conversations and the player.
- House doors: ground markers in the GTA style (ring, glow, thin column of light, sparks) sized to the doorway, shown only near the door and on the street side, no longer floating or following you.
- Tests: tests/v069.test.js.

## 0.9.68
- Arrival cinematic (js/story/arrival.js): right after character creation the game no longer sits on one street. Black, wind and a far bell; Wall Maria rises in the first light as the camera cranes up it, and YEAR 845 is struck onto the screen (stamp hit, gold light sweep, WALL MARIA · SHIGANSHINA DISTRICT, シガンシナ区). Then four connected shots over the real district as the sun climbs (the keep rooftops, the canal quay, the market) and a slow push down your own street to your front door, with subtitles, letterbox, drifting ash and the title score, then a cut to black and your room. The town's civilians keep moving while it films. Tap to skip; any failure falls back to the old flow.
- Horse camera: a close over-the-shoulder chase camera (rider and horse fill the frame, the land ahead behind them) that pulls back slightly with speed; the on-foot lens is restored exactly after dismounting.
- Horse sound: real gait patterns (four-beat walk, three-beat gallop with the airborne gap) and a layered hoof (body thud, knock, iron tick, ground scuff) plus bridle tack, instead of one uniform tick.
- Tests: tests/v067c.test.js.

## 0.9.67
- Survival (js/story/vitals.js): health with damage from falls (rolling softens them), drowning and defeat; natural recovery; stamina drained by sprinting, ODM, blades and swimming (underwater drains fastest, then health); exhaustion and injury effects; five attributes (vigor, stamina, endurance, strength, agility) that rise by use; damage numbers, red flash, status chips, XP bar. Death plays a fall animation and an overlay, then you wake at the gate.
- Calendar and weather (js/story/weather.js): date from 28 Nov 845 (Day 1) with seasons; weather (clear, cloudy, rain, thunderstorm, fog, snow) by season, smooth 30 s blends, rain/snow particles, lightning with delayed thunder, rain sound, sky cloud cover and fog; new Calendar tab in the menu (K), date and weather in the clock pill. Story days 1-3 are driven by the story; Day 4 (the breach) is 1 Dec.
- Horses (js/story/horse.js): six horses with real coats (chestnut, grey, bay, black, palomino, piebald) at the farm stable, one ridden by a Scout; approach, mount, ride (walk, trot, gallop, brake, turn), dismount; hoof sounds; riding levels, bond, feeding and brushing. The rider has a seated pose on the saddle.
- The three days (js/story/days.js + data): new missions Cellar stores, A steady hand, The returning patrol (Nanaba, Hannes, Eld), Earn your wings, The last good day; Nanaba and Eld join the cast; the evening meeting waits until dusk; day-phase notices.
- Credits: horse (henrysteve973, CC-BY 4.0).

## 0.9.66
- Canon soldiers: Marco Bott and Mina Carolina are removed (their face textures could not be made clean: a broken chin patch on Marco, a washed face and tilted head on Mina), from the crowd, the pack, the mouth anchors and the credits. Nanaba, Eld Gin and Hannes stay.
- Punching bag: it swings away and back again and each strike pushes it a different way (jab, hook, cross); the back-swing is limited so it never passes through the person. New short leather-bag punch sound (`audio.js` `A.punch`).
- Story people (Oswin, Marta, Hannes) are free after a conversation: they walk off a few metres, stop for a while and stroll back to where the story finds them; they no longer turn to stare at you while walking.
- Townswomen: two new rigged women (medieval witch, maid) join the farm girl and the princess, and the creator-body women now wear Gown, Hallowed coat, Wayfarer corset (witch look) or the farm outfit instead of nearly all farm outfit. The farm outfit is now NPC-only: it is gone from the female creator list (old saves that wear it keep it).
- District: the roster is 200 people (was 132 in 0.9.64).
- Credits: witch (BELAZ) and maid (VR Avatars) bodies added; Marco/Mina entries removed.

## 0.9.65
- Creator: the female face-grid icon #2 (`assets/teen/ui/ff_1.webp`) is re-rendered from the real engine, so the eye is clean (no white plate, iris centred).
- Canon characters: the talking mouth now sits on the real mouth for Hannes, Nanaba, Eld Gin, Marco Bott and Mina Carolina (`CANON_MOUTH` anchors in `js/game.js`, measured on each face). Hannes (and every story canon person) now stands with the same upright captured idle and talks with the same captured talking gestures as the townspeople (`js/story/teen.js`).
- House: the cabins are free to walk in: the body is narrower indoors (`window.__rad`, .17 in the room, .1 in the cabins), the toilet block is smaller; the clothes come off when he enters the shower (boxers stay) and go back on when he walks out; the punching bag now only rebounds a few centimetres, so it never swings back through his body.
- Water: you can dive. Hold DIVE (or F) to go down to the canal bed, JUMP (or Space) to rise; underwater has teal fog and light, bubbles, and the DIVE button appears while swimming.
- District: the roster is 176 people (was 132), more are drawn at once (cap 17/28/38) and the frame-time governor now only trims the crowd down to 45% (it used to cut it to 6).
- Tests: `tests/v065.test.js`; `tests/crowd.test.js` picks a free adult for the door test.

## 0.9.64
- Animals: the 0.9.62 animals (farm, canal, pigeons, eagle, dog) are removed completely (`js/story/animals.js`, `assets/animals/`, their test and credits). The title-screen bird flocks and the crow sound that were always in the game stay.
- House: a real ceiling (planked, with beams) and an upper wall band now close the room, so the sky can no longer be seen from inside. Indoors the camera is a tighter, ceiling-limited orbit that never gets closer than half a metre and never goes through walls; the toilet and the shower use a fixed lens just inside the cabin door, so the character and the camera both go fully in and nothing clips. Cabin entry/exit points were moved clear of the cabin walls.
- House: sitting is removed (chair spot, `N:sit`). Sleeping now lays the character on his back on the mattress (`a.lie`, one-line pose change in game.js) with the clock running to morning, then he wakes beside the bed.
- Canon characters: Nanaba, Eld Gin, Hannes, Marco Bott and Mina Carolina added as rigged models; the crowd now contains them as named soldiers/civilians and Hannes is a story NPC with a creator-body fallback. Thomas Wagner could not be built (the supplied file has gear pieces only, no body or face).
- Creator: the Cow girl farm outfit replaces the Maid outfit for females (old saves with Maid get the Cow girl). Credits updated.

## 0.9.63
- Townswomen: two new rigged donor bodies from the second girls pack (a farm girl in dungarees and a blonde dress girl) now appear in the crowd next to the creator-body women, so women no longer all share the Maid/Gown outfit. Repeats get their own cloth/hair tint and build, at most three of each. Shown walking in the real engine; the Maki Oze and Bell models in that pack have no skeleton and could not be used.
- tools/convert_model.py: new `--rename vrm` and `--rename rigify` skeleton name maps.
- tests/crowd.test.js: speech inside the six-minute sim is no longer asserted (it is 0 for most seeds with or without donors).

## 0.9.62
- Animals: hens and two rats on the farm, a doberman at the farm gate (faces you and barks when you come close), pigeons in Gate Square and the Old Square that take off and scatter when you approach, an eagle and a flock of birds circling high over the town. All are real skinned, animated models (walk, peck, eat, clean, bark, fly, take off, land).
- Engine: animals carry their own skeleton, so `js/story/animals.js` poses them each frame and hands skinning matrices to the shader (`a.skinS`; one-line change in the actor draw in game.js). Animals wake when you are near and are removed when you are far.
- Canal life: koi schools, a crocodile, a coiled anaconda and a shark swim along the canal (they follow the real canal line and stay inside its banks; they wake when you are within 150 m). Koi are rigid and sway; the others use their own animation.
- Credits: animal models (AnimalMesh 3D, CC-BY-NC), koi (7PLUS, CC-BY) and the bird flock added.

## 0.9.61
- Farmland: a fenced working farm on the open ground west of the old square (map place "Farmland", drawn as a green ploughed field on the parchment map and shown in the location pill). Eight furrowed beds of wheat, cabbage, carrots and potatoes, a plank stall at the west gate, hay, sacks, a scarecrow, a water trough, a wooden barn and a farm shed (barn and shed from the supplied Farm_land pack, credited; fence, soil, crops, stall and props are generated for the game).
- It is solid (always-on collision boxes: fence, barn, shed, stall) with a clear gate; the field sits on cells the real collision grid calls free (test).
- Life on the farm: a stall keeper and two farm hands (harvesting, watering) in ordinary village clothes. Stand at a ripe bed to "Harvest the ..." (the crop shrinks to sprouts and grows back over half a game day, saved with the game); "Buy vegetables" at the stall costs 3 coins for two vegetables.
- The farm is the source of the produce (potatoes, carrots, cabbage, wheat: new items with icons) that merchants, farmers and housekeepers now hand out as gifts; hand-over lines in English and Japanese.
- Engine: `__world.setFixed` (always-on boxes) beside the house's `setBoxes`.
- Credits: farm shed, barn and the boxing animation added.

## 0.9.60
- Punching bag now uses your boxing animation: the uploaded boxing capture was converted into two real clips (N:box_combo, N:box_combo2; 2 s, six strikes each: jab, cross, hooks) and added to the NPC clip set (data/npc_clips.json, assets/npc_anims.bin). Each press plays one of the two combos in turn on your character; the bag is struck at the frame where each fist is fully extended and swings with the existing pendulum. Falls back to the old push clip if the clips are missing.
- Running, walking and all other clips are unchanged (the new clips are appended at the end of the clip file).
- Honest limit: tested in the real engine in a desktop browser only, never on a phone; the player model is small on screen from the test camera, so the hand/bag contact is judged by timing, not by a close-up.

## 0.9.59
- Your house (js/story/house.js, assets/house/): the uploaded bedroom model is converted to the game's own model format (textures resized, black export layer removed, ceiling cut away for the camera, scaled to the district's 1.3 m doors) and sits in its own space outside the town. New Game now starts there: you wake beside the bed and leave through the front door.
- Solid room: the engine's ray cast (game.js) now knows extra boxes, so walking, the floor and the camera collide with the walls, bed, desk, bag, cabins and fixtures.
- Interactable: bed (sleep until morning, or a nap by day; the clock moves), chair (sit / stand up), punching bag (shove animation, the bag swings and settles like a pendulum), mirror (close-up camera with a mirror frame; it is a camera shot, not a true reflection), shower (bath), toilet.
- Doors: floating green GTA-style markers on the front door (inside and outside), the toilet cabin and the shower cabin; using them fades to black and back in. Outside, a wooden door with frame and stone step is set into the house next to your street ("Enter your house").
- Interior light: while inside, a warm lamp-lit light replaces the time-of-day light so the room is readable at night.
- The objective tracker measures from your front door while you are inside; saving inside saves you at your front door.
- Not in this build yet: canon Scout characters, farmland, animals, new female NPC bodies. The punch uses the available push clip (no boxing clip exists in the animation set).

## 0.9.58
- Clock: 24 game hours now pass in 60 real minutes (was 90); the sky and every morning/afternoon/night phase follow it.
- "Move me to my objective" and "I'm stuck" teleports are removed.
- Swimming: anyone in the water (your character, and any person who ends up there) now plays the swim animation instead of standing still while moving.
- Boats vs bridges: all six bridge spans over the canal were measured from the bridge mesh (deck 3.2 m above the water). Coming up to a bridge a big boat's cabin, roof and lamps are lowered like a collapsed canopy, so it passes under the deck and never through it; the hull is already below the deck. Checked numerically over the whole canal loop (no clash at any position or bob).
- Boat crews (js/story/boats.js): big barges carry a captain at the helm and deckhands, row boats a rower; they ride the moving, bobbing deck and head the way the boat goes.
- Children: the normal village children are back in the crowd; only Eren, Mikasa and Armin at the Old Square stay removed.
- Mouth: the monk / Buddhist / Sangham body (separate skin mesh) had its talking mouth at nose height; measured from his head vertices and moved down to the mouth line.
- Not done yet in this build: the player's house with interactables, canon Scout characters, farmland, animals, new female NPC bodies (uploaded files are unpacked and analysed; they need their own conversion work).

## 0.9.57
- Character page: the left box now holds only your own character (portrait, name, level, XP, gender, voice, clothing); everyone you meet stays in Relationships. Condition and journey stats sit on the right and auto-shrink to fit the phone, so nothing is cut off.
- Menu: the L1/R1 chips are gone from the header; the Select/Confirm/Back hints sit at the very bottom with safe-area padding and overlap nothing.
- Skin: duplicate-variation tint now colours only clothing (cloth-only shader mode with a skin/white guard) so nobody has green skin; the talking mouth for the donor townsfolk models sits on the mouth, not the nose.
- Talk prompt: rounded dark translucent bar with a PlayStation square button, placed lower.
- Save/Load: rebuilt after the reference (plaza backdrop, framed panel, Autosave card with picture, Slot 1-3 with faded emblem, coins, hint bar). Saves now keep a small picture of the game.
- Story: Eren, Mikasa and Armin and their quests/dialogue are removed (also from the crowd; no children anywhere). Oswin, Marta and Hannes now stand at their spot only while the story needs them and are gone once you have walked away from them after the talk.
- Tests updated for the removals. Not verified on a phone.

## 0.9.56
- Faces: everyone who speaks now gets a real portrait in the conversation circle (cut from the game frame only when the face is on screen and turned to the camera; retries until it works, saved in the save file). A painted bust shows for the first moment instead of a letter. The same faces appear in Relationships and the Character list.
- Character page rebuilt after the reference: people list on the left, your character live in 3D in the middle (the camera turns to the front of him, drag sideways to turn him; camera and facing are restored on close), profile and stats panel with About on the right. Tap anyone in the list to see their portrait and bond stats.
- Ground: the 0.9.55 grass/dirt/cobble overrides were removed, the original cobblestone ground is back. (assets/tex/dt_*.jpg are now unused and may be deleted.)
- Not verified on a phone.

## 0.9.55
- Menu: each section now uses your supplied backgrounds (assets/ui/env_*.jpg); Missions shows real scene pictures.
- Inventory: your 19 photoreal item icons (assets/ui/items/*.webp). Tapping an item shows a large picture you can drag to turn (tilt/spin of the flat picture, not a true 3D model).
- UI kit: your frame, slot, emblem and leather pieces (assets/ui/kit/) now frame all panels, slots and the top-right emblem. Old drawn art stays as fallback.
- Items: meat, bandage, three tonics (real effects), cloak, jacket, shirt, ODM gear, blade, key, map, badge. Meat and bandage can be gifted by merchant, farmer, guard and housekeeper only when they own them.
- Engine: your ground textures (grass, dirt, cobble), brick tile with normal map, and a roof/plaster/timber detail layer on buildings. Houses, NPC meshes, rig, animations, physics and collision untouched.
- Not verified on a phone.

## 0.9.54
- Inventory: optional rendered item pictures. A file at assets/ui/items/<id>.webp replaces the drawn icon automatically (grid and detail panel); no file = the drawn icon. See docs/ITEM_ICONS.md.

## 0.9.53
- Menu: every section now sits in its own real place in the town (stone pillar and Wall base, canal street, half-timbered lanes), rendered by the game's own engine (assets/ui/env_*.jpg); brighter, lightly graded.
- Item art rebuilt with material shading: baked crust bread, burlap pouch, polished gold coin and pendant, leather-bound book, stone whetstone, leather jacket.
- Conversation: transparent and compact - no frame, a hairline under the speaker's name, a small ring portrait of the speaker's face beside it, answers as plain rows with PlayStation button marks.
- Engine: building and prop weathering (rain streaks, soot, grain), soft specular sheen and sky fresnel; characters get a softer cloth sheen and warmer skin falloff. Physics, rig, animations and collision untouched.
- Not changed: house/NPC meshes and the baked texture packs.

## 0.9.52 — the art pass: menu, HUD and conversation

- **New `js/story/uikit.js`**: an original emblem (shield, wings, the Wall), ~60 hand-drawn line icons, illustrated pictures for every item in the bag, painted mission scenes, engraved gold frames with corner marks, paper grain and the four PlayStation button glyphs. All drawn in code, nothing downloaded, nothing to credit.
- **Menu rebuilt** (Map, Missions, Inventory, Character, Relationships, System): dark-brown translucent panels with gold frames, header with L1/R1, six icon tabs and coins, footer prompt bar (Back and the main action are real buttons), smooth open and tab transitions. Every panel scrolls inside the phone's short screen.
  - Backdrop is a real still of the game's own camera, taken as the menu opens.
  - Map: aged parchment map drawn from the real district data (houses, canal, forests, hills, the Wall ring, the gate, the keep), compass, zoom buttons, label plates, a ringed selected place, an information panel with objective, active missions, legend and Centre on me.
  - Missions: Main / Side / Completed, mission cards, detail with objectives, rewards, people, destination; Set waypoint (changes the tracked mission) and Show on map. A "???" card appears only while real missions are still locked.
  - Inventory: category chips with counts, slot grid with illustrated items, detail panel with real effects and Use; no invented stats.
  - Character: portrait, level and XP bar, profile, health and stamina, journey figures.
  - Relationships: portrait roster, profile, stats, about, romance track, memories, interaction options enabled by real conditions (Talk needs the person to be near), Show on map when they are in the world.
  - System: left list and framed panels with only real settings (graphics tier, volumes, mute, Japanese voices, camera sensitivity, HUD, text speed, shake, save, load, credits, title).
- **HUD**: the corner emblem opens the menu (pointer, touch and click, once per tap); the minimap opens only the Map. District and nearest place pill, coins, contextual gas and blade row that appears only while gas or blades are in use. Left column stacks health and objective so they never overlap.
- **Conversation**: slim dark plate with gold frame, circular portrait beside the speaker's name, answers as a framed list on the right with Triangle/Square/Circle/Cross buttons and a highlighted selected row, top bar with district and coins, footer prompts.
- `core.js`: the tracked mission can be chosen from the menu. `game.js`: `__hudData` also reports blades and durability.
- Not changed: the environment and character meshes, animations, collision, ODM, Titans, the dialogue camera.

## 0.9.51 - new HUD, one unified menu, real possession (nobody gives what they do not have)
- **Possession rule (the bug you reported):** the daily "pouch" is gone. Everything in your bag is real: it comes from missions (the bread errand hands you the loaf and takes it again when you deliver it; side missions pay a tea, a flower bunch, a whetstone) or from a friend. A gift you give is taken out of your bag, and you cannot give what you do not own. People hand things over only if it is their trade (merchant: bread, tea, trinket; shopkeeper: trinket, whetstone, book; farmer and child: flowers; craftsman: whetstone, trinket; housekeeper: bread, tea; elder: book, tea; guard: whetstone), only from Friend upward, never while upset, and not again for four days. A labourer or a stranger gives nothing. (js/story/items.js, relations.js, chat.js, data/story/quests.json)
- **Gameplay HUD (js/story/hud.js):** top-left your portrait, name, level, health and stamina (real values); under it the tracked quest (Main / Side), its text and the distance in metres, and a gold waypoint over the place while it is in view; top-right coins, the clock (from the game's own time of day), one menu button and the district minimap with an N badge. The old health/gas/pause/journal/heart/bag/compass pieces are hidden in the story only; the joystick and the JUMP button are restyled. Camera, controls and movement are untouched.
- **Stamina** is a real mechanic: running drains it, walking and standing refill it, and an empty bar holds you to a jog until it recovers to 25.
- **Level and experience:** missions (+8 per step, +30 or the reward on completion) and deeper friendships (+20) give XP; level n starts at 40 x (n-1)^2.
- **One menu (js/story/gmenu.js):** MAP, MISSIONS, INVENTORY, CHARACTER, RELATIONSHIPS, SYSTEM. It opens from the menu button, Esc/P, and the keys M, J, I, C, L; the world is frozen while it is open and continues exactly where it was. Map is the live district map with main (gold) and side (green) objectives; Missions shows active/completed, objectives, rewards; Inventory has Equipment/Consumables/Materials/Special with a real Use (bread and tea restore health and stamina); Character shows your portrait, level, condition, experience and profile; System has graphics tier, audio, camera sensitivity (new, real), HUD shown/hidden, text speed, shake, Japanese voices, save, load, move-to-objective, credits and return to title.
- **Relationships page:** five friendship levels (Stranger, Acquaintance, Friend, Close Friend, Best Friend) with a progress bar and what is still needed; Familiarity, Trust, Respect, Affection with icons; Memories from things that really happened, each with its day and a thumbnail taken from the game camera at that moment; interaction options Talk, Ask about their life, Spend time together, Give gift, and the rest (train, eat, invite) when available; a separate romance track (Mutual Interest, Romantic Connection, Relationship, Marriage). People's portraits are captured from the game's own camera when you talk to them (a monogram is shown until then).
- **Conversation box:** dark glass panel with a gold edge, the speaker's portrait, gold name.
- **Environment (modest):** in the story the air is slightly clearer (fog 18% lighter) so the district's depth and the Wall read further. Nothing else in the world, rig, animation, physics or AI was touched.
- **Limits, honestly:** none of this has been run on a phone (tested here in node and in a desktop browser harness with the real menu code; layout checked at 844x390 landscape). Romance stays locked while the player character is a child (under 18) as before. There is no shop, so coins are earned from missions and cannot yet be spent; no language switch is shown because the game has none (only the optional Japanese voices). A memory thumbnail or portrait appears only when the camera could capture it; otherwise a monogram or a dot is shown.
## 0.9.50 (on top of 0.9.48) - the mouth is back, and the Emotional Intelligence & Relationship System (replaces the short 0.9.49 version)
- **The mouth, really fixed:** the root cause was that the conversation line never told the engine WHO was speaking, so the talking clip, the mouth and the end-of-voice idle were never switched on for the villager you talk to. Every line now carries its speaker; the mouth is also drawn by the engine for anyone who is speaking. It opens and closes only while the voice runs and stays shut while you choose; narration never moves anybody's mouth.
- **EIRS (js/story/relations.js, js/story/life_ui.js, hooks in chat.js/main.js/crowd.js):**
  - **People:** every villager has a personality (cheerful, shy, gruff, curious, stern, anxious, kind), personal likes and dislikes, a mood (happy, calm, lonely, upset) and a memory of what you did together. They greet you with what they remember, call you by name once they are friends, and bring up a quarrel.
  - **Five dimensions:** familiarity, trust, respect, friendship, affection. Stages: stranger, acquaintance, friend, close friend; each also needs a number of different days together (friend 4, close friend 10), so it is earned over time. Each action counts once a day.
  - **Interactions** (in any conversation: "Do something together…", nothing extra on the screen): ask about their life, train together, eat together, spend time, give gifts (a pouch that gathers one small item a day), invite somewhere, confess your feelings, go on a date, propose, hold the wedding. Activities play the narration, an animation clip for the person, their reply in Japanese and subtitle, and move game time forward. Some are not offered at certain hours, to children, elders or upset people.
  - **Relationship menu:** pause menu → Life & Relationships, the new heart button on the HUD, or the L key. People list, profile, bond bars, what you know they like, shared memories, history and the events of your life.
  - **Save:** everything is stored with the game (S.state.life). Own calendar, because the story's day counter only moves with the plot.
  - **Romance and marriage** are fully built, but they open only for an adult player character (age 18 or more) with an adult, compatible person. Your characters begin as children, so they are locked, and affection never grows, until the story ages the character.
  - **Family:** only an empty reserved structure (S.life.family); no children yet.
- **Limits:** not run on a phone; the player's own character has no new animation for the activities (the other person does); the scripted story characters (Eren, Armin, Mikasa, Marta, Oswin, Hannes) feed the menu through the story's own bond changes but do not have the "do something together" menu yet.

## 0.9.48 (on top of 0.9.47) - anime civilians only, varied repeats, silence while you choose, eyes on you, props put down and picked up
- **No realistic civilians:** the two fuse bodies are gone from the game. Marta, Oswin, Hannes and your family anchor are now anime bodies from the character creator, and the crowd never uses a fuse body (nobody spawns until the anime bodies are loaded). Old saves keep working.
- **Repeats look different:** the farmer, green-tunic man and monk may appear up to three times, and every repeat gets its own cloth colour, height, build and head size.
- **Idle and silent while you answer:** nobody starts the talking gesture until their voice actually starts, and the moment your answers appear the person goes idle and their mouth shuts. In a conversation only the real voice moves the mouth.
- **Eyes on you:** the person you talk to keeps turning body and head to you, even if you shift.
- **Props:** a person carrying something now bends with the pick-up animation, the load leaves their hand at the bottom of the bend and is set on the ground, and the first words wait until they are done. When the talk ends they bend again and pick it up.
- **Not done:** your own character does not speak. Your choices are English text with no Japanese lines, and the phone voice would cut the other person's reply, so it would slow the game. I left it out on purpose.
- **Limits:** not run on a phone; the mouth is a flat overlay; voices are the phone's own.

## 0.9.47 (on top of 0.9.46) - talking mouths, a camera that can never enter a body, listening idle, child voices, no twins, door-to-door street life
- **No gesturing after the line:** the talking gesture and head nod now stop at the real end of the voice (not an estimate), so the person stands and listens while you choose your answer.
- **You stand still in a conversation:** the world is frozen during a talk, but your last speed was still stored, so your character kept walking on the spot. In a conversation his speed is now zero, he plays the idle pose, and he turns to face the person.
- **Camera:** every shot is built as a candidate and only used when the lens keeps clear of the capsule of every person (ground to above the head), every set-down prop, every wall and the ground, and when no bystander blocks the view. Candidates are tried from the preferred angle outwards (sideways, further back, a little higher). While the shot runs it is watched every 0.12 s and re-cut at once if somebody walks into the lens.
- **Mouths:** a small anime-style open mouth is placed exactly on the speaker's mouth (found from the model's own FaceN_Mouth mesh, or from the head vertices for the donor bodies), follows every nod, turn and camera move, and opens and closes in syllables with breaths between phrases. People chatting nearby get it too (at most four at once, only when near the camera and facing it).
- **Voices:** children, boys included, now use the light voice at a high pitch; men keep the steady male voice. Previously boys were mapped to the man's voice.
- **No twins:** the three painted donor characters (farmer, man in the green tunic, monk) exist once each in the district; everyone else is a creator face/hair/colour/outfit combination, and no two people share the same combination.
- **Street life:** when fewer than three people are within 20 units, unoccupied townspeople come out of a house door nearby, chat by the porch and go back in. People with nothing to do now walk to a door, go inside for 25-80 s and come out again instead of standing in the road. Chats met on the road are short (4-8 s). Test: 88% of samples had 2+ people within 20 units.
- **Limits:** not run on a phone; the mouth overlay is a flat shape drawn over the face (it can be covered by a hand crossing the face), and the footstep sensor and a live conversation are not verified end to end in my headless engine.

## 0.9.46 (on top of 0.9.45) - recorded steps and breath, a manlier voice, finer subtitles, no camera inside bodies, people put things down to talk, lively streets
- **Running sound and breathing:** your three recordings are now used. Each foot landing plays a short slice of the running recording (varied pitch and level so no two steps are identical), mixed very low so the game's own sound stays in front; the character breathes (your breathing recording) after a sustained run and when stopping, as quietly as possible while still audible. The synthesized sounds remain only as a fallback if the files fail to load.
- **Men's voice:** tuned for fewer breaks: slower, steadier rate, a lower stable pitch, no random wobble, phrases merged so the voice does not stop and start; "ありがとう" from a man plays your recorded clip. **Limit:** all other lines are still the phone's own text-to-speech; it is not a voice actor.
- **Subtitles and choices:** smaller text, gradient name tab, PlayStation-style button glyphs on the choices, round Chat button, soft entrance animations. Layout unchanged.
- **Camera never inside a person or prop:** every talk shot is checked against all nearby bodies and nudged clear.
- **Carried things:** a person carrying a crate, barrel or similar puts it down before talking and picks it up again afterwards; grips lowered so props no longer sink into the body.
- **Waiting for your answer:** the person stops gesturing and stands listening until you reply.
- **Mouths:** the models have no mouth shapes, so a speaking person now nods and sways subtly in time with the voice.
- **Lively streets:** pairs of villagers regularly arrive from the sides and behind, walk up the street and stop to chat near you, so there are nearly always people around. Test: 88% of samples had 2+ people within 20 units. Frame-time governor still caps the crowd on slow frames.
- **Limits:** never run on a phone; the foot sensor on the player and a live conversation were not verified end to end in my headless engine; no frame-rate numbers from a device.

## 0.9.45 (on top of 0.9.44) - voices in step with the subtitles, compact conversation UI, real footsteps, cinematic talk camera, a world that keeps living
- **Voice and subtitle in step:** the subtitle now starts at the instant the voice starts (the device reports the start) and is typed at the pace of the speech, finishing with it; before, the text started on its own clock and could be seconds off. A line is spoken phrase by phrase (one breath each) with a lift on questions, push on exclamations and a pause on "...", which removes the long-utterance stutter/stall phones are known for; a phrase that never finishes is dropped by a watchdog instead of freezing the line; the best installed Japanese voice (Enhanced/Premium first) is used. **Limit:** still the phone's own text-to-speech, so it is clearer and better paced but not a voice actor; install a better Japanese voice in iOS Settings > Accessibility > Spoken Content > Voices for the most natural result.
- **Conversation UI like the reference game:** no big box any more. A small name tab over a thin rule and two short lines of text at the bottom; the options are small chips at the right edge with round number marks; a Chat icon opens a slim typing line. The HUD is hidden during a conversation, so nothing covers the picture.
- **Footsteps:** one sound per real foot landing, read from the skeleton's ankles every frame (so five strides give five sounds at any speed or frame rate; none in the air or when standing). New sound: heel thud, leather tap, a crunch of grit and a puff of dust. People near you are heard too, softly, fading out by about 13 m.
- **Talk camera:** framed from the real head heights of both people (the old shots were set for a fixed height, so they looked over the rooftops). Over-the-shoulder two-shot, close-up on the speaker, reverse onto you, with a slow push-in and a trace of hand-held drift; kept clear of walls and the ground.
- **People keep living while you talk, and talk to you:** the crowd update used to stop during any conversation while the walking animation kept playing, so people walked on the spot and ignored you. It now keeps running; the person you talk to turns to face you and uses the talking animation for as long as the conversation lasts and walks on when it ends; everybody else carries on with their day. You also turn to face them.
- Tests: `tests/steps_voice2.test.js` added. Engine run: the new files load and a conversation opens; the foot sensor and a live villager conversation could not be exercised end to end in my headless engine. Never run on a phone.

## 0.9.44 (on top of 0.9.43) - jump, stairs, voices, conversations, walking people
- **Jump:** the standing-jump animation is now used always, including with the joystick held (the head-tilted running jump is gone); the landing blends out of that same clip.
- **Stairs near Eren's home:** root cause was a low collision ray (0.11 m above the feet) meeting 0.17 m risers as a wall. The ray now sits about 0.22 m above the feet, so risers up to about 0.2 m are climbed; a headless trace climbs the whole flight without stopping.
- **Japanese voices:** every story line has a Japanese version (121 lines, `data/story/dialogue_ja.json`), spoken through the phone's own Japanese speech voice (`js/story/voice.js`), the English stays as the subtitle. One voice at a time (a new line cuts the old one, nothing overlaps), music dips while someone speaks, characters get male/female voices, pitch and pace by age. Settings: Japanese voices On/Off. **Limit:** these are the device's text-to-speech voices (iOS Kyoko / O-Ren / Otoya), not voice actors; with no Japanese voice installed only the subtitles show.
- **Cinematic conversations:** letterbox, over-the-shoulder, close-up and reverse shots cycle with the lines; the name plate sits low like the reference screenshots.
- **People you can really talk to (`js/story/chat.js`, `data/story/chat.json`):** talking to a civilian opens a conversation built at that moment from their personality, trade, age, the hour, the story day, what you have already discussed and how well they know you. Pick a question or type anything (the words are read for intent: thanks, directions, family, work, the walls, the garrison...). Nobody announces a name or trade; they answer in character, give real directions to the nearest market, well or shop, and remember you. **Limit:** this is a hand-built generator, not an AI model; it holds varied grounded conversations but cannot reason about arbitrary things.
- **Walking people:** an NPC's step rate now follows the ground they actually covered each frame (and the start is no longer a slide), so feet no longer glide. Not measured as foot-slip in the engine.
- **Sounds:** your footsteps (walk and run), a tired breath while running, and a landing thud, all driven by distance actually covered.
- Tests: `tests/chat_voice.test.js` added; `tests/jump.test.js` extended; all suites pass. Engine check: the new files load, a conversation opens, camera and plate appear. Never run on a phone.

## 0.9.43 (on top of 0.9.42) - props, the profile picture, one woman's eyes
- **Furniture and props (table, bench, chair, stool, workbench, stalls, crates, barrels, grindstone, anvil):** the kit's wood had been baked into flat single-colour triangles (that was the cartoon / orange look). Every wood triangle is now mapped in world space onto tileable aged-oak boards in three depths (dark / mid / worn) with long grain, growth rings, knots, hairline cracks, dark seams with a lit lip and grime in the seams, boards laid along each piece's long side; the three tones keep the kit's own light / dark variation. Wood is darker and greyer than before so it reads like the dining table in the reference frame. Iron (anvil, straps, clamps, buckets, cauldron) is now dark hammered steel with scratches instead of flat pale grey; the grinding wheel is dressed stone. Built by `tools/npc/build_props_tex.py` + `tools/npc/prop_tex.py` (seeded, repeatable). Textures grew from 6 to 11, the pack from 1.0 MB to 1.6 MB.
- **Women's face 2 (Bright): skin-coloured eye whites fixed.** The shared skull has no eye openings and on this face sat in front of the eyeballs, so skin showed through the mask holes. The skull triangles behind both eye openings are now removed (`open_eyes` in `build_female.py`); all seven faces re-rendered side by side and the others, the forehead and the hairline are unchanged.
- **HUD profile picture is always the front view:** the portrait taken at the end of the creator now frames the face from the front (it used to grab whatever angle the creator camera was at, usually the side view).
- Verified by close-up renders in the real engine (headless, software GL) and unit tests (`tests/props_tex.test.js` added). Never run on a phone.

## 0.9.42 (on top of 0.9.41) - women's heads, eyes and the jump
- **Jump / air-walk (found by running the real engine and measuring the legs):** after a jump with the stick held, the run's ground-fix (`groundFixL`) remembered a lift from the first frame of the run and let the body settle at only 0.2 m/s, so the runner floated up to about 0.37 m above the ground for a couple of seconds, striding on air like climbing an invisible stair. Now the first 0.4 s of any gait pin the body to the lowest foot exactly, and a lift larger than a normal run bounce is released quickly (steady running is untouched: its bounce stays below the margin). Separately, a mover now lands on the running leap's contact pose and goes straight back into the run (the leap clip's own settle frames are a one-legged lunge that was played while the body kept travelling) with a short 0.12 s blend; a standing jump still plays the crouch absorb. The running animation itself is unchanged.
- **Women's eyes:** the first eye colour is now *Natural* (the donor model's own iris, untinted: purple, green, red, pink as dropped); the other colours still recolour it, and *Black* moved to the end. Boys keep their seven colours. The black blob in the game was the dark default recolouring a bright iris.
- **Women's eyes, the white halo / skin-coloured whites (root cause):** the step that melts the face mask into the head also flattened the *eyelid rims* into the skull, so the eyeball dome bulged through as a pale grey ring and a white patch round every eye. Only the mask's outer border is melted now, nothing within 2 cm of an eye opening is flattened (the donor's own lids are back), and the sclera sheet is clean white instead of the donor's grey-beige shading band. Compared against the princess donor model rendered in the same viewer.
- **Women's bald head:** the mask's outer edge now dips 3 mm under the skull and its zig-zag is relaxed (it stood up as a thin dark ridge along the hairline and in front of the ear), the face masks no longer show a patch or dent at the temples and hairline: the shading normals along the border are eased onto the skull's, the painted fringe and sideburns baked into the Ember face texture (and traces in two others) are removed, and the mask's top rim takes the skull's own skin colour so there is no lighter band across the forehead (`tools/teen/build_female.py`).
- **Bald thumbnail:** women now get their own *Shaved* thumbnail (`hair_bf.webp`) instead of the man's.
- Verified in the real engine (headless, software GL) by close-up renders and a frame-by-frame jump trace; unit tests extended. Never run on a phone.

## 0.9.41 (on top of 0.9.40) - character creator round
- **Men's necks and shoulders:** the five bases whose head piece did not join the body cleanly (Ryu, Haru, Midori, Kage, Aoi - everything except the first, Kuro) now meet the chest like the first one: the inside-out neck triangles (dark band), the missing triangle and coarse bridge ring at the nape (black slits), and the neck texture's line-art being sampled across the nape seam are all fixed (`tools/teen/fix_necks.py`). Kuro is untouched.
- **Women's eyes:** the white eye plate is gone. Every face has the eyes of the model it came from (white, iris, highlight, lash line); the game still recolours the iris.
- **Two new women's faces, two hairstyles and an outfit** from "Princess Anime Girl" and "Anime2" by infinitymanpk (CC-BY 4.0): faces *Jade* and *Ember* (7 faces for women now), hairstyles *Feathered bob* and *Long silken locks* (18 styles in all), and the white *Hallowed coat* with boots (free, dyeable). Credits updated. The princess's short lace party dress was left out (it reads as modern evening wear).
- Creator thumbnails for the women's faces, the two new hairstyles and the new outfit were re-rendered.
- Verified by part renders from front, back and side and by the unit tests. Never run on a phone.

## 0.9.40 (on top of 0.9.39)
- **People are now sized from the teen (fix for the giants):** the player's teen (0.65 m) stands for a 1.5 m teenager, so every person is `real height x 0.4333`: adults 1.0-1.2 x the teen, elders up to 1.1, children 0.75-0.92. Walk speed, stride, props, grips, seats, spacing, avoidance and speech-bubble heights all use the same scale. Walking is now played at the clip's own natural pace (no more rushed, over-long strides); running is chosen by the same scaled thresholds. The story characters (Britta and the two men) and the caretaker anchor were shrunk the same way.
- **The Mixamo "fuse" civilians are no longer in the town.** The 132 townspeople wear the creator's own boy and girl bodies (6 male and 5 female faces x all hairstyles x hair, eye and skin colours x medieval outfits x dyes, build, head and height sliders; elders get grey hair and some are shaved) plus four converted character models: farmer, tunic man and monk by Josef, all CC-BY. Every one of the 132 is a different look (unit-tested). The old fuse bodies remain only as an emergency fallback if the creator packs fail to load.
- Caps: 14 / 22 / 32 visible people by device tier.
- Verified in simulation, unit tests and part renders. Never run on a phone; the crowd was never seen in a running game.

## 0.9.39 (on top of 0.9.38)
- **Living town:** about 96 named townspeople (merchants, farmers, shopkeepers, craftsmen, labourers, housekeepers, children, elderly, ordinary civilians, guards, a woodcutter) with households, personalities, friends and daily routines on the game clock: stalls, farming (plant, water, harvest), hauling crates, crafting, chopping, fetching water, shopping, meals, benches, children's tag, strolls, guard patrols (torches at night).
- **Behaviour:** a 13-state machine (idle, walking, running, working, talking, shopping, sitting, eating, carrying, interacting, returning home, reacting, following schedule); people sit on real benches and stools, hold real props in their hands, queue and avoid each other and the player (navigation reads the game's own collision grid; no second world).
- **Social:** greetings, two-to-four person conversations with a speaking order, friends and family talk more, customers and merchants trade, people remember you (relationship counts are saved).
- **You:** walk up to anyone and press the talk button (Browse wares at stalls). Sprinting or flying close to people startles them. The wall breach sends everyone home and guards run to it. More interactions (dialogue, quests, trading) plug into `STORY.crowd.register`.
- **Performance:** three distance tiers, a visible-people cap by device (and a frame-time governor), pooled actors and props, one shared props model.
- **Jump:** see docs note; **Female:** real white eyes (never dyed), lashes no longer across the iris on the Sharp and Maid faces, and a rounder oval bald head.
- Verified in simulation, unit tests and renders. Never run on a phone.

## 0.9.38 (on top of 0.9.37)
- **Ninja outfit removed** permanently from the male creator (saved characters wearing it become Peasant).
- **Jump:** hop speed capped, weaker air steering, and the floor probe now sweeps from low so no "invisible stairs" after a joystick jump.
- **HUD portrait** (top left) now shows the created character.
- **Camera** can no longer enter the body (minimum distance, body hidden when too close).
- **Zoom:** double-tap and pinch zoom disabled.
- **Female:** new locked Scout Regiment outfit (slim, from the Mikasa reference, credited) and locked Adventurer; no white plates around the eyes; perfectly smooth bald head; Rin and Mio bases use the new faces; arms spread slightly in gown/maid idle so hands stay out of the skirt.
- Verified on renders and unit tests only, never on a phone or the full 3D scene.

## 0.9.37 (on top of 0.9.36)
- Lashes and lid lines are black on every female face (some sheets carried pale or white strokes).
- The cat ears are removed from the "Bob with braids" hairstyle (formerly "Cat-ear bob and braids").
- Verified on renders only, never on a phone or the full 3D scene.

## 0.9.36 (on top of 0.9.35)
- **Two new female faces (5 in total):** "Sharp" (Cat Girl) and "Gentle" (Anime Maid), both by VR Avatars (CC-BY 4.0, credited). Their brow and lash sheets arrive without transparency, so the lines are rebuilt as coverage maps (the maid's filled lid wash is removed, only the lash strokes stay). Each face goes through the same head-shell blend and tone match as the others.
- Checked closed from front, side, back and top on magenta with the new faces on the new and old hairstyles; thumbnails ff_3 and ff_4 added.
- Known limit: the maid face has slightly lighter lashes than the others; verified on renders only, never on a phone or the full 3D scene.

## 0.9.35 (on top of 0.9.34)
- **Open heads fixed at the root.** The hairband styles looked "open" because the donor hair leaves a bare strip of forehead between the crown and the fringe. The scalp cap is now built from the shell that closes the head and fills exactly the gaps that sit between hair above and hair below (never the forehead under a fringe, never the eyes). Checked from the front, side, back and top on magenta (any hole shows magenta) for every hairstyle with every face.
- **New outfit "Maid dress"** (women) from the "Anime Maid Character Model - VR Chat" by VR Avatars (CC-BY 4.0): puffed-sleeve dress with apron, wrist cuffs, thigh-high stockings cut from our own legs (welded, no seam), black leather boots. The dress rides on the dressed torso layer like the gown.
- **Two new hairstyles:** "Straight hime cut" (maid model) and "Cat-ear bob and braids" (Cat Girl by VR Avatars, CC-BY 4.0, ears included). Both closed with the same scalp cap.
- Converter: new Z-up mode and a Mixamo-name table so the maid model could be read; the Cat Girl outfit (tattoos, cut-outs) and both models' faces were left out on purpose (do not meet the medieval/no-tattoo standard; the three faces already cover women).
- Catalogue: 16 hairstyles, 9 outfits (4 for women); thumbnails regenerated; credits added.
- Known limits: verified offline on rendered views only, never on a phone or in the full 3D scene. The bald head is closed and symmetrical but a faint shading crease remains where the face mask meets the skull at the temples.

## 0.9.34 (on top of 0.9.33)
- **New female hairstyle "Soft cropped bob"** from the "Galaxia anime girl" model (Tatenashi, CC-BY 4.0, credited in CREDITS.md and the in-game credits). Rendered on all three faces from 8 angles and from above on a magenta background: closed, no holes. Women now have 6 hairstyles plus shaved.
- Looked at the other new models and left them out on purpose: Galaxia's face and clothes (a school uniform) and Annie's hair (open forehead with a hairband-like edge) did not meet the standard; hirakata kana, anime_girl_cuc, reze and the two plain "anime girl" models are modern clothes, flat-colour hair or have no skeleton.

## 0.9.33 (on top of 0.9.32; the notes below repeat 0.9.32 where unchanged)
- **Opening-screen ring.** The blue ring now starts at the top of the logo and fills clockwise around it, in one direction. It waits until the logo image has decoded and the layout has settled before it starts, so it no longer starts small and expands. (Checked in code and the story/opening tests only, not on a phone.)
- **Female heads and torso.** The donor head was two open shells (a skull that stopped short of the face, and a face mask that stopped short of the skull). A closed skin shell now lies under both, the edge of every face mask is eased flush into the head, its flat forehead/temple shading follows the head's own curve, and its tone matches the skull at the join. Rendered from 8 angles on a magenta background (any hole shows through) for all three faces, bald and with each of the five hairstyles. The "cut open" stomach/chest was transparent texels in the body texture plus painted-on black underwear: both repainted as plain skin. Under the Gown and Adventurer outfits the torso skin is drawn slightly inward so it no longer pokes through the bodice or skirt, and the Adventurer lining reaches down to the hips.
- **Trousers in the run.** The loose Dragon and Ninja trousers were bound partly to the pelvis, which made them balloon in the run. They now take their weights from the legs, so they follow the legs. All six male bases rebuilt. The running animation is untouched.
- **Jump.** A moving jump now uses the running-jump clip over its own frames (take-off, flight, contact), a standing jump keeps the standing clip; landing frames follow the real time to the floor.
- Thumbnails regenerated.
- Known limits: the new donor models were converted and tested but NOT used: both face -Z with arms raised in their bind pose, their clothes are a school uniform and sportswear (modern, against the no-modern-clothing rule), and their hair is plain-colour strand cards with no scalp, which did not reach the standard (hair strands covered the face on one, left a bald crown on the other). No new credits needed. A tiny skin notch remains at the Adventurer skirt's back waist edge. Nothing has been verified on a phone or in the full 3D scene.
## 0.9.31 (on top of 0.9.30)
- **Dragon and Ninja outfits now match the real models.** The earlier re-cutting (black sleeves, torn bib, keyhole neck) is gone. Each outfit now keeps its donor design: red brocade jacket with five frog-button closures, flared sleeves with black cuffs and white piping, black cropped trousers and shoes (Dragon); wrap-front jinbei with flared short sleeves, pocket, bandaged forearms and shorts (Ninja). A thin lining grown from the final body closes the shoulder, back and neck cut-outs, so no skin shows through. Rebuilt on all six male bases.
- **Female underwear.** The bandeau top is rebuilt with a smooth surface and a clean, gently curved top edge (the jagged "drip" edge is gone), and the creator thumbnails are framed above it.
- Thumbnails regenerated.
- Known limits: a hair-thin crease can remain at the armpit seam of the Dragon/Ninja jackets in side view. The bald-head ridge in your earlier screenshot still could not be reproduced offline. Nothing has been verified on a phone or in the full 3D scene.
## 0.9.30 (on top of 0.9.29)
- **Jump landing fixed.** The jump no longer plays its landing pose in mid-air: the flight frames follow your real vertical speed on the way up and the real time-to-floor on the way down, so the feet-contact pose is reached only when the feet reach the ground; frames never run backwards. New tests cover this.
- **Female bodies and heads.** The missing belly strip is bridged with a continuous torso, the crown has a hair-coloured scalp shell fitted to each hairstyle, and the donor face skin above the hairline is trimmed, so no holes or skin patches show on the head or underwear (checked front/side/back on all five hairstyles).
- **Dragon vest and Shinobi outfit.** The vest is lined in its own red and sits clear of the skin; the loose black bib and back flap were remade in the vest's red brocade; hems and cuffs are re-cut clean. Rebuilt on all six male bases.
- Thumbnails regenerated for the female bases, faces, hairs, outfits and the two new male outfits.
- Known limits: the bald male head looked smooth in every offline render, so the ridge in your screenshot could NOT be reproduced here; if it is still there, send a new screenshot. Nothing has been verified on a phone or in the full 3D scene, only in offline renders and the test suite.
## 0.9.29 (on top of 0.9.28)
- **Female section is open.** The creator's MALE/FEMALE buttons now work. Five young-woman bases share one slim anime body, with three faces, five hairstyles (bob, long with headband, long with fringe and ahoge, bobbed fringe, bun with headband), black underwear by default, and two medieval-fitting outfits: a white off-shoulder Gown and a layered Adventurer outfit (leather vest, skirt, boots). Faces, hairs and outfits are filtered by gender; saved male characters are untouched. The opening walk-in before the creator stays male-only.
- Hair crown: donor hairstyles leave gaps in the strands, so a thin hair-coloured cap now covers the crown and the donor face skin is trimmed above the hairline (no skin patches on top of the head).
- New creator thumbnails for the female bases, faces, hairs and outfits, and for the Dragon and Shinobi outfits that had none in 0.9.28.
- Credits added for the female donor models (infinitymanpk, McKaneCL, dequeijospizza, BELAZ).
- Known limits: only two female outfits (not a full wardrobe); the Gown skirt is rigid, so legs may poke through at very long strides; nothing is verified on a phone or in the full 3D scene, only in offline renders and tests.
## 0.9.28 (on top of 0.9.27)
- **Two new male outfits, built from your two models:** Dragon-guard vest (black long-sleeved top under a red embroidered vest, black cropped trousers with red trim, red-and-black shoes) and Shinobi garb (indigo tunic with white wrist wraps, short loose trousers, sandals). Both are fitted to the slim body on all six bases, are dyeable, and appear after the existing outfits in the wardrobe (so saved characters keep their outfit).
- Trousers that stop at the calf now show clean bare shins above the shoes (new Skin_BodyL layer, shown only for these two outfits). Cloth textures had transparent gaps that showed the skin through; they are filled with cloth colour. The crotch panel of loose trousers follows the pelvis instead of being cut away.
- **Jump rebuilt on your reference Jump.fbx** (M:Jump): the captured frames are scrubbed by the real flight time (launch to contact), the landing absorbs on the captured landing frames and then hands back to walk or run at once; feet stay pinned to the real ground, so nobody lands and walks on air. A step off a ledge still uses the falling pose; a tiny terrain bump no longer flickers the fall pose (it waits 0.2 s).
- Female section: see 0.9.29.
## 0.9.27 (on top of 0.9.26)
- **Run no longer sways left and right.** The captured Standard_Run swung the pelvis about 37 degrees side to side and rolled it about 19 degrees, with the spine leaning sideways on every step. Those swings are now cut to about a third (yaw 11, roll 5 degrees) and the spine's sideways lean to 40 percent, so the body stays steady and faces forward while the legs and arms keep their captured motion.
- **Forward lean eased from about 31 to about 17 degrees** (your reference range is 5-15; the reference run is a hard sprint so a little extra is kept). Torso, neck and collar bones tilt up with the pelvis; legs and arms are untouched.
- The Standard_Walk gets a mild version of the same sway calming (swing kept at 70 percent). Done offline with tools/anim/damp_sway.py, so nothing changes at runtime.
## 0.9.26 (goes on top of 0.9.25 + 0.9.25b + 0.9.25c)
- **Walk and run replaced by your reference Mixamo clips.** Standard_Walk and Standard_Run are converted into the engine (M:Standard_Walk / M:Standard_Run) and are now THE walk and run for every creator character and for the creator's opening walk-in. They play exactly as captured: none of my earlier posture edits are applied to them (no extra lean, knee or arm changes), so posture, arm pump, knee drive and stride are the reference's own.
- Playback speed is matched to the clip's measured foot speed (walk 1.55, run 3.85 leg-lengths per second) so feet do not slide; the body keeps the captured vertical bounce while feet are still kept out of the ground.
- Joystick mapping from 0.9.25c is unchanged (walk to ~55% push, run from ~58%).
- The old M:Walking / M:Running clips stay in the file as a fallback only.
## 0.9.25 (includes 0.9.22-0.9.24; apply on top of 0.9.21)
- **Running posture (sprinter form).** Forward lean of about 15 degrees (pelvis to head, head looking ahead), knees drive forward instead of up, elbows bent about 90 degrees and pumping opposite to the legs with hands between chest and hip. Built up smoothly from a brisk walk; idle and walking are unchanged.
- **Why the lean never showed in 0.9.25/b:** the form was keyed to a speed number the creator characters never reach (their real ground speed is tiny at child scale). It is now keyed to the run animation and eased in and out.
- **Joystick (analog, like a console game).** Up to about 55% push you walk (slow to brisk); from about 58% you break into a run that reaches full speed by 65%; the ring glows green while running. RUN button stays removed.
- **No RUN button.** Removed from the controls. Inside the joystick circle you walk (slow to brisk); push the stick all the way to the rim to run. The stick ring glows green while you are at full push.
- **Civilian HUD.** With no gear: no kills/blades row, no gas gauge, no squad, no titan bar. Portrait, Lv, health, mission banner (moved under the health bar), minimap, clock, menu icons and a single big JUMP button remain.
- **Neck, all six bases.** The bridge strip between neck and head now carries the body's skin weights on its lower edge, so the neck stays one smooth surface in every pose (idle, walking, running). lad, nin, beauty, blen and dragon rebuilt like boy.
- Not verified on a phone or in the full 3D scene; checked with side/front/back renders and the test suites.
## 0.9.24 (includes 0.9.22 and 0.9.23; apply on top of 0.9.21)
- **One pose, skipped or played.** The creator's resting pose now always uses the upright correction (head and neck upright, so the back of the neck stays closed) with the arms hanging naturally close to the body (abduction cut from 10 to 4 degrees). Skipping the intro and playing it end in the same pose.
- **HUD in story/everyday mode.** The reference HUD (portrait, Lv, HP and gas bars, blades and kills, Mission banner, minimap with N/S/E/W and clock, pause/settings/book/flag icons, crosshair, bag under the joystick) is now shown in story mode too; the old oversized story buttons and quest box are gone. The quest appears in the Mission banner. Only the bottom-right cluster changes with the mode (everyday: JUMP + RUN, gear: hooks/gas/blade/jump/dodge, battle: full cluster with ATTACK and LOCK ON). Minimap and icons are now reference-sized; tapping the minimap or the flag opens the full map, the book opens the journal, pause/settings open the pause menu. The portrait is the created character's face.
- Includes 0.9.22 (hair/head, walk/run, joystick, contextual action cluster) and 0.9.23 (neck bridge, squad list).
- Not verified on a phone or in the full 3D scene.
## 0.9.23
- **Neck, rebuilt.** The neck is now one continuous surface from the shoulders to the head. The body's ragged neck-top edge is removed and the head piece's neck tube is lofted down onto the funnel surface by a bridge strip (same skin weights and texture as the tube), so there is no ledge, no sawtooth, no opening at the back of the neck and no dark slit at the sides. Verified in front, back, side and three-quarter close-ups, bare and with the peasant outfit. All six bases rebuilt.
- **HUD.** Top-left now follows the reference: round portrait, "Lv" badge under it (rises with kills), HP and gas bars to its right, blades and kills row, mission banner. Compass letters N/S/E/W sit inside the minimap (E was hidden under the menu buttons). A squad list (up to three portraits with a "C" badge and health bar) appears on the left in gear/battle mode whenever the game sets `window.__squad = [{n, hp, img}]`; with no allies it stays hidden.
- Not verified on a phone or in the full 3D scene. Squad list has no data source yet (no allies exist in the game). Creator thumbnails were not regenerated for the neck change.

## 0.9.22
- **Hair and head.** Hair lag is now at most 2 cm, low-pass filtered and can never be pushed down into the scalp (it was up to 7.5 cm and kicked by every footfall, so it went in and out of the head). The head rides smoothly while running: stride bob is filtered out, the springs are critically damped and the turn-lead is reduced at speed.
- **Walk/run.** The walking and running mocap loops are now exactly left/right symmetric (each frame is averaged with the mirrored frame half a cycle later; tested), which removes the one-leg-bends-more / side lean. Playback rate is now ground speed divided by the clip's measured stance-foot speed (walk 1.9, run 4.75 leg-lengths per second), so feet no longer skate and the legs no longer spin. Sprint pace lowered (3.1 -> 2.1) and the full stick no longer sprints: slight push to 80 % of the circle walks (slow to brisk), a full push runs.
- **HUD.** The bottom-right cluster now follows what you are doing: everyday life (no gear) shows a big JUMP and a hold-to-RUN button; gear on shows HOOK L/R, GAS, BRAKE, JUMP, DODGE, BLADE; blades drawn or a titan near shows the full reference layout with a pulsing ATTACK and LOCK ON. Buttons slide and fade between layouts; gas/blade/supply widgets are hidden in everyday life.
- **Neck.** The head piece's neck rim is also kept inside the body's neck in depth (a sky-coloured wedge behind the nape). A faint seam line at the front neck base is still visible in close-ups.
- Not verified on a phone or in the full 3D scene.
## 0.9.21
- **Opening is now fast and thunderous.** One bolt, a ~0.5 s fall (was 2 s) with a hit-stop and a harder landing shake; the camera cranes up through the storm, whips down with the bolt and slams in on the impact. Total opening is ~12 s (was 16.6 s): landing, slow stand-up, then the walk-in while the UI fades in.
- **The walk-in is a real walk again.** Cause found: the 0.9.20 posture correction treated the cinematic walker as standing still and flattened his legs, so he slid. Posture correction is now speed-aware for scripted actors and no longer touches non-locomotion clips (crouch, jump-down, etc.).
- **Casual outfit hips.** The donor trousers flared to a 38 cm hip band (a female silhouette); the hip band is now brought in to the body's own width and the belt/vest hem follows. Skin under cloth is pressed in a little deeper.
- **Underwear colour.** Boxers are black by default and have their own palette; the colour panel now refreshes when you pick an outfit (before, picking Casual left the BOXERS swatches on screen, so clicking one dyed the casual trousers).
- **Neck.** The cone-shaped neck-to-trapezius funnel is smoothed (shrink-free Laplacian) so it flows vertically into the head's neck tube; the crease ring is gone in the viewer renders.
- **In game.** Joystick: everything inside the circle walks (slow to brisk), only a full push to the rim runs (was: about half way already jogged/ran). Jump now uses the motion-captured jump clips driven by air time (before, a jump played the ODM flight pose). Walk/run posture correction is gentler so the natural spine and shoulder motion is kept (it was flattening the stride).
- Not verified on a phone or in the full 3D scene (software-rendered frames of body/clothes and a 2D check of the opening camera only). Known: ragged shoulder edge on the village shirt sleeves in close-ups, faint streaks on the trousers, tiny armpit notches. Head/neck secondary motion is unchanged from 0.9.20.
## 0.9.20
- **Posture.** The boy now stands upright and symmetric: the left/right legs and arms take their mean at rest, the forward stoop is removed from the spine/neck/pelvis, and the arms stand clear of the body (7 degrees out). Applies to every creator character and NPC on the upright clips, and is scaled out as they walk and run so locomotion keeps its natural lean (idle -> walk -> jog -> run now eases between three postures instead of one).
- **Hands, neck, hair.** Natural curled hands (no crooked fingers); the neck base is subdivided and smoothed; hairstyle 5 no longer pushes a black collar piece out of the neck. All six bases rebuilt.
- **Creator UI.** The "UNDERCLOTHES" label no longer overlaps the colour palette. Default underclothes are dark boxers; default skin is the warmer "Sun" swatch.
- **Title.** After "touch to begin" the logo goes straight to the title (no flash of Shiganshina or a black gap). **Joystick:** a slight push walks (slow, scaled), a full push runs, with a smooth ramp between.
- **Main-menu Jean.** The wrist no longer bends before the arm rises to point.
- **Creator opening rebuilt:** a slow crane up through the clouds with distant thunder, then ONE lightning strike (the extra "calling" bolt, twin bolt and after-flicker bolts are gone and the bolt has one hard stroke). The camera tips down and tracks the falling character from the cloud to the ground. The fall uses only the airborne frames of the jump clip, the landing settles, and he then rises SLOWLY from the crouch with long cross-fades (no second drop to the ground), walks into the light while the menus fade in.
- Not verified on a phone: everything above was checked with unit tests and software-rendered frames only. Known: a faint seam ring at the neck base on some poses, a pink patch at the peasant collar/shoulder and slight hairline marks remain.
## 0.9.19
- **No hunchback, broader smooth slope.** A designed neck-to-shoulder envelope (steady drop from the neck base out to the deltoid, no hump at the upper back) is applied to the body and to every outfit; the trapezius is smoother and the neck/shoulder anatomy softer, so the line reads as one broad slope.
- **Textures.** The body skin now has real baked shading: a gradient atlas with per-vertex cavity/curvature shading and warm blush at knees, elbows, shoulders, knuckles and toes (before it was one flat colour). New default skin tone "Sun" (warm tan, swatch 7 appended, saved looks keep their indices). Carved grooves (spine, sternum, linea alba) are wider so they no longer alias into hairlines on the back.
- **Neck.** Under clothes the neck column keeps its smooth shape (the "tuck under cloth" no longer collapses it into a faceted pyramid in open collars); dressed skin mesh is subdivided like the bare one.
- **Ranger outfit rebuilt cleanly:** the spiky, torn donor sleeves, bracers and shoulder piece are replaced by smooth sleeves, leather cuffs and shoulder caps grown from our own arm. **Village clothes:** the waistcoat/shirt no longer swap order (no cream shards through the vest); sleeves clear the shoulder.
- Pack size ~5.3 MB raw per base (test limit raised to 5.5 MB). Not verified on a phone. Still well below the reference render: faces, hair, boots, cloak, gear and PBR/normal-map materials are unchanged; faint hairline marks remain on the back; cloth has no folds.
## 0.9.18
- **Why the neck/shoulders looked like wood:** the body surface there was 13-21 mm per polygon, too coarse for any anatomy to show. The neck/shoulder/upper-chest surface is now subdivided (to ~3-5 mm) without cracks, and the anatomy is sculpted on it: suprasternal notch, clavicles with grooves, sternocleidomastoid cords, trapezius edge, acromion, separated deltoid, legs (quadriceps, kneecap, calves, hamstrings, slim ankles), arms (biceps, triceps, forearm, slim wrist).
- **Shoulder deformation:** the chest side of the shoulder no longer rides the upper arm (weights fall to 0 by |x|=.115), which removes the folded/torn faces at the front of the shoulder when the arm lowers.
- Under clothes the pressed-in skin keeps the smooth shape, so the ridges never poke through cloth.
- Pack size ~+1.5 MB per base (compressed still under the test limit). Not verified on a phone. Faces, hair, boots, gear and PBR materials are unchanged and still well below the reference render.
## 0.9.17
- **Slimmer.** Arms drawn in toward their centre line (upper arm 16%, forearm 10%); every sleeve is built from the slimmed arm, so outfits are slim too.
- **Neck and shoulders.** Trapezius raised and smoothed so the visible neck is shorter and the neck-to-shoulder line is one even slope; relief amplitude 1.8 -> 2.2 for more chest/ab/collarbone detail.
- All six bases and thumbnails rebuilt. Not verified on a phone. Known: tiny dark slits at the front of the deltoid in some poses; muscle detail still softer than your reference.
## 0.9.16
- **Shoulders.** Root cause found: the clips swing the clavicle bones ~25-30 degrees (a shrug), which lifted the deltoid cap off the neck line. The clip's clavicle direction is now damped to 10% (game.js toDirs), and the body no longer binds to the clavicle joints. Neck-to-shoulder is one continuous slope in every pose I rendered.
- **Sleeves.** Scout jacket and peasant shirt sleeves are rebuilt from the body's own arm surface (same weights, cloth UV, clean cuff ring), so the arm can't poke out of them; the dressed skin shoulder/arm is pulled in. Ranger: sleeves refitted to the arm, dark lining under the tunic.
- Boxer waistband is charcoal. All six bases and thumbnails rebuilt.
- Not verified on a phone. Known rough: Ranger tunic/boots geometry (donor mesh) is still crumpled with small gaps; tiny dark slivers at the top of the bare shoulder in some frames; peasant collar/vest edge is ragged.
## 0.9.15
- **Shoulders and upper body.** Shoulder-girdle skin weights are smoothed so the deltoid/clavicle no longer splits or balls up when the arm moves; creator thumbnails regenerated (sloped neck-to-shoulder line).
- **No more bones/skin through outfits.** Peasant shirt sleeves are now grown from the body's own arm surface (the donor's floating double sleeves are removed); arms are no longer tucked/braided under clothing.
- All six bases rebuilt. Not verified on a phone. Still imperfect: ragged donor collar on the peasant shirt, rough cuff edge, Ranger sleeves not yet refitted.
## 0.9.14
- **Body rebuilt from your reference model, then re-sculpted.** Slim anime body (your reference mesh retargeted to our rig) with sculpted, symmetric anatomy: collarbones, pectorals with a lower edge, sternum groove, six-pack with a centre line, iliac V-lines, obliques, scapulae, spine and lat definition (amplitude `RELIEF`, default 1.8).
- **Feet, ankles and legs fixed.** The old build pressed the body in under every outfit, which shredded the bare feet and thinned the legs. The bare body is now left exactly as modelled.
- **Two skins.** `Skin_Body` (bare, used with the boxers), `Skin_BodyD` (hips up, pressed in under the clothes, used for every outfit so nothing shows through trousers/boots) and `Skin_Neck` (head piece neck, always on). Switched in js/story/teen.js.
- **Neck.** The body's neck is widened to the head's neck tube and tapers inside it; the tube's flared lower rim is removed and held inside the body, so there is no ledge, wings or collar edge.
- **Boxers** are dark charcoal cotton in the pack itself (also in thumbnails), waist to mid-thigh.
- **Opening re-directed.** Wide centred start looking up into the storm, tracked bolt, reveal with a slow reel-in; smoothed shake; the camera settles after the reveal.
- **Head level.** The live head layer cancels the clip's forward bow using the measured head tilt (tests/_headmeas.js).
- **Loading ring** follows the logo contour.
- Tools: tools/teen/ref_body.npz, build_all `RELIEF`, compose.inflate_garments (kept, unused by default).
- Not verified on a phone: cinematic and head/hair motion are checked by tests and mock-ups only. Known: peasant shirt sleeves and ranger boot tops are the donor garments' own ragged edges.
## 0.9.13
- **Opening rebuilt.** Wide, centred start over the Shiganshina wall; the sky darkens, anime-style golden forked lightning (3D bolts with glow, branches and after-flash) strikes, the character drops out of the bolt, lands with a shock ring and fog, rises as a silhouette while the fog thins, then the reveal and the studio slide-in. Hermite camera with fluid tracking, hit-stop and a camera that stays out of buildings. Tap to skip. `js/story/strike.js` (storm lighting via `window.__storm`).
- **Neck, head and hair are alive.** Every creator character now has a live layer on top of the clips: idle drift and glances, the head leads into turns and looks toward the camera, two spring chains (neck, head), and hair that swings and settles from the body's motion (shader sway on Hair_* only). Bounded and tested (`tests/live_head.test.js`).
- **Shoulders and arms.** Narrower, lower, smoother shoulders with no raised-shoulder look; sleeve stretching (the hand poking out while running) fixed by re-deriving every garment's skin weights from the body; garments no longer stick out at the shoulder.
- **Body detail.** Boxers now start at the waist (waistband) and end at the thigh; chest, abs (six-pack) and back muscle relief added.
- **Dye.** Hair textures re-based so every hairstyle takes any dye colour.
- **Thumbnails** for bases, faces, hair, outfits and gear regenerated from the fixed body.
- Tools: `tools/teen/posecl.py` poses a pack with a clip frame for checking deformation.
- Not verified on a phone: the cinematic and the head/hair layer were checked by logic tests and 2D mocks only.
## 0.9.12
- **New body.** One slim, anatomically proportioned anime body replaces the old procedural one; shoulders, armpits, torso and arms are smoothed (no creases or armpit web) and the neck is slightly longer so no collar swallows the head. Every base shares it, so every outfit fits every base and one animation set drives all of them.
- **Real outfits, worn like the references.** Scout Regiment: the full kit (jacket, straps, cloak with the Wings emblem, boots, ODM gear, swords) adapted from the Levi rig. Village clothes: vest, shirt, breeches and boots adapted from the Furlan character. Traveller armour is refitted. New default underclothes (boxers) replace "Everyday"; **no modern clothing remains** (Everyday and the Crimson robe are gone).
- **Bases.** Exactly six, all different and all fully customisable: Kuro, Ryu, Haru, Midori and the two new boys Kage (ninja) and Aoi (for_blender). The duplicate "characters"/presets grid is gone: choosing a base brings its own face and signature hair, everything else stays as chosen. Sora and Kaito (baked bases) are removed.
- **Variety.** 6 faces and 8 distinct hairstyles (the duplicate pairs are gone, two new styles from the new bases) fit every base. New menu thumbnails for bases, faces, hair, outfits and gear.
- **Animation.** The supplied pack (Idle, Breathing Idle, Walking, Running, Jump, Jumping Down, Crouch To Stand, Right Turn, Talking, Telling A Secret) is baked into the game (clips `M:*`, `tools/fbx_clips.py`). Every creator character now stands upright in idle and walks/runs with stride-matched playback.
- **Creator opening.** Stormy centred stage in Shiganshina, a forked lightning strike, the default character falls inside it ("Jumping Down"), lands in a flash, shock ring and fog, rises from a crouch as a silhouette while the fog thins, walks to the camera in his underclothes, and the studio slides in from a close-up. Tap to skip. `js/story/strike.js`.
- Saves from before 0.9.12 migrate (colours and sliders kept; removed bases/outfits/hair are remapped).
- Tests: teen_creator (26 checks) updated; new tests/strike.test.js. The pack size budget rose to 4.2 MB per base.
## 0.9.11
- Clothes fit like the reference: every base's legs are slimmed and every shared outfit (Village, Traveller armour, Scout, Crimson robe, Everyday) now hugs the leg instead of ballooning (cap = leg radius + 1 to 2.4 cm), so there is a clear gap between the legs. Tunic and skirt hems hang outside the trousers, which removes the dark/white patches that showed through at the hem. `tools/teen/slim_outfits.py` does this to a pack (run once per pack; it is not repeatable on an already slimmed pack).
- Loading: a model pack is fetched six files at a time with up to four retries each (a single dropped request on a mobile connection no longer fails the whole model). The error message now names the exact file and reason. Other bases load only when picked (the old preload of all six bases used far too much texture memory on a phone).
- Creator opening: letterbox bars, a longer smoother camera crane, the build-up (clay, skin and eyes, hair, clothes) plays first and the menus slide in once the character is built. Dress-up: picking an outfit, gear or a preset now does a full wardrobe turn with the light burst, pop and embers.
- Tests: new leg-width check on every pack.
## 0.9.10
- Character creator is anime-only. The realistic teen model, its presets, faces, hair, `assets/teen/teen.*` and the Character Lab dev page are removed. The creator no longer has a model switch: you pick a **base**.
- Six bases on the same 24-joint skeleton (so every animation works on all of them): Kuro (the original anime boy), Ryu, Haru, Midori (fully customisable) and Sora, Kaito (modelled as a single piece: colours, height and build are yours, clothes/face/hair are as sculpted). Packs live in `assets/<key>/` and load on demand.
- 4 faces and 11 hairstyles that work on every full base; hair colour has a new "Original" option plus silver, crimson and midnight. 8 presets.
- Outfits: Everyday (each base's own clothes), Village clothes, **Crimson robe (the red dragon outfit)**, Traveller armour and Scout Regiment, refitted to every base. Clothes are pushed out of the skin so the body's painted underwear no longer shows through. Colours recolour casual outfits only; armour, Scout uniform are locked until missions, ODM gear until training.
- Locomotion: sprint pace raised to ~5 body-heights per second, jog 2.2, run clip allowed up to 2x playback so the feet match the ground.
- Tools: `tools/teen/build_bases.py` rebuilds all packs from the supplied models.
- Tests: `tests/teen_creator.test.js` rewritten (25 checks incl. every pack); obsolete creator/teen_foundation tests removed.

## 0.9.8
- Repo assembled from the three split uploads and repaired: character creator v2 installed correctly (teen.js, creator.js, actors.js, run clip, anime boy base, v2 teen assets) together with its 8 game.js hooks, so every file is from the same release.
- Stale .rej / .bak leftovers and old update zips removed from the repo (they are not part of the game).

## 0.9.7
- Loading: a blue ring fills around the key-art square (no bar under it, so it never overlaps "Touch to begin").
- The opening animation after the character creator is removed: creator -> straight into the game.
- Page zoom locked: pinch, double-tap and browser zoom can no longer scale the game screen (viewport lock + gesture blocking).
- Visuals: cinematic sun bloom, slow god-rays and anamorphic streak over the menu/title scene, engraved icon shadows and a selection sheen on the menu.

## 0.9.6
- New Game now goes menu -> character creator (teen creator v1 merged: teen.js, creator.js, assets/teen) -> opening cinematic -> prologue. If the teen model fails to load, the menu returns with a message instead of silently reloading.
- Pointing rebuilt to be slow and weighted: shoulder leads, upper arm lifts while the forearm trails folded, the elbow opens into a relaxed bent point, a slow sweep along the Wall, then the elbow folds as the arm lowers. All S-curve easing, no overshoot; the wrist roll follows the arm lift gently (no twist).
- Smoke test updated: New Game hands over to the creator entry.

## 0.9.5
- Audio: the key-art screen now waits for a first touch ("Touch to begin") so iPhone sound is unlocked from the very first screen; studio sting, title boom/bell, score, wind and menu sounds follow. Sound button shows when audio is still locked.
- index.html loads boot.js with a version tag so a stale cached boot.js can no longer mix old and new files.
- Pointing: stretch animation removed; the point is rebuilt with a deep elbow fold, an unfolding whip, a bent-elbow hold, wrist turn (back of hand to camera) and a folding release.
- Cape: long slow lulls (about 40% of the time it hangs low) then swells back up, still silky and clear of the ODM gear.
- Camera: slow crane-and-orbit with parallax, handheld breath, and a gentle push toward the Wall while he points.

## 0.9.4
- Arms: jointed, staggered motion (shoulder > elbow > wrist > fingers) with overshoot and settle; point at the walls and tired stretch rebuilt.
- Cape: wider slow gusts and lulls so it drops lower and lifts again, kept clear of the ODM gear.
- Audio: tap/hover/select sounds, title boom and bell, music and wind restored with retry unlock for iOS; Sound On/Off button in the menu bar.

## 0.9.3
- Cape keeps a minimum clearance from the ODM gear at all times (steady outward bias, gentler gust range) while still rising, falling and rippling.
- Hair no longer moves with the wind; it stays on the head (head motion from the idle is unchanged).
- Idle gestures every ~34 s: Jean points toward the Wall with his left arm, later a tired two-arm stretch (chest opens, head tips back, small shiver, then relaxes); both are eased in and out. Pose edits are now derived from the clean clip pose, so nothing accumulates.

## 0.9.2
- Menu framing: closer, head-to-hips shot of Jean, so his legs and the roof edge no longer show.
- Cape and hair: silkier wind (waves travelling down the cloth, a steady blow-out plus gusts and side drift instead of an up/down bob).
- Hands and arms follow the idle: arms and forearms sway with the breathing and the fingers keep a relaxed, breathing half-curl.

## 0.9.1
- Loading screen now opens with the key-art logo (assets/ui/key_art.webp), then the Joshie Sama studio logo, then the title.
- Fixed the menu scene flashing between the studio logo and the title: the camera stays on the title shot and a black cover holds until the title is placed.
- Title lettering is the bloody-silver ASHES OF THE WALLS cut from the game logo (assets/ui/title_letters.webp), separate from the crest; reveal wipe, glint, Japanese subtitle, credit line, tap prompt in sequence.
- Smoother title to menu transition: lettering lifts and dissolves while the camera arcs behind Jean over ~4 s, then menu items, logo, news card and bar reveal in a staggered sequence.
- Jean: wind-driven cape and hair (vertex wind in game.js), living idle (breathing, weight shift, head drifting along the skyline), ember/ash drift over the scene; menu layout no longer collides on small phones.

## 0.9.0: New launch flow, 3D title screen, main menu with Jean
- **Flow**: launch -> loading bar -> Joshie Sama logo (blue identity, name only, about 3.5 s, tap skips) -> 3D title (Shiganshina at sunset, drifting camera, TAP TO CONTINUE) -> main menu. The Colossal cinematic no longer plays at launch, on Continue, or when returning to the title.
- **NEW GAME** -> confirmation -> character creator -> Colossal opening cinematic (`OP.cinematic`, to be polished next) -> prologue. **CONTINUE** lists saves, loads the chosen one and goes straight into the game. Saves are never touched by the menu.
- **Menu** (`js/story/menu.js`, `css/menu.css`): NEW GAME, CONTINUE and CHARACTER (only when a save exists), SETTINGS, EXTRAS (credits, back up / restore saves). Touch, keyboard (arrows/W S, Enter, Esc) and gamepad (d-pad/stick, A, B). Hover/select sounds, one title track, audio unlocked on the first tap, everything cleaned up when leaving (Jean, effect loops, camera).
- **Scene**: the new official logo (`assets/ui/game_logo.webp`, separate from the studio mark) glides from the title centre to the top right; animated banner and birds on a light 2D layer over the live 3D scene.
- **Jean (Scout Regiment)**: converted from your FBX with `tools/fbx2glb.py` (mesh, skeleton, textures, idle). Added to `npc.pack` / `models.pack` as `jean` with clip `J:idle`.
- Tests: `tests/menu.test.js`, smoke test updated for the new flow.
## 0.8.2
- Gate: hidden stone plugs on both sides of the gate close the cracks (`tools/patch_gap.py`).
- Ground: removed the dark cobble joint lines added in 0.8.0; kept pebbles, grain and grass breakup.
- Day cycle: sky/cloud/fog/post warmth now depends on real sun height (golden only near the horizon); new MORN keyframe so 7-8 am and 4-5 pm look like morning/afternoon; noon blue and white; dusk and night unchanged.
## 0.8.1
- Intro Colossal: only two clips now, `C2:in` (rise) then `C2:jt_roar`; the swat is gone. Title screen: removed the old version label and ticker that overlapped the Credits button.
## 0.8.0: Gate-centred opening, new houses, landmark home, closer realism
- **Opening**: Colossal2 and the strike are now centred on the main gate (x=0). The camera can never go under the terrain. The intro waits for the Titan models before frame one. A hidden stone plug inside the gate complex closes the see-through slit in the wall.
- **Houses**: `tools/patch_district.py` replaced house types 1-4 (all instances, original positions and yaw kept) with the four anime medieval townhouses from `anime_medieval_house.glb` (`h8_v1..v4`). Types 5-8 stay for variety.
- **Landmark**: your `medieval_house_anime_based` model (stairs, wood, brick, roof, walls, plants with alpha, normal maps) stands at about x=21.8, z=-86.7 (replaces one big house on the south row). This is the character's home.
- **Ground**: close-range rounded cobbles with dark joints, pebbles on dirt, blade-scale grass breakup (fade with distance).
- **Music**: drop `intro.mp3` / `title.mp3` (or .m4a/.ogg/.wav) into `assets/music/` and they play instead of the built-in score. The built-in score is original, in the same genre; I cannot reproduce the real "Shinzou wo Sasageyo" (copyrighted).
- Tests: `tests/district_v08.test.js`.
## 0.7.0: Clip-driven Colossal, post pipeline, sky, masonry, Titan shading, AoT-style score
- **Intro Colossal2 is driven only by its own clips**: `C2:in` (rise), `C2:skl01` (swat), `C2:jt_roar` (roar), `C2:idle` between. No IK grip, no finger curl, no scripted heave. (`OP.c2Seq`, `OP.c2clip`; the old Colossal still uses the IK path.)
- **Phase 2, post pipeline** (`js/post.js`, new): scene renders into an off-screen colour + depth texture; bloom (bright pass, 3-4 level chain), sun light shafts (screen-space, depth-masked to the sky), SSAO-lite (ULTRA), FXAA, one finishing grade, vignette, film grain. Tiers: LOW off, MEDIUM FXAA+vignette+grain, HIGH +bloom+shafts, ULTRA +SSAO. ACES stays only in the scene shaders (never applied again). MSAA is gone (FXAA replaces it). `E.deferPost` lets game.js draw actors and FX into the scene target before `E.endPost()`. Fallbacks: shader/FBO failure turns post off and the old direct path returns. `?post=0` disables it.
- **Phase 3, sky**: two cloud layers with domain-warped billows, sun-side lit rims and dark undersides, sunset horizon glow, dusty-rose opposite horizon; forward-scatter glow and more height haze on distant scenery. Fog uses a cheap gradient (no cloud noise per pixel).
- **Phase 4, masonry** (`stoneFx` in the main shader): wall blocks, house bricks, stone blocks with mortar, per-block tone, chipped corners, hairline cracks, stains, damp mossy foot, bump lighting; fades with distance. Optional real textures: put `assets/stone_albedo.jpg` and `assets/stone_normal.jpg` in the repo and they are blended in (triplanar).
- **Phase 5, Titan skin**: SSS-style warm terminator, fresnel rim (sun and sky), wet specular, albedo-driven fibre contrast; full strength on Titans and Colossal/Armored, light on people.
- **Audio**: new drive layer in the intro and title (galloping string ostinato, snare rolls, heroic horn line, choir stabs), original writing in the genre.
- Tests: `tests/post.test.js` (16). Version 0.7.0.
## 0.6.0: Colossal 2, graphics foundation (phase 1)
- **colossal2 is now the intro Titan.** Its bones were named like `Bip001 Pelvis_51`, so the game's rig could not find them; the names are fixed in `data/npc_models.json` and its real height (0.257) replaces the wrong 0.36. Its own clips (roar, atk01, atk02, hit, die, idle, in, skl01, jt_*) are baked into the game's clip format by `tools/add_glb_clips.py` and are in `assets/models.pack` as `C2:*`. The intro plays `C2:idle`, then `C2:jt_roar` at the reveal, with the hands planted on the wall by IK. Set `STORY.opening.useC2 = false` to fall back to the old Colossal.
- **Graphics phase 1** (`js/quality.js`): LOW/MEDIUM/HIGH/ULTRA tiers, capability probe, adaptive resolution, frame-time monitor (p90/p99, jank, thermal baseline, 30 Hz cap detection), per-tier shadow size and cascades (LOW = one cascade). Options > Graphics chooses a tier or Auto. `?gfx=low` also works. `GFX.report()` prints the numbers. Engine changes are small: `setShadowSize`, `cascades`, `antialias` option, aniso cap.
- Tests: `tests/quality.test.js` (19 checks); `tests/actor_pose.test.js` no longer skips colossal2's body mesh.
## 0.5.2: Slower, grip fix, title polish
- Crest: the glowing crack now runs through the centre of the emblem.
- Studio logo: mark, JOSHIE SAMA, PRESENTS, then the legal line, in a single column with no overlap.
- Intro retimed to 12.6 s. Three shots, two cuts; the B to C change now dips through black (0.55 s) instead of a 2-frame flash. The last shot is one continuous low crane from the hand to the face.
- Colossal hands: arm IK plants each wrist on the real stone height under it (cast), palm down, fingers curled over the front edge. Each hand rests on top of the wall with the fingers curled over the front edge (uses the engine hand orientation and finger curl through `OP.hands`, tuned by `OP.K.fd/pn/curlT/curl`). game.js passes the model `M` to `a.poseFn` and exposes `__initHandLoc`.
- Stamp: English "Three days before" removed (Japanese only). Title: the date line is hidden once docked so nothing overlaps the Begin Journey card.
- Title: drifting mist banks and hearth-smoke columns over the town.
- Audio: `AU.unlock()` on every gesture; iOS audioSession "playback" plus a silent looping audio element so the sound is not muted by the ringer switch.
## 0.5.0: Logo gate, the Colossal at the wall, a full score
- Boot: pure black until the story layer takes over. No loading text and no test arena any more (the canvas and game HUD stay hidden with the `aow-boot` class on <html>). Only a hairline progress bar shows low on the screen.
- New crest on the tap screen: Wall Maria, Rose and Sina as three rings, split by a glowing crack, an ember at the core, ash lifting off, with the ASHES OF THE WALLS wordmark and 壁の灰 under it.
- Intro rebuilt as a 9.4 s breach teaser (js/story/fx.js + opening.js): fade up from black, storm flicker and sky bolts, a golden plasma ball swells above the wall, a lightning strike with whiteout, shockwave ring, fireball, embers, steam and smoke rolling over the wall (hidden correctly by the wall), then one hand clamps the wall top, the other follows, he heaves up and the face rises over the edge with a roar, steam and skin arcs. Camera shake, god rays and a storm grade. No Scouts or arena. Effects canvas is now near full resolution.
- Title: all credit and legal text removed from the title screen (it lives in the Credits scene). Credits button stays bottom right.
- Sharper image: dynamic resolution is locked to 90 percent or better during the opening and title (it used to fall to 55 percent, which looked blurry), and the grain layer is gone. New golden-hour grade with a low sun glare.
- Audio: master make-up gain plus a compressor (it was too quiet). New orchestral title theme (strings, cello drive, taiko, horns, choir), a scored intro cue, and new effects: rumble, stone crack, debris, boom, ODM fire and reel, Titan roar, gusts.
- Engine hooks (game.js): a.clipT scrubs a clip, a.poseFn edits a pose, a.vg sets a virtual ground. viewer.js: __lockScale. Camera starts with a valid target (it threw errors before the game started).
- Tests: opening.test.js covers the new timeline (camAt, colossalState, trauma, cpose); new fx.test.js covers the effects; audio gained thunder and plasmaCharge.
## 0.4.0: The opening, rebuilt (js/story/opening.js, css/opening.css)
- Tap gate in black with a Japanese and English prompt. The first tap unlocks audio.
- Studio mark: the hexagon "H" is drawn in SVG with a light sweep and the name JOSHIE SAMA, with a procedural sting (no audio files).
- Cinematic intro of about 7 seconds. Shot A: three Scouts in a V formation fly over the district with ODM wires and the camera dives in behind the leader. Shot B: street level with Eren, Armin and Mikasa while the Colossal rises over the wall with lightning and steam. Shot C: impact frame, flash, speed lines, hard cut to black and a heartbeat. Wipe captions appear in Japanese with English glosses. Tap, Space, Enter or Esc skips.
- Title stamp: the wordmark Ashes of the Walls and 壁の灰 slam onto black, then the lockup docks (FLIP animation) into the title layout over the aerial dawn camera (three-sine drift around Shiganshina).
- Menu in the Wings of Freedom manner: skewed slash selection, a description card for the hovered item, heartbeat on Begin Journey, locked Training Grounds, Load file greyed without a save, and an Exit card ("See you beyond the wall"). Credits sit in a slim band at the bottom like the AoT2 fine print. Keyboard: arrows, W/S, Enter, Space.
- Japanese text uses a Noto Serif CJK JP subset (assets/fonts/aow-jp-*.woff, SIL OFL). Latin display fonts are Cinzel and Grenze Gotisch from Google Fonts, with fallbacks.
- Added to the audio module: logoSting, riser, steam, drone, stampHit, menuTick, a formant choir pad and a title bell.
- game.js: one-line hook so actors can fly (a.fly). main.js: openingHost, a new title camera, an exit handler. coldOpen is now only the fade-out into the creator.
- Tests: story_smoke updated for the new flow (mock DOM now supports innerHTML), new tests/opening.test.js.
## 0.3.0: Opening, registry, living cast
- Opening: tap gate, parchment splash with drifting ash, silence and wind, a distant Titan footstep and a crow. Title over the fog-shrouded dawn district with a slowly creeping camera, chiselled stone menu (Begin journey, Load file, Training grounds, Options, Credits), heartbeat on Begin, steel clink elsewhere. Credits now blend in as a slim line at the bottom of the title.
- Cold open: black, gas canisters, the camera rockets up the wall, lightning, the Colossal Titan rises over the wall, the title is stamped onto black with a violin screech, then "Three days before".
- All audio is synthesised live (wind, footsteps, crows, heartbeat, steel, bells, a generative cello and voice). No sound files, no licences.
- Registry creator: in-universe, with a live 3D preview of you and your Anchor. Name, voice, pronouns, body, height and build sliders, head shape, skin, hair, eyes, scars (recorded), clothing colours and wear.
- Destiny: bloodline, family and Anchor are rolled by the system and cannot be chosen. Ackerman is 0.5% (about 25 per 5,000 players) and stays hidden. The roll is seeded and persisted so reloading cannot re-roll it.
- Model converter and 11 converted models (Eren, Mikasa, Armin, Sasha, Annie, Reiner, Bertholdt, two civilian bodies, Colossal, Armored). Any converted model can be posed with the game's own animation set.
- Real characters in the world: you, your Anchor and the cast stand in Shiganshina, face you as you pass, and gesture while they talk. A shoulder camera frames every conversation.
- Three in-game days before the breach, with a day clock, 3 main quests and 4 side quests, 25 conversations.
- District map (pan, zoom, objective, NPCs), opened from the HUD or with M.
- Free roam removed from the menu. ODM, Titan and combat code are untouched and ready for the Training Grounds.
- game.js: per-prim tinting, actor drawing, cinematic camera, Colossal prop. Free-roam ODM behaviour is unchanged.
## 0.2.0: Story backbone
- New: opening sequence, title screen over the live district, character creator (name, pronouns, look, bloodline, Anchor, difficulty).
- New: dialogue engine with choices, conditions and effects; quest journal; bond meters; talk prompts and objective markers; chapter cards; letterbox, flash and shake.
- New: saves (autosave plus 3 slots, backup export/import), pause menu, settings, credits scene, rotating credits on the loading screen.
- New: playable Prologue part 1: a morning in Shiganshina, three side conversations, the gate, the first view of the breach and a saved choice.
- Free roam keeps the original ODM test arena with the Titan.
- game.js: small hooks (freeze, ODM lock, Titan hide, avatar hide). No gameplay changes in free roam.
## 0.1.0
- Split the single 14.9 MB HTML into index.html, css, js, data and binary asset packs (11 MB total).
- Replaced base64 blobs with real binary files. Added boot.js loader. No gameplay changes.
