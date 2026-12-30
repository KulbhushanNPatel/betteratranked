// Draws the Goals page, the short version on the overview, and the advancement pop-ups. The sums are in js/goals.js and js/advancements.js.
(function () {
  const { h, time, percent, plural, icon, logo, badge, xpBar, select, day } = UI;
  const { STAGES, RANKS } = Splits;
  const label = Splits.rankLabel;

  // ---------- rank goal ----------
  // ctx: { elo, goal: { elo, from }, changes, mine, theirs(elo) -> { name, sum }, onGoal(elo or null) }
  function picker(ctx) {
    const list = Goals.choices(ctx.elo);
    return list.length > 0 && h('div', { class: 'hotbar goals', role: 'group', 'aria-label': 'Pick a goal' }, list.map((elo) => h('button', { type: 'button', name: 'goal' + elo, onclick: () => ctx.onGoal(elo) }, logo(elo), h('span', {}, label(elo)), h('small', {}, `${elo - ctx.elo} Elo away`))));
  }
  function goalCard(ctx) {
    const { elo, goal } = ctx, card = (...kids) => h('section', { class: 'glass', id: 'goal' }, kids);
    if (elo == null) return card(h('h2', {}, 'Rank goal'), h('p', {}, 'Finish your placement matches first. After that you can set a goal here.'));
    if (!goal && !Goals.choices(elo).length) return card(h('h2', {}, 'Rank goal'), h('p', {}, 'Netherite is the top rank, so there’s no higher goal to set.'));
    if (!goal) return card(h('h2', {}, 'Set a rank goal'), h('p', {}, 'See how far away it is and which splits still need work.'), picker(ctx));
    if (elo >= goal.elo) return card(h('div', { class: 'goal-head' }, logo(goal.elo), h('div', {}, h('h2', {}, `You reached ${label(goal.elo)}!`), h('p', {}, `From ${goal.from} to ${elo} Elo.${Goals.choices(elo).length ? ' Ready for the next one?' : ' That’s the top rank.'}`))), picker(ctx));

    const { name, sum } = ctx.theirs(goal.elo), gaps = Goals.gaps(ctx.mine, sum), ready = gaps.filter((g) => g.enough && !g.slower && !g.failing).length, known = gaps.filter((g) => g.enough || g.failing).length, way = Goals.distance(elo, goal.elo, ctx.changes);
    const todo = (g) => (!g.enough && !g.failing ? h('span', { class: 'muted' }, 'Too few runs') : !g.slower && !g.failing ? h('strong', { class: 'good' }, 'Ready') : [g.slower > 0 && h('span', { class: 'todo' }, `${time(g.slower)} faster`), g.failing > 0 && h('span', { class: 'todo' }, `Fails from ${percent(g.mine.failRate)} to ${percent(g.theirs.failRate)}`)]);
    return card(h('div', { class: 'goal-head' }, logo(goal.elo), h('div', {}, h('h2', {}, `Goal: ${label(goal.elo)}`), h('p', {}, `That’s about ${plural(way.wins, 'more win', 'more wins')} than losses. `,
        way.matches ? `You won ${percent(way.rate)} of your last ${way.n}, so expect roughly ${way.matches} matches.` : way.rate != null ? `You won ${percent(way.rate)} of your last ${way.n}, which isn’t enough to climb yet. The table shows where to gain.` : ''))),
      xpBar(Math.max(0, elo - goal.from), goal.elo - goal.from, `${goal.elo - elo} Elo to go`),
      h('h3', { class: 'group' }, `${ready} of ${known} splits are ready for ${name}`),
      h('table', { class: 'grid' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Split'), h('th', { scope: 'col', class: 'num' }, 'You'), h('th', { scope: 'col', class: 'num' }, name), h('th', { scope: 'col' }, 'To do'))),
        h('tbody', {}, gaps.map((g) => h('tr', {}, h('th', { scope: 'row' }, h('span', { class: 'with-icon' }, icon(Art.stages[g.stage], 'slot small'), STAGES[g.stage].name)), h('td', { class: 'num' }, time(g.mine.median)), h('td', { class: 'num' }, time(g.theirs.median)), h('td', {}, todo(g)))))),
      h('p', { class: 'muted small' }, `Times are medians of runs that got through. You don’t need every split at ${name} level to get there.`),
      h('button', { type: 'button', name: 'goal-change', class: 'btn', onclick: () => ctx.onGoal(null) }, 'Change goal'));
  }

  // ---------- did it work? ----------
  const VERDICTS = {
    worked: ['It worked', 'The change is bigger than luck would normally give you.', 'good'],
    likely: ['Looks better', 'It’s going the right way, but it could still be luck. Keep going for a clearer answer.', 'good'],
    unclear: ['No clear change yet', 'The difference is small enough to be luck. Keep going, or try another fix.', ''],
    worse: ['It got worse', 'This split goes worse than before. Try a different approach, or another fix.', 'bad'],
    few: ['Too few runs here', 'You didn’t reach this split often enough to judge it. Keep going.', ''],
  };
  // ctx: { fix: result of Goals.check, eloChange (null when unknown), onStop, onAgo(n), agos: [n], link(tab) }
  function workCard(ctx) {
    const { fix } = ctx, card = (...kids) => h('section', { class: 'glass', id: 'work' }, kids);
    if (!fix) return card(h('h2', {}, 'Did it work?'), h('p', {}, 'Pick a fix on the Improve page and press “Work on this”. After 20 matches you’ll see here if it paid off.'), h('p', {}, h('a', { class: 'btn', href: ctx.link('overview') }, 'Pick a fix')));
    const early = fix.verdict === 'early', [title, text, tone] = VERDICTS[fix.verdict] || [], rate = (m) => (m.visits ? m.fails / m.visits : null), median = (m) => Splits.quantile([...m.times].sort((a, b) => a - b), 0.5);
    const what = fix.kind === 'forfeit' ? 'Matches you gave up' : `Runs that ended in ${fix.stage === 6 ? 'the End' : 'this split'}`;
    // Coloured only when the answer is clear, so a small difference doesn't look like news.
    const change = (a, b, show, enough) => (a == null || b == null || !enough ? h('span', { class: 'muted' }, 'Too few yet') : show(b) === show(a) ? 'Same' : h('span', { class: (b < a ? 'good' : 'bad') === tone ? tone : null }, b < a ? 'Better' : 'Worse'));
    const row = (name, a, b, show, na, nb, n) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', { class: 'num' }, show(a), h('small', {}, na)), h('td', { class: 'num' }, show(b), h('small', {}, nb)), h('td', {}, change(a, b, show, n >= 3)));
    return card(h('p', { class: 'eyebrow' }, 'Working on'), h('h2', {}, fix.name),
      early ? xpBar(fix.played, Goals.AIM, `${fix.played} of ${Goals.AIM} matches played`) : [h('p', { class: `verdict ${tone}` }, title), h('p', {}, text), h('p', { class: 'muted small' }, `Judged on ${fix.judged} matches since you started. Updates again in ${plural(Goals.AIM - (fix.played % Goals.AIM), 'match', 'matches')}.`)],
      h('table', { class: 'grid work' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'hidden' }, 'What')), h('th', { scope: 'col', class: 'num' }, 'Before'), h('th', { scope: 'col', class: 'num' }, 'Since'), h('th', { scope: 'col' }, 'Change'))),
        h('tbody', {}, row(what, rate(fix.before), rate(fix.after), percent, `${fix.before.fails} of ${fix.before.visits}`, `${fix.after.fails} of ${fix.after.visits}`, fix.after.visits),
          fix.kind !== 'forfeit' && row('Time when you get through', median(fix.before), median(fix.after), time, plural(fix.before.times.length, 'run'), plural(fix.after.times.length, 'run'), fix.after.times.length))),
      fix.listed > 0 && ctx.eloChange != null && h('p', {}, `Your Elo ${ctx.eloChange > 0 ? 'went up by ' + ctx.eloChange : ctx.eloChange < 0 ? 'went down by ' + -ctx.eloChange : 'didn’t change'} in that time. Elo depends on every split, so it says less about this one fix.`),
      h('div', { class: 'work-foot' }, ctx.agos.length > 1 && (() => { const s = select('I started this', fix.ago || 0, ctx.agos.map((n) => [n, n ? `${n} matches ago` : 'When I pressed the button']), (v) => ctx.onAgo(Number(v))); s.querySelector('select').name = 'ago'; return s; })(),
        h('button', { type: 'button', name: 'stop', class: 'btn', onclick: ctx.onStop }, early ? 'Stop tracking' : 'Finish this one')),
      h('details', {}, h('summary', {}, 'How this is worked out'),
        h('p', {}, `We compare your matches before and after you started, on ${fix.kind === 'forfeit' ? 'how many you gave up' : fix.focus === 'quicker' ? 'how long this split takes you' : 'how many runs end in this split'}.`),
        h('p', {}, 'You probably picked this split because it was going badly, and bad spells often end by themselves. So your old numbers are first moved a bit towards what’s normal for your rank.'),
        h('p', {}, 'Luck is never fully gone. When nothing really changed, a check still says “It worked” about 1 time in 8. Real progress is easier to see after 40 matches than after 20.')));
  }
  // done: [{ name, verdict, at, played }], newest first
  const finished = (done) => done.length > 0 && h('section', { class: 'glass' }, h('h2', {}, 'Finished fixes'), h('table', { class: 'grid' }, h('tbody', {}, done.map((d) => h('tr', {}, h('th', { scope: 'row' }, d.name), h('td', {}, h('span', { class: VERDICTS[d.verdict][2] }, VERDICTS[d.verdict][0])), h('td', { class: 'num muted' }, day(d.at / 1000)))))));

  // ---------- advancements ----------
  const picture = (i) => (i.logo != null ? logo(i.logo) : i.grade ? badge(i.grade) : i.stage != null ? icon(Art.stages[i.stage]) : h('span', { class: 'slot number', 'aria-hidden': 'true' }, i.text));
  const rare = (id) => { const r = Advancements.rarity(id); return r && h('p', { class: `rarity r-${r.level}` }, r.name, h('span', {}, r.text)); };
  // The rarest one the player has, for the top of the card. Things that go wrong don't count as a trophy.
  const rarest = (all, earned) => all.filter((a) => earned[a.id] && !a.oops).map((a) => ({ a, r: Advancements.rarity(a.id) })).filter((x) => x.r && x.r.level > 0).sort((x, y) => y.r.level - x.r.level || x.r.share - y.r.share)[0];
  function advancementsCard({ data, earned }) {
    const all = Advancements.ADVANCEMENTS.flatMap((g) => g.list), best = rarest(all, earned), have = all.filter((a) => earned[a.id]).length;
    return h('section', { class: 'glass', id: 'advancements' }, h('h2', {}, 'Advancements'), xpBar(have, all.length, `${have} of ${all.length} earned`),
      best && h('div', { class: 'rarest' }, picture(best.a.icon), h('div', {}, h('p', { class: 'muted small' }, 'Your rarest'), h('strong', {}, best.a.name), rare(best.a.id))),
      Advancements.ADVANCEMENTS.map(({ group, list }) => h('details', { class: `feat-group ${list[0].oops ? 'oops' : ''}`, open: innerWidth > 640 }, h('summary', {}, group, h('span', {}, `${list.filter((a) => earned[a.id]).length} of ${list.length}`)), list[0].oops && h('p', {}, 'Nobody’s perfect. These are for when it goes wrong.'), h('ul', { class: 'feats' }, list.map((a) => {
        const got = !!earned[a.id], now = got ? null : a.now(data);
        return h('li', { class: got ? 'got' : null }, picture(a.icon), h('div', {}, h('strong', {}, a.name, got && h('span', { class: 'tick' }, '✓', h('span', { class: 'hidden' }, ' Earned'))), h('p', {}, a.text), rare(a.id),
          now && now.goal > 1 && h('div', { class: 'feat-bar', role: 'progressbar', 'aria-label': a.name, 'aria-valuemin': 0, 'aria-valuemax': now.goal, 'aria-valuenow': now.value }, h('span', { style: { width: (now.value / now.goal) * 100 + '%' } })), now && now.goal > 1 && h('p', { class: 'muted small' }, `${now.value} of ${now.goal}`), now && now.note && h('p', { class: 'muted small' }, now.note)));
      })))),
      window.MCSR_RARITY && h('details', {}, h('summary', {}, 'Where the rarity comes from'),
        h('p', {}, `“Of players” comes from the profiles of ${MCSR_RARITY.counts.players} active players from every rank, weighted by how many players each rank really has. They’re estimates, so a few percent either way is normal.`),
        h('p', {}, `“1 in … matches” comes from ${MCSR_RARITY.counts.matches} sampled matches. It’s how often it happens to one player in one match, so if you play a lot, you’ll get most of these sooner or later.`),
        h('p', {}, 'S and A grades are set by definition: the top 10% and top 30% of a rank. A few advancements show nothing, because they can’t be measured yet.')),
      h('p', { class: 'muted small' }, 'Goals, fixes and advancements are saved in this browser, and in your account if you sign in.'));
  }

  // On the overview: the goal and the fix being worked on, or the goals to pick from.
  function strip({ elo, goal, fix, link, onGoal }) {
    const open = !goal && elo != null && Goals.choices(elo).length > 0;
    if (!goal && !fix && !open) return null;
    return h('section', { class: 'glass goal-strip' },
      open && h('div', { class: 'pick-goal' }, h('h2', {}, 'What rank are you going for?'), h('p', {}, 'Pick one to see what each split still needs.'), picker({ elo, onGoal })),
      goal && h('div', {}, h('h3', {}, elo >= goal.elo ? `You reached ${label(goal.elo)}!` : `Goal: ${label(goal.elo)}`), xpBar(Math.max(0, Math.min(elo, goal.elo) - goal.from), goal.elo - goal.from, elo >= goal.elo ? 'Set the next one' : `${goal.elo - elo} Elo to go`)),
      fix && h('div', {}, h('h3', {}, fix.name), fix.verdict === 'early' ? xpBar(fix.played, Goals.AIM, `${fix.played} of ${Goals.AIM} matches`) : h('p', { class: `verdict ${VERDICTS[fix.verdict][2]}` }, VERDICTS[fix.verdict][0])),
      h('a', { class: 'btn', href: link('goals') }, 'Open Goals'));
  }

  // ---------- pop-ups ----------
  // Shown one after another in the corner, like the game's own. Screen readers hear them through the live region.
  const corner = document.getElementById('toasts'), queue = [];
  let showing = false;
  function next() {
    const a = queue.shift(); if (!a) { showing = false; return; }
    showing = true;
    const box = h('div', { class: `toast ${a.oops ? 'oops' : ''}` }, picture(a.icon), h('div', {}, h('p', { class: 'eyebrow' }, a.oops ? 'Oops! Advancement made!' : 'Advancement made!'), h('strong', {}, a.name), h('p', { class: 'small' }, h('span', { class: 'name' }, a.player), ` · ${a.text}`), a.id && rare(a.id)));
    corner.replaceChildren(box);
    setTimeout(() => { box.remove(); next(); }, 6000);
  }
  function celebrate(list, player) {
    queue.push(...list.slice(0, 3).map((a) => ({ ...a, player })));
    if (list.length > 3) queue.push({ player, icon: { text: '+' + (list.length - 3) }, name: `${list.length - 3} more earned`, text: 'See them all under Goals' });
    if (!showing) next();
  }

  window.GoalPages = { goalCard, workCard, finished, advancementsCard, strip, celebrate };
})();
