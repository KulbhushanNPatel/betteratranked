// The header that stays on screen: the player being looked at, and a row of menus that open like an inventory.
// On narrow screens the whole menu folds into one button.
(function () {
  const { h, icon, logo } = UI, { stages, items } = Art;
  const bar = document.querySelector('.bar'), nav = document.getElementById('menu'), groups = document.getElementById('groups'), me = document.getElementById('me');
  const opener = document.getElementById('menu-open'), recentBox = document.getElementById('find-recent');
  const wide = matchMedia('(min-width: 1160px)');

  // [menu, [[page, place on that page, icon, name, what it's for]]]
  const PLAYER = [
    ['Overview', [
      ['overview', 'one-thing', items.star, 'The one thing', 'What to fix first'],
      ['overview', 'grade', items.grade, 'Performance grade', 'D to S, against your own rank'],
      ['overview', 'potential', items.clock, 'Potential', 'Your best possible time'],
      ['overview', 'overworlds', stages[0], 'Overworlds', 'How each seed goes for you'],
      ['overview', 'elo', items.bars, 'Elo chart', 'Your last 100 matches'],
    ]],
    ['Splits', [
      ['splits', '', stages[4], 'Splits', 'Your times against any rank'],
      ['seeds', '', stages[0], 'Seeds', 'Win rate and Nether enter by seed'],
      ['bastions', '', stages[2], 'Bastions', 'Your times in all four types'],
    ]],
    ['Matches', [
      ['matches', '', items.sword, 'Matches', 'Where you lost time in each one'],
      ['progress', '', items.bottle, 'Progress', 'Trends and past seasons'],
    ]],
    ['Goals', [
      ['goals', 'goal', items.target, 'Rank goal', 'What each split still needs'],
      ['goals', 'work', items.torch, 'Did it work?', 'See if a fix paid off'],
      ['goals', 'advancements', items.diamond, 'Advancements', 'Every one, fails included'],
    ]],
    ['Players', [
      ['versus', '', items.swords, 'Versus', 'Compare splits with anyone'],
      ['network', '', items.chain, 'Network', 'How you’re linked to any player'],
    ]],
    ['Guides', [
      ['guides', '', items.book, 'Picked for you', 'Guides for your rank and fixes'],
      ['all-guides', '', items.shelf, 'All guides', 'Every split, from the start'],
    ]],
  ];

  document.querySelector('#find .hot').append(h('img', { src: items.lens, alt: '', width: 24, height: 24 }));

  // ---------- opening and closing ----------
  const drops = () => [...nav.querySelectorAll('.drop')], buttonOf = (drop) => drop.querySelector('.hot');
  function set(drop, open) {
    drop.classList.toggle('open', open); buttonOf(drop).setAttribute('aria-expanded', String(open));
    const panel = drop.querySelector('.panel'); panel.style.left = '';
    // Keeps the panel inside the window when its menu is near the right edge.
    if (open && wide.matches) { const over = panel.getBoundingClientRect().right + 12 - document.documentElement.clientWidth; if (over > 0) panel.style.left = -over + 'px'; }
  }
  const closeAll = (except) => drops().forEach((d) => d !== except && set(d, false));
  function fold(open) {
    bar.classList.toggle('unfolded', open); opener.setAttribute('aria-expanded', String(open)); opener.textContent = open ? 'Close' : 'Menu';
    document.documentElement.classList.toggle('no-scroll', open);
    closeAll();
    // Starts with the menu of the page you're on.
    if (open) { const here = groups.querySelector('.hot[aria-current]'); if (here) set(here.closest('.drop'), true); }
  }
  const close = () => { closeAll(); if (bar.classList.contains('unfolded')) fold(false); };

  opener.addEventListener('click', () => fold(!bar.classList.contains('unfolded')));
  nav.addEventListener('click', (e) => {
    const button = e.target.closest('.hot');
    if (button && button.tagName === 'BUTTON') {
      const drop = button.closest('.drop'), open = !drop.classList.contains('open');
      closeAll(drop); set(drop, open);
      if (open && drop.id === 'find') document.getElementById('top-name').focus();
    } else if (e.target.closest('a')) {
      const drop = e.target.closest('.drop'), folded = !wide.matches;
      close(); if (folded) opener.focus({ preventScroll: true }); else if (drop) buttonOf(drop).focus({ preventScroll: true });
    }
  });
  // With one menu open, moving along the row opens the next one, like a menu bar.
  nav.addEventListener('pointerover', (e) => {
    const button = wide.matches && e.pointerType === 'mouse' && e.target.closest('button.hot'), open = drops().find((d) => d.classList.contains('open'));
    if (!button || !open || open.id === 'find' || button.closest('.drop') === open || button.closest('#find')) return;
    closeAll(); set(button.closest('.drop'), true);
  });
  document.addEventListener('pointerdown', (e) => { if (!bar.contains(e.target)) close(); });
  nav.addEventListener('focusout', (e) => { if (wide.matches && e.relatedTarget && !nav.contains(e.relatedTarget)) closeAll(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = drops().find((d) => d.classList.contains('open'));
    if (bar.classList.contains('unfolded')) { fold(false); opener.focus(); } else if (open) { set(open, false); buttonOf(open).focus(); }
  });
  wide.addEventListener('change', () => fold(false));

  // ---------- drawing ----------
  let drawn = '';
  // player: { uuid, name, elo } or null. page: the open page. link(page, place) gives an address on this player.
  function draw({ player, page, link, recent }) {
    const key = player ? [player.uuid, player.name, player.elo].join() : '';
    if (key !== drawn || !groups.firstChild) {
      drawn = key; me.hidden = !player; bar.classList.toggle('has-player', !!player);
      if (player) {
        me.href = link('overview'); me.dataset.tip = player.elo == null ? 'Unranked' : `${Splits.rankLabel(player.elo)}, ${player.elo} Elo`;
        me.replaceChildren(...[Skin.face(player.uuid), h('span', { class: 'me-name' }, player.name), player.elo != null && logo(player.elo)].filter(Boolean));
      }
      groups.replaceChildren(...(player ? PLAYER.map(([name, list], i) => h('div', { class: 'drop' },
        h('button', { type: 'button', class: 'hot', 'aria-expanded': 'false', 'aria-controls': 'panel' + i, 'data-pages': list.map((x) => x[0]).join(' ') }, name),
        h('div', { class: 'panel', id: 'panel' + i }, h('ul', {}, list.map(([to, place, art, title, text]) => h('li', {}, h('a', { class: 'item', 'data-page': place ? null : to }, icon(art), h('span', {}, h('strong', {}, title), h('small', {}, text)))))))))
        : [h('a', { class: 'hot', href: '#/guides', 'data-pages': 'all-guides' }, 'Guides')]));
    }
    // Addresses can change without a new player, for example when someone picked an opponent.
    if (player) PLAYER.forEach(([, list], i) => list.forEach(([to, place], n) => { document.getElementById('panel' + i).querySelectorAll('.item')[n].href = to === 'all-guides' ? '#/guides' : link(to, place); }));
    groups.querySelectorAll('.hot').forEach((b) => { if (b.dataset.pages.split(' ').includes(page)) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    groups.querySelectorAll('.item').forEach((a) => { if (a.dataset.page === page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    recentBox.replaceChildren(...(recent.length ? [h('p', {}, 'Recent'), h('ul', {}, recent.map(([name, href]) => h('li', {}, h('a', { href }, name))))] : []));
  }

  window.Menu = { draw, close };
})();
