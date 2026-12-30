// The header that stays on screen: the player being looked at, the tabs, and the search bar.
(function () {
  const { h, logo } = UI;
  const me = document.getElementById('me'), tabs = document.getElementById('tabs'), form = document.getElementById('top-search'), field = document.getElementById('top-name'), list = document.getElementById('suggest');
  // [page it opens, name, other pages that belong to it]. The pages inside Stats have their own row of tabs, drawn in app.js.
  const TABS = [['overview', 'Improve'], ['splits', 'Stats', ['seeds', 'bastions', 'progress']], ['matches', 'Matches'], ['goals', 'Goals'], ['versus', 'Versus'], ['network', 'Network'], ['guides', 'Guides']];

  // ---------- search ----------
  let recent = [];
  function suggest(open) {
    const typed = field.value.trim().toLowerCase(), found = open ? recent.filter((r) => r.name.toLowerCase().includes(typed)).slice(0, 6) : [];
    list.hidden = !found.length;
    list.replaceChildren(...(found.length ? [h('p', {}, 'Recent players'), ...found.map((r) => h('a', { href: r.href }, r.uuid && Skin.face(r.uuid, 24), h('span', { class: 'name' }, r.name), r.elo != null && h('small', {}, logo(r.elo), r.elo)))] : []));
  }
  field.addEventListener('focus', () => suggest(true));
  field.addEventListener('input', () => suggest(true));
  form.addEventListener('focusout', (e) => { if (!form.contains(e.relatedTarget)) suggest(false); });
  // Keeps the list open while one of its links is being pressed, because Safari doesn't focus links.
  list.addEventListener('pointerdown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  function close() { field.value = ''; suggest(false); if (form.contains(document.activeElement)) document.activeElement.blur(); }
  form.addEventListener('keydown', (e) => {
    const all = [field, ...list.querySelectorAll('a')], at = all.indexOf(document.activeElement);
    if (e.key === 'Escape') close();
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && at >= 0) { e.preventDefault(); all[(at + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus(); }
  });
  // An empty search only opens the bar, which on phones is just the magnifier.
  form.querySelector('button').addEventListener('click', (e) => { if (!field.value.trim()) { e.preventDefault(); field.focus(); } });
  // The / key goes to the search bar from anywhere on the page.
  document.addEventListener('keydown', (e) => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); field.focus(); } });

  // ---------- drawing ----------
  let shown = null;
  // player: { uuid, name, elo } or null. page: the open page. link(page) gives the address behind a tab. players: recent ones, newest first.
  function draw({ player, page, link, players }) {
    recent = players;
    const key = player ? [player.uuid, player.name, player.elo].join() : '';
    if (key !== shown) {
      shown = key; me.hidden = !player; me.parentElement.classList.toggle('has-player', !!player);
      if (player) {
        me.href = link('overview'); me.dataset.tip = player.elo == null ? 'Unranked' : `${Splits.rankLabel(player.elo)}, ${player.elo} Elo`;
        me.replaceChildren(...[Skin.face(player.uuid), h('span', { class: 'name' }, player.name), player.elo != null && logo(player.elo)].filter(Boolean));
      }
    }
    if (!tabs.firstChild) tabs.append(...TABS.map(([, name]) => h('a', {}, name)));
    TABS.forEach(([to, , inside = []], i) => {
      const a = tabs.children[i], on = page === to || inside.includes(page);
      a.href = link(to);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      // On narrow screens the row scrolls sideways, so the open tab is brought into view.
      if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = a.offsetLeft - (tabs.clientWidth - a.offsetWidth) / 2;
    });
  }

  window.Header = { draw, close };
})();
