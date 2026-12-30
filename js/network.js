// How two players are linked: you played someone, who played someone, who played them.
// There is no list of every match to search, so this looks from both players at once, one lookup at a time, until the two sides meet.
(function () {
  const { h, day, icon, logo, xpBar, plural } = UI;
  const MOST = 60, AT_ONCE = 5; // lookups for one search, and how many run at the same time
  const GAP = 450; // Elo that one more step usually covers, used to guess who is closest to the other side

  // me and target: { uuid, name, elo }. fetchMatches(uuid, { before, oldest }) gives up to 100 matches of the season and costs one lookup.
  // Gives { path: [{ player, match }], steps, exact }, or { path: null }. match is the one played with the player before.
  async function search({ me, target, fetchMatches, room = MOST, onProgress = () => {}, isStale = () => false }) {
    const side = (root) => ({ root, seen: new Map([[root.uuid, { ...root, depth: 0 }]]), done: new Set(), whole: false });
    const a = side(me), b = side(target);
    let best = null, used = 0, problem = null;
    const over = () => problem || used >= room || isStale();
    const chain = (s, id) => { const out = []; for (let n = s.seen.get(id); n; n = n.parent && s.seen.get(n.parent)) out.push(n); return out; };
    function meet(id) {
      const left = chain(a, id).reverse(), right = chain(b, id), steps = left.length + right.length - 2;
      if (best && best.steps <= steps) return;
      // On the target's side each match is kept with the player further away, so it moves along by one.
      best = { steps, path: [...left.map((n) => ({ player: n, match: n.match || null })), ...right.slice(1).map((n, i) => ({ player: n, match: right[i].match }))] };
    }
    function add(s, from, matches) {
      const other = s === a ? b : a, depth = s.seen.get(from).depth + 1;
      for (const m of matches) {
        const foe = m.players.find((p) => p.uuid !== from);
        if (!foe) continue;
        const known = s.seen.get(foe.uuid);
        if (!known || known.depth > depth) s.seen.set(foe.uuid, { uuid: foe.uuid, name: foe.nickname, elo: foe.eloRate, depth, parent: from, match: { date: m.date, seed: m.seedType, winner: m.result.uuid } });
        if (other.seen.has(foe.uuid)) meet(foe.uuid);
      }
    }
    async function read(s, id, options) {
      used++;
      try { const list = await fetchMatches(id, options); add(s, id, list); if (!isStale()) onProgress(used, best && best.steps); return list; } catch (e) { problem = problem || e; return []; }
    }
    // First everyone the two players themselves met this season. With one full list a link of 2 steps is certainly the shortest, with both a link of 3.
    async function all(s, other) {
      s.done.add(s.root.uuid);
      let list = await read(s, s.root.uuid, {});
      while (list.length === 100 && !over() && !(best && (best.steps === 1 || (best.steps === 2 && other.whole)))) list = await read(s, s.root.uuid, { before: list[99].id });
      s.whole = !problem && list.length < 100;
    }
    await Promise.all([all(a, b), all(b, a)]);
    // Then the most promising players on either side. Their first matches of the season help most, because ranks were still mixed up.
    function next() {
      let pick = null, low = Infinity;
      for (const s of [a, b]) for (const n of s.seen.values()) {
        if (s.done.has(n.uuid) || (best && n.depth + 2 >= best.steps)) continue;
        const goal = (s === a ? b : a).root.elo ?? 1000, score = n.depth + Math.abs((n.elo ?? 600) - goal) / GAP + (n.elo == null ? 1 : 0);
        if (score < low) { low = score; pick = [s, n]; }
      }
      if (pick) pick[0].done.add(pick[1].uuid);
      return pick;
    }
    async function worker() { while (!over()) { const pick = next(); if (!pick) return; await read(pick[0], pick[1].uuid, { oldest: true }); } }
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    if (!best && problem) throw problem;
    return best ? { ...best, exact: best.steps === 1 || (best.steps === 2 && (a.whole || b.whole)) || (best.steps === 3 && a.whole && b.whole) } : { path: null };
  }

  // ---------- drawing ----------
  const name = (text) => h('span', { class: 'name' }, text);
  function chainOf({ path }, ctx) {
    return h('ol', { class: `chain ${path.length > 5 ? 'long' : ''}` }, path.map(({ player: p, match: m }, i) => h('li', {},
      i > 0 && h('div', { class: 'tie' }, h('span', { class: 'thumb', style: m.seed ? { 'background-image': ctx.scene(m.seed) } : null }),
        h('p', {}, h('strong', {}, m.winner == null ? 'Draw' : [name((m.winner === p.uuid ? p : path[i - 1].player).name), ' won']), h('small', {}, day(m.date)))),
      h('div', { class: 'node' }, Skin.head(p.uuid, p.name, logo(p.elo), 60), h('p', {}, h('a', { class: 'name', href: ctx.link(p.name) }, p.name), h('small', {}, p.elo == null ? 'Unranked' : [logo(p.elo), `${p.elo} Elo`]))))));
  }
  // The answer, or how the search is going. It is redrawn on its own while the search runs.
  function result(ctx) {
    const { net, season } = ctx, box = (...kids) => h('section', { class: 'glass', id: 'link', 'aria-live': 'polite' }, kids);
    if (!net) return h('div', { id: 'link', hidden: true });
    if (net.error) return box(h('h2', {}, 'Couldn’t look for a link'), h('p', {}, net.error));
    if (!net.done) return box(h('h2', {}, 'Looking for a link to ', name(net.aim)), xpBar(net.used, net.room || MOST, net.steps ? `Linked in ${plural(net.steps, 'step')}. Checking for a shorter way` : 'Reading who played who'));
    const { path, steps, exact } = net.done, to = net.target;
    if (!path) return box(h('h2', {}, 'No link found'), h('p', {}, `We checked ${plural(net.used, 'list')} of season ${season} matches and the two never met in the middle. One of them may have played very little this season.`));
    return box(h('h2', {}, name(ctx.me), ' and ', name(to.name), steps === 1 ? ' have played each other' : exact ? ` are ${steps} steps apart` : ` are linked in ${steps} steps`),
      h('p', { class: 'muted' }, steps === 1 ? `That’s a direct link in season ${season}.` : exact ? `That’s the shortest link in season ${season}.` : `A shorter link may exist in season ${season}. We stop looking after ${MOST} lookups.`),
      chainOf(net.done, ctx),
      h('ul', { class: 'links' }, h('li', {}, h('a', { class: 'btn', href: ctx.versus(to.name) }, 'Compare splits')), h('li', {}, h('a', { class: 'btn', href: ctx.link(to.name) }, 'Open their page'))));
  }
  function page(ctx) {
    const pick = (n, label) => h('a', { class: 'btn', href: ctx.to(n) }, label && h('span', { class: 'place' }, label), name(n));
    return [h('section', { class: 'glass' }, h('h2', {}, 'Player network'),
      h('p', {}, 'See how you’re linked to any player. Each step is two players who met in a ranked match this season.'),
      h('form', { class: 'search', onsubmit: (e) => { e.preventDefault(); const to = new FormData(e.currentTarget).get('aim').trim(); if (to) ctx.onAim(to); } },
        h('label', { class: 'hidden', for: 'aim' }, 'Player to reach'), h('input', { id: 'aim', name: 'aim', type: 'text', placeholder: 'Player to reach', value: ctx.aim || null, autocomplete: 'off', spellcheck: 'false', maxlength: 40, required: true }), h('button', { class: 'btn go', type: 'submit' }, 'Find the link')),
      (ctx.leaders.length > 0 || ctx.recent.length > 0) && h('p', { class: 'reach' }, ctx.leaders.map((n, i) => pick(n, `#${i + 1}`)), ctx.recent.map((n) => pick(n)))),
    result(ctx),
    h('section', { class: 'glass' }, h('details', {}, h('summary', {}, 'How this works'),
      h('p', {}, 'We read who you played this season and who they played, from both ends at once, until the two sides meet. It always uses today’s matches.'),
      h('p', {}, `One search uses up to ${MOST} lookups. Links of up to 3 steps are usually certain. For longer ones we check the most likely players first, so a shorter link can be missed.`)))];
  }

  window.Network = { search, page, result, MOST };
})();
