// The Credits page: whose work the site uses, and what for.
(function () {
  const { h } = UI, yt = (id) => `https://www.youtube.com/watch?v=${id}`;
  // [who, what for, link]
  const CREDITS = [
    ['Data and ranks', 'find_bastion', [
      ['MCSR Ranked', 'All match data comes from its public API. The rank logos are its own.', 'https://mcsrranked.com/'],
      ['mcsrdash.com', 'The idea for the player network. Ours searches in its own way.', 'https://mcsrdash.com/'],
      ['MCSR Ranked Wiki', 'The seed filters, the rules and what Ranked changes about luck.', 'https://wiki.mcsrranked.com/'],
    ]],
    ['Guides', 'stronghold', [
      ['Couriway and co-authors', 'Ultimate Minecraft Speedrun Guide: the beginner path, setup and blocks for each route.', 'https://metafy.gg/guides/view/ultimate-minecraft-speedrun-guide-cIzfjeTmwOm/'],
      ['MCSR Wiki', 'Techniques, bastion routing, practice tools and most route videos.', 'https://mcsr.miraheze.org/wiki/Main_Page'],
      ['Calisthenicuber', 'Movement and blind travel.', yt('BvNihmsvKWQ')],
      ['meebie', 'Telling the bastions apart, and finding the stronghold room.', yt('74Kyp-r5_-8')],
      ['k4yfour', 'Boat crawling, blind travel, Ninjabrain Bot and one cycles.', yt('G2AeBEDznUw')],
      ['HiTrippy', 'Pearl hanging and safer one cycles.', yt('XQRFlZV3EN4')],
      ['v_strid', 'Glowdar, in the official video.', yt('wDKUpAsY9AQ')],
      ['no_watergate and Dorioto', 'Learning glowdar and binding keys for it.', yt('BYdooYIspTQ')],
      ['doogile', 'Zero cycles, with the MCSR Wiki.', yt('CSdkCmZ69RI')],
      ['Players on the MCSR Ranked Discord', 'Told us which advice was wrong, and what to say instead.'],
    ]],
    ['Search crafts', 'village', [
      ['darvz, rysel, trawa, amartema, astrid and Springy', 'The search craft sheets for each language. Each guide links to its own sheet.'],
    ]],
    ['Tools we send people to', 'fortress', [
      ['Ninjabrain Bot', 'Stronghold calculator by Ninjabrain.', 'https://github.com/Ninjabrain1/Ninjabrain-Bot'],
      ['MCSR Practice Map', 'By Dibedy.', 'https://github.com/Dibedy/The-MCSR-Practice-Map'],
      ['MiniPracticeKit', 'By Knawk.', 'https://github.com/Knawk/mc-MiniPracticeKit'],
      ['Searchcraft Practice', 'By Mescht.', 'https://github.com/Mescht/Searchcraft-Practice'],
      ['Toolscreen', 'By jojoe77777.', 'https://github.com/jojoe77777/Toolscreen'],
    ]],
    ['Player skins', 'blind', [
      ['Mojang', 'The skins themselves, worn by their players.', 'https://www.minecraft.net/'],
      ['PlayerDB', 'Finds a player’s skin when Mojang doesn’t answer us.', 'https://playerdb.co/'],
      ['MC-Heads', 'The backup when neither answers.', 'https://mc-heads.net/'],
    ]],
    ['Pictures and font', 'village', [
      ['Rexel Bartolome', 'The desert temple painting.'],
      ['Minecraft Wiki', 'The bastion pictures on the Bastions page.', 'https://minecraft.wiki/w/Bastion_Remnant'],
      ['Mojang', 'Minecraft itself. We rendered the scenes and guide pictures from real 1.16.1 worlds with the game’s own textures.', 'https://www.minecraft.net/'],
      ['Sarah Cadigan-Fried', 'Jersey 10, the pixel font.', 'https://fonts.google.com/specimen/Jersey+10'],
      ['Unknown artist', 'The village picture on the seed cards. We’re still looking for who made it.'],
    ]],
  ];
  const page = () => [
    h('section', { class: 'glass credits-top' }, h('img', { src: 'images/logo/logo.png', alt: '', width: 755, height: 283 }), h('div', {}, h('h1', {}, 'Credits'), h('p', { class: 'maker' }, 'Made by ', h('a', { class: 'name', href: '#/player/DevilsDisgu1se/overview' }, 'DevilsDisgu1se')), h('p', {}, 'BetterAtRanked is fan-made and stands on other people’s work. Here’s whose.'))),
    ...CREDITS.map(([title, scene, list]) => h('section', { class: 'glass credits' }, h('div', { class: 'credits-art', style: { 'background-image': `url("${new URL(`images/scenes/${scene}.webp`, document.baseURI).href}")` } }, h('h2', {}, title)),
      h('ul', {}, list.map(([who, what, href]) => h('li', {}, href ? h('a', { href, target: '_blank', rel: 'noopener' }, who) : h('strong', {}, who), h('p', {}, what)))))),
    h('section', { class: 'glass' }, h('h2', {}, 'Not official'), h('p', {}, 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft, and not affiliated with MCSR Ranked.')),
  ];
  window.Credits = { page };
})();
