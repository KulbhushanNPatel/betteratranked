// What to actually do about each split. Seed and game rules come from the official wiki
// (wiki.mcsrranked.com/gameplay/seed and /rng), techniques from the community MCSR Wiki and the videos in js/library.js.
// Tips from strong players on the MCSR Ranked Discord: counting resources, finding the ravine early, not boating off without a direction,
// render distance 20 for kelp, crafting and sorting practice, and planning the way to the fortress.
//
// Rules for a tip: it says something the player can do differently in the next match, it has a source, and they have the items for it at that
// point of the run (no pearls before the bastion). There is no fixed number of tips: one good one is better than three with padding.
(function () {
  const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
  const wiki = (page) => `https://mcsr.miraheze.org/wiki/${page}`;
  const map = (repo) => `https://github.com/${repo}/releases/latest`;
  const RULES = 'https://wiki.mcsrranked.com/gameplay/seed';
  const CRAFTING = ['Crafting practice map', map('Semperzz/Crafting-Practice-v2')], SORTING = ['Sorting practice map', map('Semperzz/Zero-Sorting-Practice')], PORTAL = ['Portal practice map', map('Mescht/Portal-Practice')];
  const KELP = 'Find the ravine early: hitboxes on (F3 + B), entity distance 500%, render distance about 20, and look for floating kelp. Kelp further away only shows up when those chunks are loaded.';
  const BOAT = 'Look around while you’re still looting and mining wood. Only get in the boat once you know where you’re going.';
  const ROUTE = 'Pick your route by the ramparts you see, and by where the fortress is if you already know that.';
  const TERRAIN = ['Remember where the Nether is open as you go through it, and travel there on your blind.', 'Buried? Work out the way back to open terrain first, instead of digging straight on.', 'Fully buried, with gold left from the bastion? Craft gold pickaxes. They mine netherrack instantly.'];
  const COUNT ='Count pearls, obsidian and string as they drop, and leave on the trade that completes them.';
  const PIERAY = 'Use pie-ray: lower your render distance until the spawner slice disappears, then raise it. Where it comes back is how many chunks away it is.';
  const OPEN = 'Go away from balconies and up plain stairs. The spawners are never in the part with a roof.';
  const STRAYS = 'Kill stray blazes too. At render distance 5, mobs spawn closer to you.';
  const HANG = 'Hang a pearl to your exit while you wait for the last rod: drop render distance to 2 before it lands, and raise it when you want to leave.';
  const TREES ='Got TNT? One blast between two trees gives you logs and dirt.';

  // Indexed like Splits.STAGES. For each problem a heading and one to three steps:
  //   quicker: clearly slower than the next rank. sharp: close to it, so what's left is mechanics and decisions. safer: runs end here.
  //   top: one more tip, first for Emerald and then for Diamond and up, with topLinks. slow: some runs take far longer than the rest. parts: time lost before one step of the split, by the code of that step in Splits.LOG_TYPES.
  const SPLITS = [
    {
      quicker: ['Stop wandering in the Overworld', ['Press F5 as you spawn and note trees, water and lava. Pick your portal spot before you loot.', 'Count as you go. 7 iron makes the pickaxe, bucket and flint and steel, and about 10 logs last the whole run. Leave when you have them.', 'Learn one portal until you can build it without thinking: the lava pool first, then the L shape in a magma ravine.']],
      sharp: ['Your Overworld is down to mechanics', ['Count your iron and logs before you open the table, then craft everything in one go.', 'Train crafting speed and fast looting on a map. Both come back in every split.', TREES]],
      safer: ['Save your slow starts', ['Press F5 as you spawn and look around once: the structure, trees, water and lava.', 'Only reset a run that’s really stuck. After a reset you win about {reset} of matches, even if your opponent hasn’t reached the bastion.']],
      parts: {
        14: ['Get your tools faster', ['Count before you craft: 7 iron and about 10 logs is all you need. Stop looting when you have them.', 'Use fast looting and search crafting, and train both on a practice map.', TREES]],
        15: ['Know where your lava is', ['Note every lava pool you see while you loot. Three are always near a village or temple.', KELP, BOAT]],
        0: ['Build your portal faster', ['Learn the 2×1 magma portal once the L shape is easy. It fits more ravines.', 'Light it with wood instead of looking for flint: planks in front, lava beside them, difficulty on Hard while you wait.']],
      },
      links: [CRAFTING, PORTAL, ['Magma portals (13 min)', yt('FD798osoq0o')], ['Portals (official video)', yt('WEfSS2JTR80')]],
    },
    {
      quicker: ['Go straight to the bastion', ['Use E-ray: field of view 30, entity distance 500%, and turn slowly. The first number after “E:” jumps to about 35 to 70 when you face the bastion.', 'No jump? Head for 0, 0. The bastion is always within 14 chunks of it.', 'Stay high, but not too high. Most routes start from the ramparts, and you don’t know the type yet unless it’s Treasure.']],
      sharp: ['Your trip to the bastion is down to movement', ['Boat crawl through walls, so you only mine half as much.', 'Climb and cross at the same time with speed staircasing.']],
      safer: ['Stop losing runs on the way to the bastion', ['Keep eating on the way, so you arrive at the bastion with full health.', 'Fell in lava? Place your boat, get in, and step out on land.']],
      links: [['Bastion in 100 seconds', yt('M-sffdCnv-4')], ['Movement guide', yt('BvNihmsvKWQ')], ['Boat crawling (3 min)', yt('G2AeBEDznUw')]],
    },
    {
      quicker: ['Know your bastion before you land', ['Read the type on the way in: three ramparts is Stables, two apart is Bridge, and Treasure has 2 chests on each.', ROUTE, 'Bring the piglins to the gold and trade from a hole there, so you keep mining while they trade.']],
      sharp: ['Your bastions are down to decisions', [ROUTE, 'Look for the fortress while you’re still high up, and plan your way there while the piglins trade.', COUNT]],
      safer: ['Stop dying in the bastion', ['Breaking gold or a chest angers every piglin within 16 blocks of you, gold armour or not. Lead them away or step back first.', 'Angry piglins chase you for 30 seconds. Get out of sight and wait it out instead of fighting.', 'Trade from a hole with a block over your head, and throw the gold out.']],
      parts: {
        20: ['Get into the bastion faster', ['Arrive high, but not too high, so you land at the ramparts.', ROUTE, 'Use fast looting: a chest should take about a second.']],
        21: ['Start your trades earlier', ['Lead the piglins down to the gold, dig in there, and keep mining while they trade.', 'Know what you’re waiting for. Eight gold blocks always give 3 pearl trades and at least 6 obsidian.']],
        2: ['Leave the bastion sooner', ['Look for the fortress while you’re still high up, before you go down to trade.', COUNT, 'Craft in one go: beds, golden carrots, ingots, then tools. The order keeps your inventory clear.']],
      },
      links: [['Bastion practice map', map('LlamaPag/bastion')], CRAFTING, ['Bastion tips (25 min)', yt('eUydRTXQ6tQ')]],
    },
    {
      quicker: ['Get to the spawner faster', [PIERAY, OPEN, 'Put out every fire before you wait. In one test a single fire cut the free space around the spawner from 49% to 11%.']],
      sharp: ['Your fortresses are down to overlap', ['Clear the spawner with one or two beds. It saves about 20 seconds a run.', 'Craft beds, eyes and a boat while the spawner recharges. With 20 obsidian, build your exit portal there too.', HANG]],
      safer: ['Stop dying in the fortress', ['Drink fire resistance before you reach the spawner, not once you’re burning.', 'Pillar up 3 against wither skeletons and knock them off the edge. In a corridor, block it at one height: they’re too tall to pass.']],
      parts: {
        24: ['Get your first blaze rod sooner', [PIERAY, OPEN, STRAYS]],
        3: ['Get out of the fortress faster', ['Leave with 6 rods, or 7 to be safe. Clear the spawner with one or two beds, so more blazes spawn each time.', STRAYS, HANG]],
      },
      links: [['Fortress in 100 seconds', yt('5LuoaGFCoBU')], ['Blaze practice map', map('Mescht/Blaze-Practice')], ['The Fortress (official video)', yt('Ts2cRIz-MOc')]],
    },
    {
      quicker: ['Shorten your trip to the stronghold', ['Only 10 to 19 obsidian from the bastion? Leave through your home portal, the one you came in by, and keep the obsidian for the second portal.', 'Build the second portal at Y 40 or lower. Y 35 is ideal.', ...TERRAIN]],
      sharp: ['Your blind is down to terrain and clean measuring', [...TERRAIN, 'Stand still for a full second before you measure an eye, with hitboxes off and not on soul sand. A sloppy throw can cost minutes.', 'Top up your fire resistance in the portal on your way back in.', 'Stronghold under about 200 blocks away? Use a portal break.']],
      safer: ['Keep the run alive after the Nether', ['Low on health or food? Set a bed or anchor, drop into a hole and die on purpose. You come back full, with your items beside you.', 'Land falls with a boat: place it just before you hit the ground.', 'Missing an eye? With 11 you have enough 72% of the time, with 10 it’s 34%.']],
      links: [['Stronghold travel', wiki('Stronghold_travel')], ['Ninjabrain Bot (3 min)', yt('XmikooWmIAM')], ['Every hunger reset setup (3 min)', yt('sDBmRd5A1Tc')]],
    },
    {
      quicker: ['Read the stronghold instead of searching it', ['Use preemptive from the start room: render distance 8, entity distance 50%, field of view 30. Turn slowly, and a big pie chart spike is the portal room.', 'The portal room is at least 6 rooms in. After 8 or 9, try another branch.', 'Its door is always an iron grate, so skip every room without one.']],
      sharp: ['Your strongholds are down to reading spikes', ['No spike from the start room? Cross a chunk border and look again.', 'Spikes look different on every computer, so learn yours on the preemptive map.']],
      safer: ['Arrive in the portal room ready', ['Low on health or food? Do a hunger reset in the portal room.', 'Sort beds, blocks, pearls and food before you fill the last frame.']],
      links: [['Preemptive in 3 minutes', yt('LtouvpxyDGY')], ['The Stronghold (official video)', yt('iI8bntMXJzE')], ['Stronghold layouts', wiki('Stronghold')]],
    },
    {
      quicker: ['Kill the dragon in one landing', ['Stand about 70 blocks from the fountain while you wait. If you’re close, she attacks instead of landing.', 'Set off each bed when the small box in her head is over the pillow. Five beds is a reliable number.']],
      sharp: ['Tighten your one cycle', ['Stand about 70 blocks from the fountain while you wait. If you’re close, she attacks instead of landing.', 'Get the first bed exactly right. It sets the rhythm for the rest.']],
      safer: ['Stop losing finished runs in the End', ['Do a hunger reset in the portal room, so you start with full health and food.', 'Look about 20° up or down, never level, so you don’t anger endermen. Trap an angry one in a boat.', 'Always have a blast-proof block between you and the explosion.']],
      slow: ['Stand about 70 blocks from the fountain while you wait. If you’re close, she attacks instead of landing.', 'Most failed one cycles are timing. The explosion comes from the pillow, so watch only that block.', 'If she survives, stay in the fountain and hit her head. Save your biggest hit for last.'],
      top: ['Going for a zero cycle? If it looks like it’s failing, get off early and set up the one cycle. That can still win you the match.',
        'Zero cycles are the next step, so you don’t wait for her to land. They’re one of the hardest things in speedrunning, and even the best players miss them sometimes. Learn them on a map first.'],
      topLinks: [['Beginner zero cycle guide (17 min)', yt('7UYjN8-Knzo')], SORTING],
      links: [['Never fail a one cycle again (6 min)', yt('9HpFTWRUtxw')], ['One cycle practice map', map('ryguy2k4/ryguy2k4endpractice')]],
    },
  ];

  const FORFEIT = { title: 'Reset instead of giving up', links: [['When a reset is worth it', wiki('Reset_efficiency')]] };

  // facts: what Ranked promises. steps: what to do when this seed type is the one that costs a player time.
  const SEEDS = {
    VILLAGE: { facts: 'At least 7 iron, and the golem always drops 4. Three lava pools nearby, or enough obsidian in the blacksmith.', links: [['Village guide (13 min)', yt('N3EME1E431U')], ['Village routing', wiki('Village_routing')]],
      steps: ['Learn the blacksmith by its look, so you run straight to it: smooth stone slab roof in Plains, smooth stone walls in Savanna, cobblestone and iron bars in Desert.', 'Take the golem on flat ground: pillar up 3 and land critical hits. It’s 4 of the 7 iron you need.', 'Note the lava pools on your way in. Three are always nearby, unless the blacksmith has the obsidian.'] },
    SHIPWRECK: { facts: 'At least 7 iron and some food. Two magma ravines within 10 chunks for your portal.', links: [['Shipwreck guide (14 min)', yt('fwbi65U7N-Y')], ['Ocean strategies', wiki('Ocean_strategies')]],
      steps: ['Swim to the back of the ship first for iron, then the front for food. Skip the map chest.', KELP, BOAT] },
    DESERT_TEMPLE: { facts: 'At least 7 iron in the temple chests. Three lava pools nearby, and monsters never spawn inside.', links: [['Desert temple guide (16 min)', yt('NEneSUPIh4M')], ['Portals (official video)', yt('WEfSS2JTR80')]],
      steps: ['Look for one of the three lava pools before you go down, so you leave the temple in the right direction.', 'Take the pressure plate first, then the TNT.', 'Light TNT between two trees for logs and dirt, and keep a few for the bastion and the blaze spawner.'] },
    RUINED_PORTAL: { facts: 'At least 18 iron nuggets and always a way to light the portal.', links: [['Ruined portal guide (11 min)', yt('WVG146IN9M0')], ['All portal shapes (4 min)', yt('FkLYnUw39zU')]],
      steps: ['Decide at the chest: finish it with the obsidian you have, or make a bucket.', 'No iron for a pickaxe? Make a wooden one and get iron from a bastion chest.', 'A gold axe is the best find. It cuts wood about twice as fast as stone.'] },
    BURIED_TREASURE: { facts: 'At least 7 iron. Two magma ravines within 10 chunks for your portal.', links: [['Buried treasure in 150 seconds', yt('e-wTSITfJFo')], ['Mapless treasure', wiki('Mapless_buried_treasure')]],
      steps: ['Find the chest with the pie chart: render distance 5, entity distance 50%, then dig at 9, 9 in the chunk where the spike stays.', KELP, BOAT] },
  };
  const BASTIONS = {
    HOUSING: { facts: 'Two ramparts side by side. The right one always has 3 chests, the left one 0, 1 or 3.', links: [['Housing (official video)', yt('OxZkC67rops')]] },
    STABLES: { facts: 'The only bastion with three ramparts.', links: [['Stables (official video)', yt('jc8156m-URU')]] },
    TREASURE: { facts: 'Two ramparts side by side, always with 2 chests on each.', tip: 'Learn glowdar. The magma cube spawner here confuses pie-ray, and glowdar finds the fortress without breaking it. The video shows how.', links: [['Glowdar (official video with v_strid)', yt('wDKUpAsY9AQ')],['Treasure (video by Kanes)', yt('foWNjjcfRlM')]] },
    BRIDGE: { facts: 'Two ramparts set apart from each other, with 1 or 3 chests on each.', links: [['Bridge, advanced (video by Calisthenicuber)', yt('jIf98VTLOs0')]] },
  };

  window.Guides = { SPLITS, FORFEIT, SEEDS, BASTIONS, RULES };
})();
