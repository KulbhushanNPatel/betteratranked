// What to actually do about each split. Seed and game rules come from the official wiki
// (wiki.mcsrranked.com/gameplay/seed and /rng), techniques from the community MCSR Wiki.
(function () {
  const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
  const wiki = (page) => `https://mcsr.miraheze.org/wiki/${page}`;
  const RULES = 'https://wiki.mcsrranked.com/gameplay/seed';
  const MAPS = ['Practice maps', wiki('Practice_utilities')];

  // Indexed like Splits.STAGES. quicker is for players who are clearly slow there, sharp for players who already keep up with their rank.
  // All of it has a source in js/library.js, except planning the way to the fortress, which came from a Diamond player.
  const SPLITS = [
    {
      quicker: ['Know your portal before you finish looting', ['Look for your portal spot while you gather iron and food, not after.', 'Leave as soon as you have a pickaxe, a bucket, a light and food.', 'Drill portal builds until they take no thought.']],
      sharp: ['Trim your Overworld', ['Decide where your portal goes before you start looting.', 'Empty chests with fast looting instead of picking items one by one.', 'Light the portal with wood when finding flint would cost you a detour.']],
      safer: ['Stop throwing away slow starts', ['A slow Overworld is usually still winnable. Play on unless the run is truly dead.', 'Take food early so you never enter the Nether weak.', 'Settle on one opening for each seed type and stick to it.']],
      links: [['Portals (official video)', yt('WEfSS2JTR80')], ['Seed guarantees', RULES], MAPS],
    },
    {
      quicker: ['Head for the middle of the Nether', ['Your bastion is always within 14 chunks of 0, 0. If you can’t see it, go that way.', 'The ground between your portal and the bastion is checked to be open, so take the direct line.', 'Work out the bastion type as you approach, so you arrive with a route in mind.']],
      sharp: ['Cut corners on the way to the bastion', ['Boat crawl through walls, so you only mine half as much.', 'Climb and cross at the same time with speed staircasing.', 'Spend 3 spare gold on a pickaxe when a wall of netherrack is in the way.']],
      safer: ['Arrive at the bastion alive', ['Eat before you cross open ground.', 'Wear a piece of gold armour before you get near piglins.', 'Go around lava lakes unless you have a safe bridge.']],
      links: [['Bastion types and routes', wiki('Bastion_routing')], ['Seed guarantees', RULES]],
    },
    {
      quicker: ['Learn one route for each bastion', ['Tell the type from the ramparts: Stables has three, Bridge has them apart, Treasure always has two chests on each.', 'Run the same route every time and don’t improvise.', 'Eight gold blocks of trading always gives 3 pearl trades and at least 6 obsidian. Count your gold, then leave.']],
      sharp: ['Leave the bastion sooner', ['Look for the fortress while you’re still high up, before you go down to trade.', 'Plan your way to the fortress while the piglins trade.', 'Eight gold blocks always give 3 pearl trades and at least 6 obsidian. Go when you have what you need.']],
      safer: ['Stop dying in the bastion', ['Keep gold armour on. Piglins still turn on you if they see you mine gold or open a chest.', 'Break line of sight before you mine or loot.', 'Practise the opening of each route on the practice map until it feels safe.']],
      links: [MAPS, ['Bastion types and routes', wiki('Bastion_routing')]],
    },
    {
      quicker: ['Clean up your blaze fights', ['The fortress is always within 16 chunks of your bastion.', 'The spawner picks up to 4 spots each time. Fire, blocks or you standing in one cancels that blaze, so keep them clear.', 'Start planning your exit portal while you wait for the last rods.']],
      sharp: ['Shorten your fortress', ['Clear the spawner with one or two beds. It saves about 20 seconds a run.', 'Craft beds, eyes and a boat while the spawner recharges.', 'With 20 obsidian, build your exit portal here too.']],
      safer: ['Survive the blaze spawner', ['Drink fire resistance before the spawner if you traded for it.', 'Fight from behind cover and step out between volleys.', 'Heal up before the fight, not during it.']],
      links: [['The Fortress (official video)', yt('Ts2cRIz-MOc')], MAPS],
    },
    {
      quicker: ['Leave the Nether from a better spot', ['The nearest strongholds are 1,280 to 2,816 blocks out. That is 160 to 352 blocks in the Nether, so aim for the middle of that band.', 'Build the portal at Y 48 or higher. Your first one then opens on the surface.', 'With 20 obsidian, travel back through the Nether to the stronghold. It is almost always faster.']],
      sharp: ['Shorten the trip to the stronghold', ['With 20 obsidian, go back through the Nether and build the second portal at about Y 35 to 45.', 'Drink fire resistance during the portal animation.', 'If the stronghold is under about 200 blocks away, use a portal break.']],
      safer: ['Keep the run alive after the Nether', ['Refill food before you leave the Nether.', 'Set a bed or anchor when you can, so one death isn’t the end.', 'Don’t give up on a far stronghold. Your opponent has the same seed.']],
      links: [['Stronghold travel', wiki('Stronghold_travel')], ['The Stronghold (official video)', yt('iI8bntMXJzE')], MAPS],
    },
    {
      quicker: ['Find the portal room first time', ['Use the pie chart: a spike in block entities points to the silverfish spawner in the portal room.', 'Follow that direction and stop checking every side room.', 'Every stronghold on a seed has the same layout, so your opponent faces the same one.']],
      sharp: ['Find the portal room sooner', ['Use preemptive from the start room: turn slowly until the pie chart spikes.', 'No spike? Cross a chunk border and look again.', 'Sort beds, blocks and pearls before you fill the last frame.']],
      safer: ['Reach the portal in good shape', ['Eat and sort your beds before you jump in.', 'Block off corridors behind you if mobs follow.', 'Check your eyes before you start filling the frame.']],
      links: [['The Stronghold (official video)', yt('iI8bntMXJzE')], ['Stronghold layouts', wiki('Stronghold')]],
    },
    {
      quicker: ['Kill the dragon in one perch', ['Get a reliable one cycle first: set up on the fountain and use beds before she can fly off.', 'Then learn zero cycles. They don’t wait for a perch, so they lose less time.', 'Do ten End fights on a practice map before you queue.']],
      sharp: ['Kill the dragon sooner', ['Break the 7 or 8 easy crystals first. Each one makes her land sooner.', 'Learn zero cycles, so you don’t have to wait for her to land.', 'Charge anchors as extra beds, with a blast-proof block in between.']],
      slow: ['Most failed one cycles are timing. The explosion comes from the pillow, so watch only that block.', 'If she survives, stay in the fountain and hit her head. Save your biggest hit for last.', 'Waiting too long for her to land? Break the easy crystals first, or learn zero cycles.'],
      safer: ['Stop losing finished runs in the End', ['Always put a block between you and the bed before it explodes.', 'Don’t look at endermen as you land.', 'Practise the setup until you can do it on low health.']],
      links: [['The End Fight (official video)', yt('_d6_XF6SFBk')], ['One cycle', wiki('One_cycle')], ['Zero cycle', wiki('Zero_cycle')], MAPS],
    },
  ];

  const FORFEIT = { title: 'Reset instead of giving up', links: [['When a reset is worth it', wiki('Reset_efficiency')]] };

  const SEEDS = {
    VILLAGE: { facts: 'At least 7 iron, and the golem always drops 4. Three lava pools nearby, or enough obsidian in the blacksmith.', links: [['Village routing', wiki('Village_routing')], ['Village seeds (short video)', yt('RaS6HO6qEow')]] },
    SHIPWRECK: { facts: 'At least 7 iron and some food. Two magma ravines within 10 chunks for your portal.', links: [['Ocean strategies', wiki('Ocean_strategies')], ['Shipwreck seeds (short video)', yt('h3s-ClG8ouE')]] },
    DESERT_TEMPLE: { facts: 'At least 7 iron in the temple chests. Three lava pools nearby, and monsters never spawn inside.', links: [['Portals (official video)', yt('WEfSS2JTR80')]] },
    RUINED_PORTAL: { facts: 'At least 18 iron nuggets and always a way to light the portal.', links: [['Ruined portal guide (video)', yt('WVG146IN9M0')]] },
    BURIED_TREASURE: { facts: 'At least 7 iron. Two magma ravines within 10 chunks for your portal.', links: [['Ocean strategies', wiki('Ocean_strategies')], ['Mapless treasure', wiki('Mapless_buried_treasure')]] },
  };
  const BASTIONS = {
    HOUSING: { facts: 'Two ramparts side by side. The right one always has 3 chests, the left one 0, 1 or 3.', links: [['Housing (official video)', yt('OxZkC67rops')]] },
    STABLES: { facts: 'The only bastion with three ramparts.', links: [['Stables (official video)', yt('jc8156m-URU')]] },
    TREASURE: { facts: 'Two ramparts side by side, always with 2 chests on each.', links: [['Treasure (video by Kanes)', yt('foWNjjcfRlM')]] },
    BRIDGE: { facts: 'Two ramparts set apart from each other, with 1 or 3 chests on each.', links: [['Bridge, advanced (video by Calisthenicuber)', yt('jIf98VTLOs0')]] },
  };

  window.Guides = { SPLITS, FORFEIT, SEEDS, BASTIONS, RULES };
})();
