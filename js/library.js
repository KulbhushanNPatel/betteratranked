// Everything on the Guides pages, in our own words. Where it comes from: docs/guide-library.md.
// Bastion measurements were read from the 1.16.1 game files and checked against 30 generated bastions.
(function () {
  const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
  const wiki = (page) => `https://mcsr.miraheze.org/wiki/${page}`;
  const ULTIMATE = 'https://metafy.gg/guides/view/ultimate-minecraft-speedrun-guide-cIzfjeTmwOm/';
  const chapter = { 0: 'chapter-0-prologue-to-the-guide-DDBFxrFKVrF', 1: 'chapter-1-setup-and-introduction-to-minecr-27gkaYtpx61', 2: 'chapter-2-resetting-and-overworlds-Z9zsnJFXBoS', 3: 'chapter-3-the-nether-part-1-WmN8KSvRDDz', 4: 'chapter-4-the-nether-part-2-JmXgimK5csT', 5: 'chapter-5-the-post-blind-split-vjfHN8lgi7o', 6: 'chapter-6-the-end-I88hY9AXfrU' };
  const ch = (n) => ULTIMATE + chapter[n];
  const PRACTICE = 'https://github.com/Dibedy/The-MCSR-Practice-Map/releases/latest';

  // level 0: start here, 1: learn next, 2: advanced.
  const g = (id, level, title, why, steps, links, more = {}) => ({ id, level, title, why, steps, links, ...more });

  // ---------- first steps ----------
  const START = [
    g('set-up', 0, 'Set up the game', 'A good setup takes about an hour once and saves you trouble every day after.', [
      'You need a real Minecraft Java account. Ranked checks it.',
      'Install Prism Launcher. It makes mods, Java and maps easy to change.',
      'Open the MCSR mods list, press “Select recommended”, tick MCSR Ranked, then drag the downloaded pack into Prism.',
      'In Prism, edit the instance and pick a Java version between 17 and 22. If you have none, Prism can download Java 21 for you.',
      'Start the game. If Ranked asks to update, let it.',
    ], [['Setup video (draconix, 25 min)', yt('l-q-_4R8_6M')], ['Setup steps with links (chapter 1)', ch(1)], ['Mods list', 'https://mods.tildejustin.dev'], ['Prism Launcher', 'https://prismlauncher.org/']], { note: 'Runs played with Ranked installed can’t be submitted to speedrun.com. Use a second instance for that.' }),
    g('settings', 0, 'Change these settings first', 'Default settings hide things speedrunners rely on.', [
      'Set the frame rate to unlimited and turn VSync and auto-jump off.',
      'Turn subtitles on. They tell you when lava, blazes or piglins are near.',
      'Set entity distance to 500% and brightness as high as it goes.',
      'Put all 9 hotbar slots on keys you can reach without letting go of W. Z, X, C, V, F and R are common picks.',
      'Give the off hand a key you like. You’ll use it to sort your hotbar.',
      'Save the same values in StandardSettings, because it resets your options for every new world.',
    ], [['More on settings (chapter 1)', ch(1)]]),
    g('the-route', 0, 'Know the whole route', 'Every run is the same six jobs. Learn what you need to leave each one with.', [
      'Overworld: an iron pickaxe, a bucket, a way to light a portal, and food.',
      'Bastion: trade gold with piglins for ender pearls, obsidian, string and fire resistance. String makes wool, and wool makes beds.',
      'Fortress: kill blazes until you have 6 or 7 rods, enough for 12 eyes of ender.',
      'Blind: build a portal out, throw an eye and work out where the stronghold is.',
      'Stronghold: find the portal room and fill the frame.',
      'The End: blow up the dragon with beds while she’s landing.',
    ], [['Couriway’s Ultimate Guide', ch(0)]]),
    g('keys', 0, 'Learn six F3 keys', 'Most speedrun tricks are just these keys, used at the right time.', [
      'F3 + B shows hitboxes. Use it to find iron golems, floating kelp and the dragon’s head.',
      'F3 + G shows chunk borders. Use it to dig in the right place.',
      'F3 + F and F3 + Shift + F change render distance without opening a menu.',
      'F3 + C copies your position for Ninjabrain Bot. Don’t hold it, because that crashes the game.',
      'Shift + F3 opens the pie chart. Number keys go deeper, 0 goes back.',
      'The first number after “E:” counts the mobs in front of you. It jumps when you face a bastion.',
    ], []),
    g('practice-map', 0, 'Practise before you queue', 'Three things decide most early runs: a portal, one bastion route and the dragon.', [
      'Download the MCSR Practice Map. In Prism, edit your instance, open Worlds and drag the zip in.',
      'Build ten lava pool portals until you stop having to think.',
      'Run one bastion route in creative first, then in survival with piglins.',
      'Kill the dragon with beds ten times. This is where finished runs are won or lost.',
      'Once those feel fine, add MiniPracticeKit. It drops you into any part of a run with the right items.',
    ], [['MCSR Practice Map', PRACTICE], ['MiniPracticeKit', 'https://github.com/Knawk/mc-MiniPracticeKit'], ['How to use both (chapter 1)', ch(1)]]),
    g('first-village', 0, 'Play your first villages', 'More than half of the seeds below 600 Elo are villages, and they give you everything you need.', [
      'Find the blacksmith and loot it. In Ranked there’s always one, and the village always has at least 7 iron with the golem.',
      'Kill the golem: hit it, pillar up 3 blocks on flat ground and land critical hits. It always drops 4 iron in Ranked.',
      'Craft in this order: iron pickaxe, bucket, flint and steel. That’s 7 iron.',
      'Take 12 to 16 hay bales, 2 to 4 beds and 12 to 20 logs. Being slow with food beats being fast and dead.',
      'Aim to leave the village by 5:00 and be in the Nether by 8:00. You can cut that down later.',
    ], [['Village with a blacksmith (video)', yt('MWNwJJCchQs')], ['Village guide for Ranked (13 min)', yt('N3EME1E431U')], ['Every step (chapter 2)', ch(2)]]),
    g('first-portal', 0, 'Build a lava pool portal', 'You never need a diamond pickaxe. Water turns lava into obsidian where you want it.', [
      'Find at least 4 lava in a row next to a wall of blocks.',
      'Place one block out into the lava, put water against it, then break that block. That makes the bottom of the frame.',
      'Build a mould for both sides out of any blocks, with water running down the inside.',
      'Place lava buckets where the obsidian should go. The water sets each one.',
      'Pick up the water, light the portal, then fill the bucket with lava to take with you.',
    ], [['Lava pool portal (video)', yt('JUvkTOIJRLs')], ['Portals, official video (5 min)', yt('WEfSS2JTR80')]]),
    g('first-bastion', 0, 'Survive your first bastion', 'Most early runs die here. Go slowly and stay behind blocks.', [
      'Put on one piece of gold armour before any piglin sees you.',
      'Breaking gold or opening a chest makes nearby piglins angry, even if you’re wearing gold.',
      'Trade from inside a hole with a block over your head, and throw the gold out to them.',
      'Learn Bridge or Housing first. Bridge has all its gold in one place, and Housing is the most reliable.',
      'Leave with at least 12 pearls plus a few to travel with, 20 obsidian if you can, string for beds, and a fire resistance potion.',
    ], [['Beginner Bridge (video)', yt('Nbmh9SHIYk4')], ['Beginner Housing (video)', yt('Xc-xxiSdi2w')], ['Bastions (chapter 3)', ch(3)]]),
    g('first-fortress', 0, 'Get your blaze rods', 'Find the open side of the fortress, then make room around the spawner.', [
      'Look for the fortress while you’re high up in the bastion. In Ranked it’s always close.',
      'If you’re in a corridor with a roof, you’re on the wrong side. Go up plain stairs and away from balconies.',
      'Drink fire resistance before you reach the spawner.',
      'Mine the blocks around and below the spawner, and put out every fire. Blazes can’t spawn in fire.',
      'Stay until you have 6 rods, or 7 to be safe.',
    ], [['Fortress navigation (video)', yt('6uDF7Scczoo')], ['Blaze spawner (video)', yt('Fmyr3RGC5cU')]]),
    g('first-stronghold', 0, 'Find the stronghold', 'Skip boat eye for now. Two careful throws and Ninjabrain Bot are plenty.', [
      'Stand still in the open for a full second, then throw an eye.',
      'Set your field of view to 30, line your crosshair up with the eye and press F3 + C.',
      'Walk sideways as far as Ninjabrain Bot suggests, throw a second eye and measure it the same way.',
      'With 20 obsidian, go back through the Nether to the coordinates it shows and build a second portal at about Y 40.',
      'Inside, look for a room with an iron grate for a door. Put your eyes in and jump.',
    ], [['Ninjabrain Bot for beginners (3 min)', yt('XmikooWmIAM')], ['Download Ninjabrain Bot', 'https://github.com/Ninjabrain1/Ninjabrain-Bot/releases/latest']]),
    g('first-dragon', 0, 'Kill the dragon with beds', 'Beds explode in the End. Five good ones finish her before she can fly off.', [
      'Run to the middle and put one obsidian on the north or south side of the fountain. You always arrive from the east.',
      'Press F3 + B, walk well away, and look down so you don’t anger endermen.',
      'When she suddenly snaps round to face the fountain, run in.',
      'Place a bed on the obsidian and click it when the small box in her head is over the pillow.',
      'Repeat each time her head swings back. If she survives, hit her head with an axe.',
    ], [['One cycle in 100 seconds', yt('u9UVwwWxN_k')], ['How to One Cycle (5 min)', yt('JaVyuTyDxxs')], ['The End (chapter 6)', ch(6)]]),
  ];

  // ---------- movement ----------
  const MOVE = [
    g('speed-bridging', 0, 'Speed bridging', 'Cross gaps and lava without holding sneak the whole way.', ['Hold back and one side key, facing about 45° to the bridge. Never let go of them.', 'Sneak at the edge, place, and let go of sneak as the block lands.', 'Start with one block at a time, then join them up.', 'Sneaking again too early only costs time. Too late, and you fall.'], [['Movement guide, from 2:01', yt('BvNihmsvKWQ') + '&t=121s']]),
    g('pearls', 0, 'Throwing pearls well', 'A sprint-jump pearl goes much further than one thrown standing still.', ['Sprint, jump, and throw just before the top of the jump, looking 20 to 30° up.', 'Hold blocks as you land and look steeply down, so you can place one if you miss.', 'Eat before a long chain of pearls. Each one costs you health.'], [['Movement guide, from 9:19', yt('BvNihmsvKWQ') + '&t=559s']]),
    g('lava-escape', 0, 'Getting out of lava with a boat', 'It’s cheaper than a pearl, and you keep the boat.', ['Keep a boat in your hotbar in the Nether.', 'Place it on the lava, get in, and step out on land.'], [['Movement guide, from 13:24', yt('BvNihmsvKWQ') + '&t=804s']]),
    g('speed-staircasing', 1, 'Speed staircasing', 'Climb and cross at the same time, instead of bridging and then pillaring.', ['Learn speed bridging first. This is the same rhythm with a jump on every block.', 'The order is: let go of sneak, click, sneak again, jump.', 'Practise the sneak and click part without jumping until it’s steady.'], [['Movement guide, from 5:03', yt('BvNihmsvKWQ') + '&t=303s']]),
    g('diagonal-bridging', 1, 'Diagonal bridging', 'The shortest way to a bastion that’s across a lava lake and above you.', ['Place two blocks at each corner, then move corner to corner.', 'Don’t swap side keys. Keep holding the same two.', 'Add a jump per step once the flat version is reliable.'], [['Movement guide, from 6:02', yt('BvNihmsvKWQ') + '&t=362s']]),
    g('boat-crawling', 1, 'Boat crawling', 'Crawl through a tunnel one block high, so you only mine half as much.', ['Put one block against the wall at head height and place a boat under it.', 'Hold forward, then attack and use at the same moment. You enter and break the boat together, and keep sprinting.', 'Don’t let go of forward or touch the walls, or you lose the sprint.', 'You usually get the boat back, and natural overhangs need no block at all.'], [['Fastest boat method (k4yfour, 3 min)', yt('G2AeBEDznUw')], ['Movement guide, from 19:00', yt('BvNihmsvKWQ') + '&t=1140s']], { rule: 'Boat crawling is allowed. Pressing F5 while you crawl to look through the wall is x-ray, and that’s banned.' }),
    g('pearl-hanging', 1, 'Pearl hanging', 'Freeze a pearl in the air and use it as a way back.', ['Throw a pearl, then drop render distance to 2 before it lands.', 'Do what you need to: fetch trades, break a spawner, or wait for your last blaze rod.', 'Raise render distance again and it lands, taking you with it.', 'Don’t walk towards it. You can load it by accident.'], [['How to Pearl Hang (1 min)', yt('XQRFlZV3EN4')]]),
    g('boat-clutch', 1, 'Boat clutch', 'Land any fall without damage, and without water.', ['Look slightly ahead rather than straight down, and place the boat just before you land.', 'Riding a boat down is slower but safer. Step out just before the ground, because it breaks at some heights and you take the fall.'], [['Movement guide, from 14:20', yt('BvNihmsvKWQ') + '&t=860s']]),
    g('hunger-reset', 1, 'Hunger reset', 'Die on purpose to get full health and food back.', ['Set your spawn with a bed or anchor.', 'Dig a hole 2 deep, or ring your head with blocks, so your items stay together.', 'Sneak and throw pearls at a slight angle until you die. Straight down can launch your items out.', 'Pick everything up. It goes back to the same slots.', 'Best moments: after your portal opens in an ocean, and in the portal room before the End.'], [['Every useful setup (3 min)', yt('sDBmRd5A1Tc')], ['Hunger resetting (wiki)', wiki('Hunger_resetting')]]),
    g('soul-skating', 2, 'Soul speed skating', 'Keep Soul Speed after you leave the soul sand.', ['You need boots with Soul Speed, and soul sand to start on.', 'The game only switches the speed off when it finds a normal block under you, so hop and cut across gaps.', 'It’s most useful on fortress bridges.'], [['Soul skating (wiki)', wiki('Soul_skating')]]),
  ];

  // ---------- the seven splits ----------
  const OVERWORLD = [
    g('look-first', 0, 'Look before you run', 'Ten seconds of planning saves a minute of wandering.', ['Press F5 as you spawn and turn round once. Note the structure, trees, water and lava.', 'You need 7 iron for a pickaxe, bucket and flint and steel, plus food and about 10 logs.', 'Decide where your portal goes before you start looting.'], [['How to route Overworlds (31 min)', yt('PSIZcalS-iM')]]),
    g('blacksmiths', 0, 'Spot the blacksmith', 'It has the best chest in the village, and every type has a giveaway.', ['Plains: the only roof with smooth stone slabs.', 'Savanna: covered in smooth stone, and you can loot through the window.', 'Desert: the only building with cobblestone and iron bars.', 'Savanna houses with a bed can also hide a bucket in their chest.'], [['Village guide (13 min)', yt('N3EME1E431U')], ['Pictures of each one (chapter 2)', ch(2)]]),
    g('golem', 0, 'Kill the golem safely', 'Four iron, guaranteed in Ranked.', ['Fight on flat ground. It walks up slopes to reach you.', 'Hit it, pillar up 3, then crouch and land critical hits as your swing recharges.', 'Can’t find it? Turn on hitboxes and look for the tall box near the bell.', 'An iron sword is quicker than an axe here.'], [['Village guide, golem part', yt('N3EME1E431U')]]),
    g('ship-loot', 0, 'Loot a shipwreck', 'Iron at the back, food at the front, whichever way it’s lying.', ['Swim to the back first for iron, then the front for food. Skip the map chest.', 'Make shears before an axe if you can only make one. Leaves are the fastest blocks.', 'Two magma ravines are always within 10 chunks. Start looking near the wreck.'], [['Shipwreck guide (14 min)', yt('fwbi65U7N-Y')]]),
    g('temple-tnt', 1, 'Use temple TNT', 'One blast gives you blocks, wood and gravel.', ['Take the pressure plate first, then the TNT.', 'Light TNT between two trees for logs and dirt.', 'Keep a few for the bastion gold and the blaze spawner.', 'Eat rotten flesh here and save good food for pearls.'], [['Desert temple guide (16 min)', yt('NEneSUPIh4M')]]),
    g('ruined-portals', 1, 'Finish a ruined portal', 'The fastest way into the Nether if you decide quickly.', ['Check at once whether you can finish it with obsidian or need a bucket.', 'No iron for a pickaxe? Make a wooden one and get iron from a bastion chest.', 'A gold axe is the best find: it cuts wood about twice as fast as stone.', 'Never wear armour with Thorns. Every hit you take makes piglins angry again.'], [['Ruined portal guide (11 min)', yt('WVG146IN9M0')], ['All portal shapes (4 min)', yt('FkLYnUw39zU')]]),
    g('count-resources', 1, 'Count before you craft', 'Knowing your numbers stops you from looting too long, or going back for wood in the Nether.', ['Iron: 7 makes a pickaxe, a bucket and flint and steel. Everything above that is an axe or a shovel.', 'Logs: about 10 last the whole run. That’s two crafting tables, tool sticks, two boats and five beds.', 'Decide what you’ll craft before you open the table, then make it all in one go.', 'Got TNT? One blast between two trees saves you the chopping.'], [['How to route Overworlds (31 min)', yt('PSIZcalS-iM')]]),
    g('find-ravine', 1, 'Find the ravine early', 'On shipwreck and buried treasure seeds, the search for magma is where the time goes.', ['Turn on hitboxes (F3 + B) and set entity distance to 500%. Floating kelp usually means a ravine below.', 'Raise render distance to about 20. Kelp further away only shows up when those chunks are loaded.', 'Look around while you loot and mine wood, not after.', 'Don’t get in the boat until you know which way you’re going.', 'Two magma ravines are always within 10 chunks, so start near the ship or the chest.'], [['Ocean strategies (wiki)', wiki('Ocean_strategies')], ['Shipwreck guide (14 min)', yt('fwbi65U7N-Y')]]),
    g('magma-portals', 1, 'Magma ravine portals', 'Needed for shipwreck and buried treasure seeds.', ['Learn the L shape first. It’s slower but hard to get wrong.', 'Then learn the 2×1, which fits more ravines.', 'Keep the bucket in your off hand, and never stand on the magma you’re mining.'], [['L portal (video)', yt('zMQ6OeNNECs')], ['2×1 portal (video)', yt('OSHhOSd9FOA')], ['Magma portal guide (13 min)', yt('FD798osoq0o')]]),
    g('fast-looting', 1, 'Fast looting', 'Empty a chest in about a second.', ['Easy version: hold any item, then shift and double-click another. Everything of that kind moves.', 'Fast version: hold shift, click an item, press its hotbar key, click again.', 'Work down the chest in one direction. The rhythm matters more than speed.'], [['Fast looting guide (9 min)', yt('xc0r9xT-ClY')]]),
    g('woodlight', 1, 'Light a portal with wood', 'No flint, no iron spent, no gravel hunt.', ['Build the front of the portal from planks and let lava flow beside it.', 'Switch to Hard while you wait, because fire spreads faster. Switch back after.', 'Keep a few extra logs for this.'], [['Woodlight (1 min)', yt('YqZ3EbVrm50')], ['Woodlight portal (video)', yt('P1o8qEn8GBk')]]),
    g('mapless', 2, 'Mapless buried treasure', 'Find the chest with the pie chart instead of a map.', ['Set render distance to 5 and entity distance to 50%.', 'Open the pie chart at gameRenderer, level, entities, and turn until it spikes.', 'Cross chunk borders until the spike stays, then dig at 9, 9 in that chunk.', 'If you hit stone or sandstone, it’s the wrong place.'], [['Buried treasure in 150 seconds', yt('e-wTSITfJFo')], ['Mapless guide (7 min)', yt('o0LDg3fe2iI')]]),
  ];
  const FIND = [
    g('e-ray', 0, 'Find the bastion with E-ray', 'Point yourself the right way in the first few seconds.', ['Set field of view to 30 and entity distance to 500%.', 'Open F3 and watch the first number after “E:” while you turn slowly.', 'It jumps to about 35 to 70 when you face a bastion.', 'Check again on the way. The closer you are, the wider the jump.', 'Spawned very low? Look up a bit. Very high? Look down.'], [['Bastion in 100 seconds', yt('M-sffdCnv-4')], ['E-ray (video)', yt('7Q5zxSbtSUY')]]),
    g('ranked-distance', 0, 'Use what Ranked promises', 'You never have to search the whole Nether.', ['The bastion is always within 14 chunks of 0, 0.', 'The ground between your portal and the bastion is checked to be open.', 'The fortress is within 16 chunks of that bastion.'], [['Seed rules', 'https://wiki.mcsrranked.com/gameplay/seed']]),
    g('right-height', 0, 'Arrive at the right height', 'Most bastion routes start at the top.', ['Stay high on the way to a bastion, but not too high. Most routes start from the ramparts, and you don’t know the type yet unless it’s Treasure.', 'The exception is Housing from below, which has its own route.', 'For the fortress, stay in the middle or low. For your second portal, stay low.'], [['Housing, official video', yt('OxZkC67rops')]]),
    g('hoglins', 1, 'Scare off hoglins', 'They knock you into lava, but three things frighten them.', ['They run from warped fungus, a lit portal and a respawn anchor. The anchor doesn’t need a charge.', 'On a bridge, set yourself alight just before the hit. You won’t be knocked back.'], [['10 tips from a pro (7 min)', yt('0-nB-3Z61wQ')]]),
    g('gold-pick', 1, 'Make a gold pickaxe', 'It clears netherrack almost instantly.', ['Spend 3 spare gold ingots when there’s a wall in the way.', 'It’s also the quickest way to get 30 blocks for a bastion route.'], [['10 tips from a pro (7 min)', yt('0-nB-3Z61wQ')]]),
  ];
  const BASTION = [
    g('piglin-anger', 0, 'How piglin anger works', 'Three levels, and each one is lost in a different way.', [
      'Level 1: it saw you without gold armour, within 16 blocks. Put gold on or get out of sight and it forgets.',
      'Level 2: you broke gold or a chest within 16 blocks, or opened a chest in its sight. It chases you for 30 seconds, gold armour or not.',
      'Level 3: you hit it. It won’t trade for 20 seconds, and piglins around it go to level 2.',
      'The 16 blocks are measured from you, not from the gold. Step back before you break it.',
      'Piglins only check once a second, so you can often run past one that has just seen you.',
    ], [['Piglin behaviour (chapter 3)', ch(3)], ['Bastion tips (25 min)', yt('eUydRTXQ6tQ')]]),
    g('trading-hole', 0, 'Trade from a hole', 'They reach the gold. They can’t reach you.', ['Lead the piglins to the gold, then dig in with blocks over your head.', 'Throw gold out to them and keep mining while they trade.', 'Eight gold blocks always give 3 pearl trades and at least 6 obsidian in Ranked.', 'The rampart chests always hold at least 5 obsidian and 3 iron somewhere.'], [['Ranked trade rules', 'https://wiki.mcsrranked.com/gameplay/rng']]),
    g('glowdar', 1, 'Glowdar', 'For Treasure bastions. Their magma cube spawner shows up on the pie chart too, so normal pie-ray points at the wrong thing.', ['Glowdar finds the fortress without breaking that spawner.', 'You switch render distance between 2 and about 20, around ten times, then read the pie chart as usual.', 'Watch the official video for the exact steps. v_strid shows it in 2 minutes.', 'Put raising and lowering render distance on easy keys first, because you press them a lot.'], [['Glowdar, official video with v_strid (2 min)', yt('wDKUpAsY9AQ')], ['Beginner guide to glowdar', yt('BYdooYIspTQ')], ['Keybinds for glowdar (Dorioto)', yt('vT161fLuCkY')]], { rule: 'Changing render distance is fine. Using F3 + F to see mobs through walls is x-ray, and that’s banned.' }),
    g('piglin-tnt', 2, 'Blow up the gold', 'Worth it when you already know where the fortress is.', ['Bridge is the easy one: one TNT in the middle of the chalice.', 'Light it with a pressure plate or button. You take no knockback, and piglins don’t get angry.', 'Use the fuse time to craft your helmet.'], [['TNT for every bastion (10 min)', yt('9LGkeAxpzT0')], ['TNT chalice (video)', yt('4RAywMI6_dQ')]]),
  ];
  const FORTRESS = [
    g('pie-ray', 0, 'Find the fortress with the pie chart', 'It tells you how far away the blaze spawner is, and which way.', ['Press Shift + F3, then go to tick, level, entities, blockEntities.', 'Lower render distance until the spawner slice is gone, and reopen the chart.', 'Raise it one at a time. The number where the slice comes back is the distance in chunks.', 'Go one below that, reopen the chart and step over each chunk border. The side where it comes back is your direction.', 'If no side works, it’s diagonal.'], [['Fortress in 100 seconds', yt('5LuoaGFCoBU')], ['Pie-ray (video)', yt('Jdv0JnKp-tY')]], { rule: 'Changing render distance is fine. Using F3 + F or F3 + A to see mobs through walls is x-ray, and that’s banned.' }),
    g('fortress-sides', 0, 'Get to the open side', 'The spawners are never in the part with a roof.', ['Balcony: go the opposite way.', 'Plain stairs: go up.', 'Room with nether wart: go straight on, away from its staircase.', 'A small room with one lava block is the border. The spawners are past it.'], [['The Fortress, official video (6 min)', yt('Ts2cRIz-MOc')]]),
    g('clear-spawner', 0, 'Clear the spawner', 'More free space means more blazes each time.', ['Mine the blocks around and below the spawner.', 'Put out every fire. In one test, a single fire cut the free space from 49% to 11%.', 'Soul fire doesn’t matter, so build the edges from soul sand.'], [['Fortress guide (23 min)', yt('71ABl45UyAE')]]),
    g('wither-skeletons', 1, 'Deal with wither skeletons', 'Don’t fight them. Push them off.', ['Open side: pillar up 3 in the middle. They gather at the edge, and one hit sends them over.', 'Closed side: block the corridor at one height. They’re too tall to pass, and you aren’t.'], [['10 tips from a pro (7 min)', yt('0-nB-3Z61wQ')]]),
    g('blaze-bed', 1, 'Blaze beds', 'One or two beds clear the spawner at once. It saves about 20 seconds a run.', ['Put a hard block on top of the spawner and set the bed off above it.', 'Two beds, one on each side, clear almost everything.', 'TNT works too, and leaves no fire to put out.', 'Rebuild a small platform so blazes don’t float away.'], [['Fortress guide, from the setups on', yt('71ABl45UyAE')], ['Blaze bed (wiki)', wiki('Blaze_bed')]]),
    g('pre-craft', 1, 'Craft while you wait', 'The time between blazes is free time.', ['Make beds, eyes, a boat and glowstone while the spawner recharges.', 'Put everything in the slot you’ll want it in for the End.', 'If you have 20 obsidian, build your exit portal here too.'], [['Pre-crafting (video)', yt('5L4tzKCIb78')]]),
    g('spawnerless', 1, 'Kill stray blazes', 'Blazes also spawn away from the spawner. Each one you kill on the way is a rod you don’t wait for.', ['Drop render distance to 5. Mobs then spawn closer to you.', 'Kill strays on your way to the spawner, or while it recharges.', 'It works best in soul sand valleys, basalt and warped forests.', 'You also get more wither skeletons, so keep your health up.'], [['The Fortress, official video', yt('Ts2cRIz-MOc')]]),
  ];
  const BLIND = [
    g('blind-spot', 0, 'Leave from a good spot', 'Aim for the ring the strongholds are in.', ['The nearest strongholds are 1,280 to 2,816 blocks from 0, 0. In the Nether that’s 160 to 352.', 'Aim for the middle of that range.', 'Build your first portal at Y 48 or higher, and Ranked puts it on the surface.'], [['Stronghold travel (wiki)', wiki('Stronghold_travel')]]),
    g('measure-eyes', 0, 'Measure eyes carefully', 'A sloppy throw can cost minutes.', ['Stand still for a full second, not on soul sand, with hitboxes off.', 'Set field of view to 30 and line up exactly before pressing F3 + C.', 'Move sideways as Ninjabrain Bot suggests and measure a second eye. The second one never breaks in Ranked.', 'Don’t hold a movement key when you leave a boat.'], [['Ninjabrain Bot (3 min)', yt('XmikooWmIAM')]]),
    g('second-portal', 0, 'Go back through the Nether', 'With 20 obsidian, this is almost always the fastest way.', ['Measure, go back in, and travel to the coordinates Ninjabrain Bot gives for the Nether.', 'Build the second portal at about Y 35 to 45. Low, unlike the first one.', 'Too high and you come out on the surface. Too low and you may land in a cave.', 'Digging down from above? Dig at 3 to 5 in the chunk, but not exactly 4, 4, where the stairwell is.'], [['Stronghold travel (wiki)', wiki('Stronghold_travel')]]),
    g('open-terrain', 1, 'Travel through open terrain', 'Digging through the Nether is what makes a blind slow.', ['Remember where the terrain is open as you go through the Nether, and travel there on your blind.', 'Buried? Work out the way back to open terrain first, instead of digging straight on.', 'Fully buried, with gold left from the bastion? Craft gold pickaxes. They clear netherrack almost instantly.'], [['Stronghold travel (wiki)', wiki('Stronghold_travel')], ['10 tips from a pro (7 min)', yt('0-nB-3Z61wQ')]]),
    g('missing-eyes', 1, 'When to leave without 12 eyes', 'Each frame has a 1 in 10 chance of already holding an eye.', ['With 11 eyes you have enough 72% of the time.', 'With 10 it’s 34%, and with 9 only 11%.', 'One eye short is a fair gamble if you’re behind. Two short usually isn’t.'], [['The odds (wiki)', wiki('Stronghold')]]),
    g('fire-res-swap', 1, 'Drink in the portal', 'Get fire resistance without losing time.', ['Keep the potion in the slot your obsidian uses.', 'Drink it during the portal animation on your way back in.'], [['10 tips from a pro (7 min)', yt('0-nB-3Z61wQ')]]),
    g('boat-eye', 2, 'Boat eye', 'One eye instead of two, but it has to be pixel perfect.', ['Set it up with Toolscreen and practise in a creative world.', 'Get in and out of a boat first, without steering.', 'If you’re off, you can end up thousands of blocks away. Leave it until around Diamond.'], [['Setup video (draconix)', yt('l-q-_4R8_6M')], ['Boat eye setup (chapter 1)', ch(1)]]),
    g('portal-break', 2, 'Portal break', 'For strongholds very close to your first portal.', ['Under about 200 blocks away, your second portal can link back to the first.', 'Break the first portal with a bucket at the moment you go through it.'], [['Portal break (wiki)', wiki('Portal_break')]]),
  ];
  const STRONGHOLD = [
    g('read-layout', 0, 'Read the layout', 'A few facts rule out half the corridors.', ['Eyes lead to the starting staircase, not the portal room.', 'The portal room is at least 6 rooms in. After 8 or 9, try another branch.', 'Its door is always an iron grate.', 'Caves never cut into it. A perfect box in a ravine is almost certainly the portal room.'], [['The Stronghold, official video (3 min)', yt('iI8bntMXJzE')]]),
    g('preemptive', 1, 'Preemptive', 'The pie chart points at the portal room’s spawner.', ['Render distance 8, entity distance 50%, field of view 30, hitboxes and chunk borders off.', 'Open the pie chart at gameRenderer, level, entities.', 'Turn slowly from the start room. A big spike is the portal room.', 'No spike? Cross a chunk border and look again.', 'Spikes look different on every computer, so learn yours on a map.'], [['Preemptive in 3 minutes', yt('LtouvpxyDGY')], ['Preemptive guide (Mimi♯)', yt('1Kv5gbhzltc')]]),
    g('portal-room-reset', 1, 'Get ready in the portal room', 'The End is easier on full health.', ['Do a hunger reset here if you’re low.', 'Put render distance and entity distance back up, and hitboxes on.', 'Sort beds, blocks, pearls and food before you fill the last frame.'], [['Death reset setups (3 min)', yt('sDBmRd5A1Tc')]]),
  ];
  const END = [
    g('one-cycle', 0, 'One cycle', 'Kill her during a single landing.', ['One obsidian on the north or south side of the fountain, hitboxes on.', 'Wait about 70 blocks from the fountain, in line with north or south.', 'When she snaps round, run in and stand on the side her head swings to.', 'Set off a bed each time the small box in her head is over the pillow.', 'Five beds is a reliable number. Four is perfect play.'], [['One cycle in 100 seconds', yt('u9UVwwWxN_k')], ['How to One Cycle (5 min)', yt('JaVyuTyDxxs')]]),
    g('bed-timing', 0, 'Fix your bed timing', 'Most failed one cycles are timing, not setup.', ['The explosion comes from the pillow, so watch that block and nothing else.', 'Too early: little damage, and she drops too low. Too late: she bounces up or breaks the bed.', 'The first bed sets the rhythm. Get that one right.', 'Don’t spam click.', 'If she survives, stay in the fountain and hit her head. Over 50 damage while she sits makes her leave, so save your biggest hit.'], [['Never fail a one cycle again (6 min)', yt('9HpFTWRUtxw')]]),
    g('endermen', 0, 'Leave endermen alone', 'One look can end the run.', ['Look about 20° up or 20° down, never straight ahead.', 'F5 lets you watch the dragon without looking at them.', 'If one is angry, trap it in a boat. Hit the boat to push it into them.'], [['The End (chapter 6)', ch(6)]]),
    g('halfbow', 1, 'Halfbow', 'Break crystals so she lands sooner.', ['With all crystals alive, she lands on 1 roll in 13. Each one you break helps, up to 1 in 3.', 'Pillar up by the fountain and shoot the 7 or 8 easy ones quickly.', 'Then get far away. The closer you are, the more often she attacks instead of landing.'], [['Automatt halfbow (video)', yt('WLopBQtv1Aw')], ['The End Fight, official video (6 min)', yt('_d6_XF6SFBk')]]),
    g('anchors', 1, 'Use respawn anchors', 'Glowstone and crying obsidian are extra beds.', ['Place an anchor where your obsidian would go, but only charge it when you’re ready.', 'Always have a blast-proof block between you and the explosion.'], [['Never fail a one cycle again (6 min)', yt('9HpFTWRUtxw')]]),
    g('zero-cycle', 2, 'Zero cycle', 'No waiting: you kill her on the tower she flies to first. It’s one of the hardest things in speedrunning, so get your one cycle reliable before you start.', ['She goes to a diagonal tower 7 times in 8, front or back.', 'You need full health, 2 or 3 pearls, blocks and at least 5 explosives.', 'Start with the front tower that has a medium height of 88. The same setup then works on most others.', 'Go up to Y 95 and build so the pillow is where she circles.', 'Looks like it’s failing? Get off early and set up a one cycle. That can still win you the match.'], [['Beginner zero cycle guide (17 min)', yt('7UYjN8-Knzo')], ['Every setup (chapter 6)', ch(6)]]),
    g('oneshot', 2, 'Oneshot', 'Finish her with a bow when you have no beds left.', ['You need an axe, a bow, arrows and a few blocks.', 'She has to land from the south.', 'Learn the setup on a one cycle map. It works even on half a heart.'], [['Oneshot tutorial (6 min)', yt('l92j7PMAKlA')]]),
  ];

  // ---------- telling bastions apart ----------
  // Pins are percentages from the left and top of the picture, worked out from the real block positions.
  const IDENTIFY = {
    wholes: [
      ['treasure', 'Treasure', 'A big cube with smooth, flat walls, next to one tall double tower.'],
      ['bridge', 'Bridge', 'A long bridge with gold at the end. The middle is taller than both ramparts.'],
      ['housing', 'Housing', 'Two ramparts, and messy houses that stick out past one side.'],
      ['stables', 'Stables', 'Three ramparts, and a neat block below that’s exactly as wide as them.'],
    ],
    // What you can see, and what it means.
    checks: [
      ['Smooth wall with a few one-block holes', 'Treasure'],
      ['Magma cube spawner', 'Treasure'],
      ['Something taller than the triple chests', 'Bridge'],
      ['Nether wart', 'Housing'],
      ['A clean box of air cut around the triple chests', 'Housing'],
      ['Three ramparts', 'Stables'],
      ['2 blocks between the triple chests', 'Stables'],
      ['3 blocks between the triple chests', 'Housing or Bridge'],
      ['Lots of hoglins', 'Stables'],
      ['Any hoglin at all', 'Not Housing or Treasure'],
    ],
    compare: [
      { id: 'count', title: 'Count the blocks between the chests', text: 'Triple chests are always one double chest and one single chest. Two empty blocks between them is Stables. Three is Housing or Bridge.', tip: 'If you remember only one thing: two means Stables, three means it isn’t.', pics: [['chests_stables', 'Stables: 2 blocks'], ['chests_housing', 'Housing: 3 blocks']], small: [['room_stables', 'Stables, as you see it in the game'], ['room_housing', 'Housing, as you see it in the game']] },
      { id: 'height', title: 'Check your Y in the chest room', text: 'Stand on the floor by the triple chests and open F3. The block height is Y 72 in Stables, and Y 73 in Housing and Bridge.', tip: 'This works even when the chests are half buried.' },
      { id: 'inside', title: 'Look inside the triple rampart', text: 'Stables has 4 lanterns inside this rampart, and 4 gold blocks hidden in the back wall, 8 blocks below the chests. Housing has no lanterns and no gold in it. Bridge has one lantern, hanging above the gap between the chests.', tip: 'Some of the gold can be missing, so go by the lanterns.' },
      { id: 'middle', title: 'See which way the medium rampart’s chest faces', text: 'The medium rampart has a chest in a small room near the top. In Stables it’s at the far left and faces right, along the room. In Housing it’s second from the right and faces you. In Bridge it’s in the middle and faces you.', tip: 'We took the roof off here so you can see in. You’re looking from the front.', pics: [['middle_stables', 'Stables: far left, facing right'], ['middle_housing', 'Housing: right of centre, facing you'], ['middle_bridge', 'Bridge: centre, facing you']] },
      { id: 'low-chest', title: 'Look for a second chest lower down', text: 'In Stables, the medium rampart has a second chest at the bottom of the front stairs, with a lantern over it. In Housing, that spot is broken away and empty.', pics: [['low_stables', 'Stables: a chest and a lantern'], ['low_housing', 'Housing: nothing there']] },
      { id: 'ruin', title: 'Check the lowest rampart for a chest', text: 'Both have a short, ruined rampart that looks the same from far away. In Stables there’s one chest inside, by the back corner. In Housing it’s always empty, so don’t waste time on it.', pics: [['ruin_stables', 'Stables: one chest'], ['ruin_housing', 'Housing: always empty']] },
      { id: 'back', title: 'Read the back wall', text: 'In Housing, the back is one flat wall 32 blocks wide. In Stables it’s 48 wide, and the middle part is set back by 2 blocks. In Housing, the houses also stick out 18 blocks past the left side. In Stables nothing sticks out.', tip: 'Left and right here are as you see them from behind.', pics: [['back_stables', 'Stables: the middle is set back'], ['back_housing', 'Housing: flat, with houses sticking out on the left']] },
      { id: 'right-side', title: 'Look at the right-hand rampart', text: 'From the front, the right rampart in Housing always has the triple chests, so it’s always tall. If the one furthest right is short, it’s Stables.' },
    ],
    gap: {
      title: 'Stables: find the good gap', text: 'The left and right lower walls are each a good gap (10 to 12 gold blocks) or a bad gap (one chest). In Ranked, at least one is always good, so if one is bad, go to the other.',
      list: ['From the front, look right under the upper rampart. A good gap’s opening is 1 block tall and 7 wide. A bad gap’s is 2 tall and 5 wide.', 'From behind, a good gap has two slots running from top to bottom. A bad gap is broken into a grid.'],
      pics: [['gapfront_good', 'Good, from the front: 1 tall, 7 wide'], ['gapfront_bad', 'Bad, from the front: 2 tall, 5 wide'], ['gapback_good', 'Good, from behind: two long slots'], ['gapback_bad', 'Bad, from behind: a broken grid']],
    },
    // Where to put the labels on the pictures: percent from the left and top, then the text. No text means a ring.
    pins: {
      chests_stables: [[43.8, 53.4, '1'], [50, 53.4, '2']], chests_housing: [[37.5, 53.4, '1'], [43.8, 53.4, '2'], [50, 53.4, '3']],
      room_stables: [[45.7, 51.8, '1'], [50.3, 53.9, '2']], room_housing: [[41.6, 50, '1'], [45.7, 51.8, '2'], [50.3, 53.9, '3']],
      middle_stables: [[34.5, 27.1]], middle_housing: [[54.9, 30.7]], middle_bridge: [[48, 29.5]], low_stables: [[39.6, 55.7]], low_housing: [[39.6, 55.7]],
      ruin_stables: [[42, 57.1]], ruin_housing: [[42, 57.1]], back_stables: [[57, 41.5]],
    },
  };

  // Routes: [level, title, text, links]
  const ROUTES = {
    HOUSING: { text: 'The most reliable bastion. You can start from the top or the bottom.', routes: [
      [0, 'Top-down', 'Loot the triple chests, then lead the piglins down to the gold at the bottom of the right rampart. More chests, so you rarely run short of obsidian.', [['Beginner Housing', yt('Xc-xxiSdi2w')]]],
      [1, 'Manhunt', 'Start from the chest in the middle of the houses. Faster, but with fewer chests. Use it when you arrive low down or you’re behind.', [['2026 route guide (9 min)', yt('y7fG2L4FZLU')], ['Intermediate Housing', yt('ghy1xBfKoVw')]]],
      [1, 'Extra gold and chests', 'There are 5 backup gold blocks in the left lower wall. Chests in the outer houses always have a lantern nearby.', [['Backup gold', yt('cnWIEP1KIPI')]]],
      [2, 'Lava Housing', 'If lava is pouring in, one block in the right place can stop it early. Otherwise you need a special route.', [['Lava Housing', yt('C-mzDXru10E')]]]] },
    STABLES: { text: 'The hardest one, because every part can change. Find the good gap first.', routes: [
      [0, 'Gap', 'No triple chests? Start at the top of the middle stairs, run down to the good gap and trade there.', [['Beginner Stables', yt('iTgE6-2C8cU')]]],
      [1, 'Triple to gap', 'Loot the triple, take its 4 gold blocks, then lead those piglins down to the good gap. Most gold and most piglins.', [['2026 route guide', yt('TOfVGW-o_RA')], ['Intermediate Stables', yt('wZWEd-FvY4o')]]],
      [1, 'Double triple', 'Two triples side by side: trade up there with the 8 gold blocks. Quick, but nothing to spare.', [['Stables, official video (6 min)', yt('jc8156m-URU')]]],
      [2, 'Beefsalad hole', 'Piglins fall straight into the trading hole while you’re still mining. Learn the safe version first.', [['Beefsalad hole (wiki)', wiki('Beefsalad_Hole')], ['Top-level Stables', yt('okOV35NvdTU')]]]] },
    BRIDGE: { text: 'Good for beginners: all the gold is in the chalice at the end of the bridge.', routes: [
      [0, 'Take the lower bridge', 'Hoglins are on the upper bridge. Go along the lower one, build up to the chalice and mine all the gold first.', [['Beginner Bridge', yt('Nbmh9SHIYk4')]]],
      [1, 'Donkey Kong or Soog', 'Trade at the triple chests: Donkey Kong when only the left side has them, Soog or Crack Smoker for the other layouts.', [['2026 route guide (9 min)', yt('FoNy438g1GM')], ['Intermediate Bridge', yt('P77uKAjHLa8')]]],
      [1, 'Dig to a buried chalice', 'On the closed side, turn on chunk borders. The middle covers 2 chunks. From the left one, go out 2 chunks and dig straight down at 8, 8. The gold is at about Y 70.', [['10 tips from a pro (7 min)', yt('0-nB-3Z61wQ')]]],
      [2, 'TNT the chalice', 'One TNT clears almost all the gold.', [['TNT chalice', yt('4RAywMI6_dQ')], ['Top-level Bridge', yt('ouIuYllaOb4')]]]] },
    TREASURE: { text: 'Only one route to learn, but falling is easy. Look for the fortress from the top.', routes: [
      [0, 'Safe Boomer', 'Start with the 2 gold blocks on the bridge, make a gold helmet, climb one tower and trade at the top. Both towers hold gold in the same places.', [['Beginner Treasure', yt('gf4nge2Ki7A')]]],
      [1, 'Full route', 'Same path with quicker movement. Loot all the chests on the way down.', [['2026 route guide (6 min)', yt('lAHuewSOQG4')], ['Intermediate Treasure', yt('9IPQML-9eHk')]]],
      [1, 'Break the spawner', 'The magma cube spawner confuses the pie chart. Hang a pearl, take a boat down, break it and come straight back. Or leave it alone and use glowdar.', [['Mining the spawner', yt('SbkwbhYC2TQ')], ['Glowdar, official video with v_strid (2 min)', yt('wDKUpAsY9AQ')]]]] },
  };

  const RULES = {
    allowed: ['Sprinting while you crawl, and bed crawling', 'Entering and breaking a boat at the same time', 'Pearling into blocks (pearl clipping)', 'Fast looting, soul skating and oneshot', 'Ninjabrain Bot, Toolscreen and Jingle', 'Keys that resize the game window'],
    banned: ['Pressing F5 while crawling to see through walls', 'F3 + A or F3 + F to see mobs through walls', 'Pearling into a stronghold ceiling to look around', 'Any other macro during a run', 'Left or right click on a keyboard key, to click faster', 'Peaceful difficulty'],
    links: [['Ranked rules', 'https://wiki.mcsrranked.com/gameplay/rules'], ['Full rulebook (PDF)', 'https://mc.sr/rules/rules_v9.pdf']],
  };

  // stage: which split a topic belongs to. picture: a file in images/scenes.
  const S = window.SpeedGuides;
  const TOPICS = [
    { id: 'search-crafting', name: 'Search crafting', picture: 'treasure', text: 'Craft by typing 1 to 3 letters instead of hunting through the recipe book.', guides: S.SEARCH },
    { id: 'keybinds', name: 'Keybinds', picture: 'restart', text: 'What to rebind, how to do it, and what the rules allow.', guides: S.KEYBINDS },
    { id: 'packing', name: 'What to pack', picture: 'buried_treasure', text: 'How much food, wood and blocks a Ranked seed really needs.', guides: [] },
    { id: 'start', name: 'First steps', picture: 'village', text: 'Never finished a run? Do these in order.', guides: START, ordered: true, beginner: true },
    { id: 'movement', name: 'Movement', picture: 'blind', text: 'Used in every split, so it pays off everywhere.', guides: MOVE },
    { id: 'overworld', name: 'Overworld', stage: 0, picture: 'shipwreck', text: 'From spawning to your first Nether portal.', guides: OVERWORLD },
    { id: 'find-bastion', name: 'Find bastion', stage: 1, picture: 'find_bastion', text: 'From the Nether portal to the bastion.', guides: FIND },
    { id: 'bastions', name: 'Bastions', stage: 2, picture: 'housing', text: 'Which one is it, and what to do there.', guides: BASTION },
    { id: 'fortress', name: 'Fortress', stage: 3, picture: 'fortress', text: 'From the bastion to your last blaze rod.', guides: FORTRESS },
    { id: 'blind', name: 'Blind', stage: 4, picture: 'ruined_portal', text: 'From the fortress to the stronghold.', guides: BLIND },
    { id: 'stronghold', name: 'Stronghold', stage: 5, picture: 'stronghold', text: 'From the staircase to the portal room.', guides: STRONGHOLD },
    { id: 'the-end', name: 'The End', stage: 6, picture: 'end', text: 'From arriving to the dragon’s last hit.', guides: END },
  ];
  // The first guide to open for each split, by problem (losing runs there, or being slow there) and by level.
  const PICKS = [
    { safer: ['golem', 'bread', 'bread'], quicker: ['look-first', 'count-resources', 'find-ravine'] },
    { safer: ['bread', 'bread', 'bread'], quicker: ['e-ray', 'boat-crawling', 'speed-staircasing'] },
    { safer: ['trading-hole', 'search-bastion', 'search-bastion'], quicker: ['trading-hole', 'search-bastion', 'craft-training'] },
    { safer: ['clear-spawner', 'wither-skeletons', 'wither-skeletons'], quicker: ['clear-spawner', 'spawnerless', 'pearl-hanging'] },
    { safer: ['measure-eyes', 'hunger-reset', 'hunger-reset'], quicker: ['second-portal', 'open-terrain', 'open-terrain'] },
    { safer: ['read-layout', 'portal-room-reset', 'portal-room-reset'], quicker: ['read-layout', 'preemptive', 'preemptive'] },
    { safer: ['bed-timing', 'portal-room-reset', 'oneshot'], quicker: ['one-cycle', 'bed-timing', 'bed-timing'] },
  ];
  // Parts of the pages that aren't guides of their own but can be suggested and linked to.
  const PARTS = { bread: ['packing', 'How much bread to take'], wood: ['packing', 'How much wood to take'], blocks: ['packing', 'How many blocks to take'], distances: ['packing', 'How far everything is'],
    ...Object.fromEntries(S.MOMENTS.map((m) => [m.id, ['search-crafting', `Search crafts: ${m.name}`]])) };
  const LEVELS = [
    { name: 'Start here', who: 'New to speedrunning', text: 'Coal, or no finished run yet' },
    { name: 'Learn next', who: 'Getting faster', text: 'Iron and Gold' },
    { name: 'Advanced', who: 'Chasing seconds', text: 'Emerald and up' },
  ];
  const topicOf = (id) => TOPICS.find((t) => t.id === id) || TOPICS.find((t) => t.guides.some((x) => x.id === id)) || (PARTS[id] && TOPICS.find((t) => t.id === PARTS[id][0]));
  const entry = (id, level) => TOPICS.flatMap((t) => t.guides).find((x) => x.id === id) || (PARTS[id] && { id, title: PARTS[id][1], level: Math.max(1, level) });

  window.Library = { TOPICS, LEVELS, PICKS, IDENTIFY, ROUTES, RULES, CHECKED: 'December 2026', CREDIT: ch(0), topicOf, entry };
})();
