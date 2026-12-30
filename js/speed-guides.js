// Keybinds, search crafting and what to pack: the guides for players who already know the basics.
// Search crafts come from data/crafts.js, where every search was tested against the 1.16.1 item names.
(function () {
  const DOC = 'https://docs.google.com/document/d/1ErunmirR9PNAA537A_4i93MHi6BJOGsGxm6JQHtd27k/mobilebasic';
  const RULEBOOK = 'https://mc.sr/rules/rules_v9.pdf', SEEDS = 'https://wiki.mcsrranked.com/gameplay/seed', PRACTICE = 'https://github.com/Mescht/Searchcraft-Practice/releases/latest';
  const TOOLSCREEN = 'https://github.com/jojoe77777/Toolscreen/releases/latest';
  const g = (id, level, title, why, steps, links, more = {}) => ({ id, level, title, why, steps, links, ...more });

  const KEYBINDS = [
    g('rebind-first', 1, 'What to rebind first', 'In this order, because each one pays off sooner than the next.', [
      'All 9 hotbar slots, on keys you reach without leaving WASD.',
      'Off hand, on a side mouse button or a key by your thumb. You use it for looting, food and buckets.',
      'Open Chat. In the inventory, this key jumps to the recipe search. Put it on a side mouse button, Space or W.',
      'Home. Shift + Home selects your last search, so the next letter replaces it. The other side mouse button is a good place.',
      'Backspace, on A, E or Alt. You need it when two searches start with the same letter.',
      'F3, on a key your left hand reaches, for the pie chart and eye measuring.',
    ], [['Rebinding part of the community guide', DOC]], { note: 'Open Chat may share a key with Jump, Pick Block, Forward, Back or Strafe Right. In the game that key keeps its normal job, and with the recipe book open it starts a search.' }),
    g('rebind-rules', 1, 'What the rules allow', 'A wrong bind can get your runs rejected.', [
      'One key does one thing, and one thing sits on one key. If you move F3 to R, move R somewhere else.',
      'F3 combinations can’t go on a single key. Shift + F3 stays two presses.',
      'Only real buttons. Nothing on the scroll wheel.',
      'Left and right click can’t go on a keyboard key to click faster.',
      'One press types one letter, never a whole word, and each letter may be on one key only.',
    ], [['Rulebook, section A.10 (PDF)', RULEBOOK], ['How the community reads it', DOC]], { rule: 'The guide’s authors say Arabic, Farsi, Japanese, Korean and Chinese aren’t accepted for search crafting with rebound letters. That part isn’t written in the rulebook, so ask before you use one of them.' }),
    g('toolscreen', 1, 'Rebind keys with Toolscreen', 'Minecraft can’t move F3, Home or Backspace itself. On Windows, Toolscreen can.', [
      'Start the game and press Ctrl + I to open Toolscreen.',
      'Go to Advanced, Inputs, Keyboard, and turn on key rebinding.',
      'Open the keyboard layout and right-click the key you want to change.',
      'Choose what it types, what it types with Shift, and what it triggers. Home and Backspace must be set as triggers, not as letters.',
      'For letters you don’t have, such as ø, choose Custom and paste the letter in.',
    ], [['Toolscreen', TOOLSCREEN], ['Setup video', 'https://youtu.be/YqS-fxPx_jo'], ['Rebinding video', 'https://www.youtube.com/watch?v=LG13ljK9RPs']], { note: 'On Linux use Waywall, and on a Mac Ukelele or Karabiner Elements.' }),
    g('side-buttons', 1, 'Get side mouse buttons to work', 'In 1.16.1 they do nothing in the search box until you rebind them.', [
      'In Toolscreen, make the button trigger a key you never press, such as F13 or F14.',
      'Then choose that key in Minecraft’s controls, for example for Open Chat.',
      'Avoid keys that do something together with F3, such as P.',
    ], [['Rebinding part of the community guide', DOC]]),
    g('letter-layout', 2, 'Build your own letter layout', 'Copying someone else’s layout rarely fits your hand.', [
      'Write down the searches you’ll use most: the bastion and fortress lines.',
      'Place their letters around WASD first. Rare letters go further out.',
      'Never use the same finger twice within one search.',
      'Put 3-letter searches on neighbouring keys, so you can roll across them.',
      'With Shift, a key may type a different letter. Put searches you only ever shift-click there, such as nether bricks.',
      'Don’t put “a” and “A” in two places on the same layer. That counts as binding a letter twice.',
    ], [['Making a layout, with a full example', DOC]]),
  ];

  const SEARCH = [
    g('search-how', 1, 'How a search craft works', 'You type 1 to 3 letters, and the item is always in the same spot.', [
      'Open the recipe book with Tab, then Space. Switch on the green book, so it only shows what you can make now.',
      'Press your Open Chat key to start typing. Don’t click the search box.',
      'Type the search, click the item, take the result.',
      'For the next item, press Open Chat, then Shift + Home and the new letters. If it starts with the same letters, press Backspace instead.',
      'Other colours count too. “ow” finds your white bed because of Brown Bed.',
    ], [['Full search crafting guide', DOC], ['Practice map', PRACTICE]]),
    g('search-order', 1, 'Craft in the right order', 'The order keeps your inventory clear, which saves more time than typing faster.', [
      'Before the table: nether bricks, wool, then sticks and glowstone.',
      'Bastion: beds, golden carrots, ingots, then tools. Beds take the slot the crafting table leaves behind.',
      'Fortress: bow and respawn anchor, then beds, and gold pickaxes last because they fill your inventory.',
      'Skip what you don’t need, but keep the order.',
    ], [['Ordering part of the guide', DOC]]),
    g('craft-training', 1, 'Train crafting and sorting', 'You craft and sort in every split, so a slow second here comes back all run.', [
      'Do your most used crafts on a crafting map before you queue: tools, beds, then the fortress crafts.',
      'Sort with keys, not by dragging: point at an item and press the hotbar key where it belongs.',
      'Use the off hand to sort your hotbar: put one item there, move the other, then swap the first one back.',
      'Give beds, pearls, blocks and food the same slots every run. The sorting map drills this for the End.',
    ], [['Crafting practice map', 'https://github.com/Semperzz/Crafting-Practice-v2/releases/latest'], ['Crafting and inventory map', 'https://github.com/romuuuuu/crafingworld/releases/latest'], ['Sorting map for zero cycles', 'https://github.com/Semperzz/Zero-Sorting-Practice/releases/latest']]),
    g('search-missing', 1, 'When the item doesn’t show up', 'The recipe book has a few traps in 1.16.1.', [
      'The table only learns new recipes when you open it. Make wool and gold nuggets in your own 2×2 grid first.',
      'After crafting ingots at the table, close it and open it again before making tools or a bucket.',
      'Boats only unlock after you’ve touched water.',
      'Items in your off hand or already in the grid don’t count. Put carrots back in your inventory.',
      'Want to drop string after making wool? Click outside the book first, or you type your drop key instead.',
    ], [['Recipe unlocks in the guide', DOC]]),
  ];

  // Search crafts by moment. The order is also the order to craft in.
  const MOMENTS = [
    { id: 'search-overworld', name: 'Overworld', text: 'At your first crafting table.', items: { fns: 'Flint and steel', pick: 'Iron pickaxe', bucket: 'Bucket', axe: 'Iron or stone axe', 'ingot-ow': 'Iron ingots', bread: 'Bread', boat: 'Boat' } },
    { id: 'search-hand', name: 'In your own 2×2 grid', text: 'Between fights, without a table.', line: ['bricks', 'wool', 'stick', 'glow'], items: { bricks: 'Nether bricks', wool: 'Wool', stick: 'Sticks', glow: 'Glowstone', powder: 'Blaze powder', eye: 'Eyes of ender' } },
    { id: 'search-bastion', name: 'Bastion', text: 'At the table, before you leave.', line: ['bed', 'garrot', 'ingot', 'axe-b', 'sword'], items: { bed: 'Beds', garrot: 'Golden carrots', ingot: 'Iron ingots', 'axe-b': 'Iron or stone axe', sword: 'Iron or stone sword', ghelm: 'Golden helmet' } },
    { id: 'search-fortress', name: 'Fortress', text: 'While you wait for blazes.', line: ['bow', 'anchor', 'bed-f', 'gpick'], items: { bow: 'Bow', anchor: 'Respawn anchor', 'bed-f': 'Beds', gpick: 'Gold pickaxe', gapple: 'Golden apple', xbow: 'Crossbow' } },
  ];
  const EVERYWHERE = [[':_i', 'Iron and gold ingots'], ['+8', 'Iron and stone axe'], ['+4', 'Stone sword']];

  // ---------- packing ----------
  // One point is one half drumstick or the same amount of saturation, which is 4 exhaustion. Sprint-jumping costs 0.1 per block and 0.2 per jump
  // of about 4.3 blocks, and healing costs 6 per half heart. Sprinting stops at 3 drumsticks, so 19 of the 25 points you start with can be used.
  const COST = { block: (0.1 + 0.2 / 4.28) / 4, half: 1.5, pearl: 5 * 1.5, start: 19, blocks: 780 };
  const FOOD = [['Bread', 11], ['Steak or cooked porkchop', 20.8], ['Golden carrots', 20.4], ['Cooked mutton or salmon', 15.6], ['Cooked chicken', 13.2]];
  const need = (pearls, halves) => Math.max(0, COST.blocks * COST.block + pearls * COST.pearl + halves * COST.half - COST.start);
  const RANGES = [
    ['Spawn to village', 7], ['Spawn to desert temple or buried treasure', 5], ['Spawn to shipwreck', 4], ['Spawn to ruined portal', 3], ['Shipwreck or treasure to a magma ravine', 10], ['0, 0 in the Nether to your bastion', 14], ['Bastion to fortress', 16],
  ];
  const WOOD = [
    ['2 crafting tables', 8, 'One for the Overworld, one for the Nether'], ['Sticks for pickaxe, axe and shovel', 4, 'Makes 8, so some are left for gold pickaxes'], ['Boat', 5, 'Keep it for clutches and endermen'], ['Spare boat', 5, 'Skip it if you always get yours back'], ['5 beds', 15, 'On top of 2 beds from a village. 3 planks each'],
  ];

  window.SpeedGuides = { KEYBINDS, SEARCH, MOMENTS, EVERYWHERE, COST, FOOD, need, RANGES, WOOD, DOC, SEEDS };
})();
