(function () {
  const { STAGES, RANKS, MIN_SAMPLES } = Splits;
  const { h, time, signed, percent, title, day, ago, plural, icon, logo, badge, links, head, select, xpBar, strip, trendNote, spark, lineChart } = UI;
  const main = document.getElementById('main'), budget = document.getElementById('budget');
  const NAME = 'BetterAtRanked';

  const TABS = ['overview', 'splits', 'seeds', 'bastions', 'progress', 'goals', 'versus', 'network', 'matches', 'guides'];
  const STATS = [['splits', 'Splits'], ['seeds', 'Seeds'], ['bastions', 'Bastions'], ['progress', 'Progress']]; // the row of tabs inside Stats
  const OLD_TABS = { improve: 'splits', profile: 'progress' };
  const SEEDS = ['VILLAGE', 'SHIPWRECK', 'DESERT_TEMPLE', 'RUINED_PORTAL', 'BURIED_TREASURE'], BASTIONS = ['HOUSING', 'STABLES', 'TREASURE', 'BRIDGE'];
  // A full address, because a relative one inside a CSS variable is read from the stylesheet's folder.
  const FILES = { village: 'jpg', shipwreck: 'jpg', buried_treasure: 'jpg', ruined_portal: 'jpg', housing: 'png', stables: 'png', treasure: 'png', bridge: 'png' };
  const scene = (name) => { const n = name.toLowerCase(); return `url("${new URL(`images/${n}.${FILES[n] || 'webp'}`, document.baseURI).href}")`; };

  // ---------- rank sample ----------
  const SAMPLE = window.MCSR_SAMPLE || { rows: [], season: 0, matches: 0, players: 0 };
  const sample = SAMPLE.rows.map(([elo, seed, bastion, events, id, won, player]) => ({ player, elo, rank: Splits.rankIndex(elo), division: Splits.rankLabel(elo), seed, bastion, id, won: won === 1, lost: won === 0, runs: Splits.parseRuns(events) }));
  const matching = (rows, f) => rows.filter((r) => (!f.seed || r.seed === f.seed) && (!f.bastion || r.bastion === f.bastion));
  const rankRuns = (rank, f = {}) => matching(sample, f).filter((r) => r.rank === rank).flatMap((r) => r.runs);
  let realCache = null, gradeCache = null;
  const grades = () => (gradeCache = gradeCache || Grades.build(sample));
  function real() {
    if (realCache) return realCache;
    const pairs = new Map();
    sample.forEach((s) => pairs.set(s.id, [...(pairs.get(s.id) || []), s]));
    const sides = [...pairs.values()].filter((p) => p.length === 2).flatMap(([a, b]) => [{ ...a, foeRuns: b.runs }, { ...b, foeRuns: a.runs }]);
    realCache = { pool: (k) => sides.filter((s) => s.rank === k), odds: Coach.resetOdds(sides) };
    return realCache;
  }

  // ---------- state ----------
  let state = null, ticket = 0;
  // Reloading the page gets new matches for the first player shown, like the Refresh button.
  let reloaded = (performance.getEntriesByType('navigation')[0] || {}).type === 'reload';
  const filters = { seed: '', bastion: '', rank: null, division: null };
  const recent = () => Api.read('recent') || [];
  const remember = (name) => Api.write('recent', [name, ...recent().filter((n) => n.toLowerCase() !== name.toLowerCase())].slice(0, 8));
  const depthKey = (name) => `depth:${name.toLowerCase()}`;
  const link = (name, tab = 'overview', extra) => `#/player/${encodeURIComponent(name)}/${tab}${extra ? '/' + encodeURIComponent(extra) : ''}`;

  // ---------- routing ----------
  function route() { go(); drawHeader(); }
  function go() {
    const [, page, rawName, rawTab, rawRival] = location.hash.split('/');
    const decode = (s) => { try { return decodeURIComponent(s || ''); } catch { return ''; } };
    const name = decode(rawName), tab = OLD_TABS[rawTab] || (TABS.includes(rawTab) ? rawTab : 'overview'), rival = decode(rawRival);
    if (page !== 'account') Account.leave();
    if (page === 'account' || page === 'privacy') {
      ticket++; if (state && !state.ready) state = null;
      document.title = `${page === 'account' ? 'Your account' : 'Privacy'} | ${NAME}`;
      if (page === 'account') drawAccount(name); else main.replaceChildren(...Account.privacy());
      showBudget(); return;
    }
    if (page === 'credits') { ticket++; if (state && !state.ready) state = null; document.title = `Credits | ${NAME}`; main.replaceChildren(...Credits.page()); showBudget(); return; }
    if (page === 'guides') { ticket++; if (state && !state.ready) state = null; guidesPage(name); return; }
    if (page === 'start' && ASKS[name]) { askName(name); return; }
    if (page !== 'player' || !name) { ticket++; if (state && !state.ready) state = null; home(); return; }
    if (state && state.name.toLowerCase() === name.toLowerCase()) {
      const changed = tab === 'versus' && state.rivalName !== rival;
      if (tab === 'network' && state.aim !== rival) state.net = null;
      Object.assign(state, { tab, topic: tab === 'guides' ? rival : '', rivalName: tab === 'versus' ? rival : state.rivalName, aim: tab === 'network' ? rival : state.aim });
      if (state.ready) { if (tab === 'versus' && rival && changed) loadRival(); else show(); }
      return;
    }
    Object.assign(filters, { seed: '', bastion: '', rank: null, division: null });
    load(name, tab, { rival, force: reloaded });
  }
  const extraOf = () => (state.tab === 'versus' ? state.rivalName : state.tab === 'network' ? state.aim : '');
  function show() { render(); GuidePages.reveal(state.topic); if (state.tab === 'network' && state.aim && !state.net) findLink(); }
  // The tabs belong to the player being looked at, or else the last one. Without any player they ask for a name first.
  function drawHeader() {
    const user = state && state.user, last = recent()[0], [, page, , , ] = location.hash.split('/');
    const to = (tab) => (tab === 'guides' && !user ? '#/guides' : user ? link(state.name, tab, tab === 'versus' ? state.rivalName : tab === 'network' ? state.aim : '') : last ? link(last, tab) : `#/start/${tab}`);
    Header.draw({ player: user ? { uuid: user.uuid, name: user.nickname, elo: user.eloRate } : null, page: page === 'player' && state ? state.tab : page === 'guides' ? 'guides' : page === 'start' ? location.hash.split('/')[2] : '', link: to, players: recent().map((n) => ({ name: n, href: link(n), ...Api.known(n) })) });
  }
  // Shown when a tab is pressed before any player was looked up.
  const ASKS = { overview: 'See what to improve first', splits: 'See your times against any rank', matches: 'See where you lost time in each match', goals: 'Set a rank goal and earn advancements', versus: 'Compare yourself with another player', network: 'See how you’re linked to any player' };
  function askName(tab) {
    document.title = NAME;
    main.replaceChildren(h('section', { class: 'glass message' }, h('h1', {}, ASKS[tab]), h('p', {}, 'Type your Minecraft name to start.'), searchForm('start-name', 'Look up')));
    main.querySelector('input').focus({ preventScroll: true }); showBudget();
  }
  function drawAccount(arg) {
    if (!/^#\/account(\/|$)/.test(location.hash)) return;
    const held = document.activeElement && document.activeElement.name;
    main.replaceChildren(...Account.page(arg, recent()[0]));
    const again = held && main.querySelector(`[name="${held}"]`);
    if (again) again.focus(); else if (held && main.querySelector('.status')) main.focus();
  }
  function onSearch(e) {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get('name').trim();
    if (!name) return;
    // The tab that asked for a name opens once there is one.
    const [, page, tab] = location.hash.split('/'), to = link(name, page === 'start' ? tab : undefined);
    e.currentTarget.reset(); Header.close();
    if (location.hash === to) { state = null; route(); } else location.hash = to;
  }
  function showBudget() {
    const left = Api.remaining();
    budget.textContent = left ? `About ${left} of ${Api.LIMIT} lookups left right now.` : `Lookups are used up for ${Api.minutes(Api.waitFor(1))}.`;
  }

  // ---------- home ----------
  function searchForm(id, label) {
    return h('form', { class: 'search big', role: 'search', onsubmit: onSearch }, h('label', { class: 'hidden', for: id }, 'Minecraft username'),
      h('input', { id, name: 'name', type: 'text', placeholder: 'Minecraft username', autocomplete: 'off', spellcheck: 'false', maxlength: 40, required: true }), h('button', { class: 'btn go', type: 'submit' }, label));
  }
  function home() {
    document.title = `${NAME}: find what wins you more MCSR Ranked matches`;
    const names = recent();
    main.replaceChildren(
      h('section', { class: 'hero', style: { 'background-image': scene('desert_temple') } }, h('div', { class: 'glass hero-text' },
        h('img', { class: 'hero-logo', src: 'images/logo/logo.png', alt: NAME, width: 755, height: 283 }), h('h1', {}, 'Find the one thing that wins you more matches'),
        h('p', {}, 'Look up any MCSR Ranked player to see their splits, best seeds and what to fix first.'),
        searchForm('home-name', 'Look up'),
        names.length > 0 && h('p', { class: 'recent' }, h('span', {}, 'Recent'), names.map((n) => h('a', { href: link(n) }, n))))),
      h('section', { class: 'glass begin' }, h('div', {}, h('h2', {}, 'New to speedrunning?'), h('p', {}, 'Learn it step by step, from setting up the game to your first dragon.')), h('a', { class: 'btn go', href: '#/guides' }, 'Open the guides')),
      h('section', { class: 'glass' }, h('h2', {}, 'Typical splits by rank'),
        h('p', { class: 'muted' }, `Median times from ${SAMPLE.matches.toLocaleString()} ranked matches in season ${SAMPLE.season}.`), rankTable()));
    showBudget();
  }
  function rankTable() {
    const sums = RANKS.map((_, i) => Splits.summarise(rankRuns(i)));
    return h('div', { class: 'scroll', tabindex: 0, role: 'region', 'aria-label': 'Typical splits by rank' }, h('table', { class: 'grid' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Split'), RANKS.map((r) => h('th', { scope: 'col', class: 'num' }, logo(r.min), r.name)))),
      h('tbody', {}, STAGES.map((s, i) => h('tr', {}, h('th', { scope: 'row' }, h('span', { class: 'with-icon' }, icon(Art.stages[i], 'slot small'), s.name)),
        sums.map((sum) => h('td', { class: 'num' }, sum[i].n >= MIN_SAMPLES ? time(sum[i].median) : 'Too few')))))));
  }

  // ---------- loading ----------
  const showLoading = (done, total, label) => main.replaceChildren(h('section', { class: 'glass loading', 'aria-busy': 'true' }, xpBar(done, total, label)));

  async function load(name, tab, { season, force, rival } = {}) {
    const mine = ++ticket, stale = () => mine !== ticket;
    reloaded = false;
    state = { name, tab, ready: false, topic: tab === 'guides' ? rival || '' : '', rivalName: tab === 'versus' ? rival || '' : '', aim: tab === 'network' ? rival || '' : '' };
    if (force) Api.forgetOpponents();
    document.title = `${name} | ${NAME}`;
    showLoading(0, 1, 'Looking up player');
    try {
      let [data, past] = await Promise.all([Api.player(name, season, force), Api.seasons(name, force)]), resting = false;
      if (stale()) return;
      const newest = data.list[0] && data.list[0].season, listed = () => Object.keys(past.results).map(Number).sort((a, b) => b - a);
      // The saved list of seasons can be a day old, so a new season may be missing from it.
      if (newest && !past.results[newest]) past = await Api.seasons(name, true).catch(() => past);
      let seasons = [...new Set([newest, ...listed()])].filter(Boolean).sort((a, b) => b - a);
      // Nothing played in the current season yet: show the last season with matches instead of an empty page.
      if (!season && !newest) for (const s of seasons.slice(0, 3)) {
        const older = await Api.player(name, s, force);
        if (stale()) return;
        if (older.list.length) { data = older; season = s; resting = true; seasons = seasons.filter((x) => x <= s); break; }
      }
      if (stale()) return;
      const { user, list, t, problem } = data;
      remember(user.nickname);
      Object.assign(state, { user, list, t, seasons, resting, past: past.results, season: season || newest || seasons[0], depth: Api.read(depthKey(name)) || 50, details: new Map(), notice: problem });
      document.title = `${user.nickname} | ${NAME}`; drawHeader();
      Account.verified(user.uuid).then((yes) => { if (yes && state && state.user && state.user.uuid === user.uuid && !state.verified) { state.verified = true; if (state.ready && /^#\/player\//.test(location.hash)) render(); } });
      await loadDetails(stale, force);
    } catch (e) {
      if (stale()) return;
      state = null; drawHeader();
      if (!e.kind) console.error(e);
      main.replaceChildren(h('section', { class: 'glass message' }, h('h1', {}, e.kind === 'missing' ? 'Player not found' : e.kind === 'limit' ? 'Out of lookups for now' : 'Couldn’t load that player'),
        h('p', {}, e.kind === 'missing' ? `There is no MCSR Ranked player called “${name}”. Check the spelling, including any numbers.` : e.kind ? e.message : 'Something went wrong on this page. Try again.'),
        h('button', { class: 'btn', onclick: () => load(name, tab, { season, rival }) }, 'Try again')));
      showBudget();
    }
  }
  async function loadDetails(stale, force) {
    state.ready = false;
    const { found, problem } = await Api.details(state.list.slice(0, state.depth), (d, t) => { if (!stale()) showLoading(d, t, `Reading match ${d} of ${t}`); }, stale);
    if (stale()) return;
    Object.assign(state, { details: found, notice: problem ? `Showing ${plural(found.size, 'match', 'matches')} for now. ${problem}` : state.notice, ready: true, coach: null, grade: null, fix: 0 });
    award();
    if (state.tab === 'versus' && state.rivalName) await loadRival(force); else show();
  }
  function setDepth(n) {
    state.depth = n; state.notice = null;
    Api.write(depthKey(state.name), n);
    const mine = ++ticket;
    return loadDetails(() => mine !== ticket);
  }
  async function loadRival(force) {
    const mine = ++ticket, stale = () => mine !== ticket, name = state.rivalName;
    state.rival = null; state.rivalError = null;
    showLoading(0, 1, 'Looking up player');
    try {
      const data = await Api.player(name, state.season, force);
      const [{ found }, record] = await Promise.all([Api.details(data.list.slice(0, 50), (d, t) => { if (!stale()) showLoading(d, t, `Reading match ${d} of ${t}`); }, stale), Api.versus(state.user.uuid, data.user.uuid, state.season, force)]);
      if (stale()) return;
      state.rival = { ...data, details: found, record: record.results };
    } catch (e) {
      if (stale()) return;
      if (!e.kind) console.error(e);
      state.rivalError = e.kind === 'missing' ? `There is no MCSR Ranked player called “${name}”.` : e.message;
    }
    render();
  }

  // ---------- reading a player's matches ----------
  // One row per loaded match, newest first.
  function rowsOf({ user, list, details }) {
    return list.filter((m) => details.has(m.id)).map((m) => {
      const foe = m.players.find((p) => p.uuid !== user.uuid), rankThen = (p) => { const c = p && m.changes.find((x) => x.uuid === p.uuid); return Splits.rankIndex((c && c.eloRate) ?? (p && p.eloRate)); }, eloThen = (p) => { const c = p && m.changes.find((x) => x.uuid === p.uuid); return (c && c.eloRate) ?? null; }, events = details.get(m.id), runs = (id) => Splits.parseRuns((id && events[id]) || []);
      return { elo: eloThen(user), foeElo: eloThen(foe), rank: rankThen(user), foeRank: rankThen(foe), match: m, seed: m.seedType, bastion: m.bastionType, foe, runs: runs(user.uuid), foeRuns: runs(foe && foe.uuid), won: m.result.uuid === user.uuid, lost: m.result.uuid != null && m.result.uuid !== user.uuid };
    });
  }
  const record = (list, id) => { const wins = list.filter((m) => m.result.uuid === id).length, losses = list.filter((m) => m.result.uuid != null && m.result.uuid !== id).length; return { wins, losses, played: list.length, rate: wins + losses ? wins / (wins + losses) : null }; };
  // Times for one split, oldest first, for trends.
  const history = (rows, stage) => [...rows].reverse().flatMap((r) => r.runs.map((x) => x.splits[stage]).filter((t) => t != null));
  // The Elo to compare with. It's reset each season, so until placements are done the last one they had counts.
  const rating = () => state.user.eloRate ?? state.seasons.map((s) => ((state.past[s] || {}).last || {}).eloRate).find((e) => e != null) ?? null;
  const ownRank = () => Splits.rankIndex(rating());
  // What the Splits page compares with: one division (its place in the rank's steps), or the whole rank when division is ALL.
  const ALL = -1;
  const usualDivision = (rank) => (rank === ownRank() ? RANKS[rank].steps.filter((s) => rating() >= s).length - 1 : 0);
  function target() {
    const rank = filters.rank ?? Math.min((ownRank() ?? 0) + 1, RANKS.length - 1), division = filters.division ?? usualDivision(rank);
    const name = division === ALL ? RANKS[rank].name : Splits.rankLabel(RANKS[rank].steps[division]);
    return { rank, division, name, runs: division === ALL ? rankRuns(rank, filters) : matching(sample, filters).filter((r) => r.division === name).flatMap((r) => r.runs) };
  }

  // Per seed or bastion type: record from all listed matches, times from the ones read in full.
  function typeStats(key, stage) {
    const listKey = key === 'seed' ? 'seedType' : 'bastionType', rows = rowsOf(state), own = ownRank() ?? 0;
    const overall = record(state.list, state.user.uuid).rate ?? 0.5;
    const stats = (key === 'seed' ? SEEDS : BASTIONS).map((type) => {
      const rec = record(state.list.filter((m) => m[listKey] === type), state.user.uuid), set = rows.filter((r) => r[key] === type);
      const sum = Splits.summarise(set.flatMap((r) => r.runs)), rank = Splits.summarise(rankRuns(own, { [key]: type }))[stage], decided = rec.wins + rec.losses;
      // Win rate pulled towards the player's average when there are few matches, plus time against their own rank.
      const win = (rec.wins + 5 * overall) / (decided + 5) - overall, pace = sum[stage].n >= 3 && rank.n >= MIN_SAMPLES ? (rank.median - sum[stage].median) / 30000 : 0;
      return { type, rec, set, sum: sum[stage], rank, values: history(set, stage), score: decided >= 5 ? win * 10 + Math.max(-1.5, Math.min(1.5, pace)) : null };
    }).filter((s) => s.rec.played);
    const scored = stats.filter((s) => s.score != null).sort((a, b) => b.score - a.score);
    return { stats, best: scored[0] || null, worst: scored.length > 1 ? scored[scored.length - 1] : null };
  }

  // ---------- page frame ----------
  function render() {
    const { tab, user } = state, held = document.activeElement && document.activeElement.name;
    document.title = `${user.nickname} | ${NAME}`; main.replaceChildren(playerHead(user),
      STATS.some(([id]) => id === tab) ? h('nav', { class: 'subtabs', 'aria-label': 'Stats' }, STATS.map(([id, label]) => h('a', { href: link(state.name, id), 'aria-current': id === tab ? 'page' : null }, label))) : '',
      state.notice ? h('p', { class: 'glass warn', role: 'status' }, state.notice) : '', seasonNote(),
      ...PAGES[tab]().flat(Infinity).filter(Boolean));
    if (held) { const again = main.querySelector(`[name="${held}"]`); if (again) again.focus(); }
    showBudget();
  }
  // Says so when the page isn't about the current season. Improve has no season menu, so it also gets a way back.
  function seasonNote() {
    if (state.resting) return h('p', { class: 'glass warn', role: 'status' }, `You haven’t played a ranked match this season yet, so this is season ${state.season}.`);
    if (isNow() || state.tab !== 'overview') return '';
    return h('p', { class: 'glass warn' }, `You’re looking at season ${state.season}. `, h('button', { type: 'button', class: 'plain', onclick: () => load(state.name, state.tab) }, `Back to season ${state.seasons[0]}`));
  }
  function playerHead(user) {
    const elo = user.eloRate, steps = RANKS.flatMap((r) => r.steps);
    const next = elo == null ? null : steps.find((s) => s > elo), from = next == null ? 0 : [...steps].reverse().find((s) => s <= elo);
    return h('section', { class: 'glass head' }, Skin.head(user.uuid, user.nickname, logo(elo)),
      h('div', { class: 'who' }, h('h1', {}, user.nickname, state.verified && h('span', { class: 'verified', 'data-tip': 'This player signed in with the Discord account linked on MCSR Ranked.', tabindex: 0 }, '✓ Verified')),
        h('p', { class: 'standing' }, elo != null && logo(elo), elo == null ? 'Placement matches not finished' : `${Splits.rankLabel(elo)} · ${elo} Elo · #${user.eloRank == null ? '–' : user.eloRank.toLocaleString()}`),
        h('p', { class: 'muted small' }, `Updated ${ago(state.t)} `, h('button', { class: 'plain', onclick: () => load(state.name, state.tab, { season: isNow() ? undefined : state.season, force: true, rival: extraOf() }) }, 'Refresh'))),
      grade().all && h('div', { class: 'head-grade' }, badge(grade().all.letter, 'big'), h('p', {}, h('span', { class: 'label' }, 'Performance'), h('span', { class: 'muted small' }, ofRank(grade().all)))),
      next != null && xpBar(elo - from, next - from, `${next - elo} Elo to ${Splits.rankLabel(next)}`, logo(next)),
      state.list.length > 0 && h('button', { type: 'button', name: 'share', class: 'btn', onclick: share }, 'Share'));
  }
  function filterBar(withTypes) {
    const types = (all, key) => [['', 'All'], ...all.filter((t) => state.list.some((m) => m[key] === t)).map((t) => [t, title(t)])];
    const pick = (name, el) => { el.querySelector('select').name = name; return el; };
    return h('section', { class: 'glass filters', 'aria-label': 'Filters' },
      pick('season', select('Season', state.season, state.seasons.map((s) => [s, `Season ${s}`]), (v) => { Object.assign(filters, { seed: '', bastion: '' }); load(state.name, state.tab, { season: Number(v), rival: extraOf() }); })),
      pick('depth', select('Matches', state.depth, [[25, 'Last 25'], [50, 'Last 50'], [100, 'Last 100']], (v) => setDepth(Number(v)))),
      withTypes && pick('seed', select('Seed', filters.seed, types(SEEDS, 'seedType'), (v) => { filters.seed = v; render(); })),
      withTypes && pick('bastion', select('Bastion', filters.bastion, types(BASTIONS, 'bastionType'), (v) => { filters.bastion = v; render(); })));
  }
  const nothing = (text) => h('section', { class: 'glass message' }, h('h2', {}, 'No matches to show'), h('p', {}, text));

  // ---------- the one thing ----------
  function coach() {
    if (state.coach) return state.coach;
    const sides = rowsOf(state), rank = ownRank();
    if (sides.length < 8) return (state.coach = { few: true });
    const result = Coach.analyse(sides, rank, real());
    result.steady = result.ideas[0] ? Coach.steadiness(sides, rank, real(), result.ideas[0]) : 0;
    return (state.coach = result);
  }
  const PLACES = ['the Overworld', 'the trip to the bastion', 'the bastion', 'the fortress', 'the trip to the stronghold', 'the stronghold', 'the End'];
  const ideaName = (i) => (i.kind === 'forfeit' ? 'Reset instead of giving up' : `${i.focus === 'safer' ? 'Lose fewer runs in' : 'Speed up'} ${PLACES[i.stage]}`.replace('in the trip', 'on the trip'));
  const winsText = (gain) => { const n = Number((gain * 100).toFixed(1)); return n < 1 ? 'less than 1 more win per 100 matches' : `about ${plural(Math.round(n), 'more win', 'more wins')} per 100 matches`; };
  const ORDINALS = ['The one thing', 'Second best fix', 'Third best fix', 'Fourth best fix'];

  // What to say about one fix, and the picture behind it. Splits with several seed or bastion types show the type to start with.
  const PICTURES = ['village', 'find_bastion', 'treasure', 'fortress', 'blind', 'stronghold', 'end'];
  const SLOW = ['Overworlds', 'trips to the bastion', 'bastions', 'fortresses', 'trips to the stronghold', 'strongholds', 'End fights'];
  // The player's times for one split against others of the same division: how they compare, in which seed or bastion types they lose time,
  // and whether a part of their runs takes far longer than the rest.
  function closer(s) {
    const key = s === 0 ? 'seed' : s === 2 ? 'bastion' : null, label = Splits.rankLabel(rating()), rank = ownRank() ?? 0, near = sample.filter((r) => r.division === label), rows = rowsOf(state);
    const times = (list) => list.flatMap((r) => r.runs.map((x) => x.splits[s])).filter((t) => t != null).sort((a, b) => a - b), mid = (l) => Splits.quantile(l, 0.5);
    const pick = (test) => { const l = times(near.filter(test)); return l.length >= 12 ? l : times(sample.filter((r) => r.rank === rank && test(r))); };
    const mine = times(rows), peers = pick(() => true), all = key ? (s === 0 ? SEEDS : BASTIONS) : [];
    const types = all.map((type) => { const a = times(rows.filter((r) => r[key] === type)), b = pick((r) => r[key] === type); return a.length >= 5 && b.length >= MIN_SAMPLES ? { type, mine: mid(a), peers: mid(b), lost: mid(a) - mid(b) } : null; }).filter(Boolean).sort((a, b) => b.lost - a.lost);
    // Far longer: over twice the middle of the fastest 60% of runs. Only worth saying when it happens more often than to others.
    const slowIn = (l) => { const usual = mid(l.slice(0, Math.ceil(l.length * 0.6))), limit = Math.max(usual * 2, usual + 30e3); return { usual, limit, n: l.filter((t) => t > limit).length }; };
    const slow = mine.length >= 8 && peers.length >= 12 ? slowIn(mine) : null, often = slow && slow.n / mine.length;
    return { label, n: mine.length, mine: mid(mine), peers: mid(peers), types, slow: slow && slow.n >= 4 && often >= 0.2 && often >= slowIn(peers).n / peers.length + 0.1 ? slow : null,
      // One type stands out when it costs at least 8 seconds, and clearly more than the types do on average.
      worst: types.length > 1 && types[0].lost >= 8e3 && types[0].lost >= 1.5 * Math.max(0, types.slice(1).reduce((a, t) => a + t.lost, 0) / (types.length - 1)) ? types[0] : null };
  }
  // Where in a split the player usually loses time, from the full logs of the matches read so far. Kept with the coach's answer.
  function habit(s, c) {
    c.habits = c.habits || {};
    if (!(s in c.habits)) c.habits[s] = MatchLog.habit(rowsOf(state).map((r) => { const saved = Api.savedLog(r.match.id); return saved && saved[state.user.uuid] ? { log: saved[state.user.uuid], info: logInfo(r, c.target) } : null; }).filter(Boolean), s);
    return c.habits[s];
  }
  function explain(idea, c) {
    const facts = [], rankName = RANKS[c.target].name;
    if (idea.kind === 'forfeit') {
      const close = idea.cases.filter((x) => x.stage < 4), odds = real().odds;
      facts.push(`You gave up in ${idea.n} of these ${c.matches} matches. In ${close.length} of them your opponent hadn’t left the Nether.`);
      return { heading: Guides.FORFEIT.title, facts, guide: Guides.FORFEIT.links, picture: 'restart', steps: [`If your opponent is still in the Nether, reset and play on. Players who do that win about ${percent(odds[2])} of the time, or ${percent(odds[0])} if the opponent hasn’t reached the bastion.`, 'Giving up always scores 0%. A reset you lose costs you the same Elo.', 'Once your opponent has left the Nether, giving up is fine. Resets almost never win from there.'] };
    }
    const s = idea.stage, info = Guides.SPLITS[s], mine = Splits.summarise(rowsOf(state).flatMap((r) => r.runs))[s], goal = Splits.summarise(rankRuns(c.target))[s], near = closer(s), faster = idea.focus === 'quicker', gap = mine.median != null && goal.median != null ? mine.median - goal.median : null;
    // Close to the next rank, or clearly not slower than their own: what's left is mechanics, not knowledge.
    const small = gap != null && gap <= Math.max(12e3, goal.median * 0.12), close = gap != null && (small || (ownRank() ?? 0) >= 4 || (near.mine <= near.peers * 0.95 && gap <= 30e3)), where = faster ? habit(s, c) : null;
    let guide = info.links, picture = PICTURES[s], [heading, steps] = info[faster && close ? 'sharp' : idea.focus];
    if (mine.failRate > goal.failRate && (!faster || mine.failRate - goal.failRate >= 0.05)) facts.push(`You died, reset or gave up in ${Math.round(mine.failRate * mine.visits)} of ${plural(mine.visits, 'visit')} here (${percent(mine.failRate)}). For ${rankName} it’s ${percent(goal.failRate)}.`);
    if (gap > 500) facts.push(`You take ${time(mine.median)} when you get through. ${rankName} takes ${time(goal.median)}.`);
    const top = info.top && (ownRank() ?? 0) >= 3 ? info.top[(ownRank() ?? 0) >= 4 ? 1 : 0] : null;
    if (top && (faster || ownRank() === 3)) { steps = [...steps, top]; guide = [...guide, ...info.topLinks]; }
    if (near.worst) {
      const { type } = near.worst, name = title(type), better = near.types.filter((x) => x.lost <= -1000).map((x) => title(x.type));
      facts.push(`${name} costs you the most: ${time(near.worst.mine)}, while other ${near.label} players take ${time(near.worst.peers)}.${better.length ? ` You’re faster than them in ${better.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : ''}`);
      if (faster) {
        heading = s === 0 ? `Save time on ${name} seeds` : `Save time in ${name} bastions`;
        const route = s === 2 && Library.ROUTES[type].routes.find((x) => x[0] === levelOf({ ...state.user, eloRate: rating() }));
        const tip = s === 2 && Guides.BASTIONS[type].tip;
        if (s === 0) steps = Guides.SEEDS[type].steps; else if (route) steps = [`${close ? 'If you don’t use it yet' : 'A route to learn'}: ${route[1]}. ${route[2]}`, ...(close ? steps.slice(0, 2) : steps.slice(1))];
        if (tip) steps = [tip]; // Treasure has one route, so there is nothing to pick
      }
      guide = [...Guides[s === 0 ? 'SEEDS' : 'BASTIONS'][type].links, ...guide]; picture = type.toLowerCase();
    }
    if (near.slow) {
      facts.push(`${near.slow.n} of your ${near.n} ${SLOW[s]} took over ${time(near.slow.limit)}. The rest usually take ${time(near.slow.usual)}.`);
      if (faster && !near.worst) { heading = `Fix your slow ${SLOW[s]}`; if (info.slow) steps = top ? [...info.slow, top] : info.slow; }
    }
    if (where) {
      facts.push(`Most of it goes between ${where.from} and ${where.to}: usually ${time(where.lost)} more than ${rankName}.`);
      if (!near.worst && info.parts[where.code]) [heading, steps] = info.parts[where.code];
    } else if (faster && small && gap > 500 && !near.worst && !near.slow) facts.push(`That’s only ${time(gap)}, and no single part explains it. It’s small losses in crafting, sorting and movement.`);
    if (!facts.length && near.mine != null && near.peers != null) facts.push(`You take ${time(near.mine)}, and other ${near.label} players take ${time(near.peers)}. There’s little left to gain here.`);
    steps = steps.map((x) => x.replace('{reset}', percent(real().odds[0])));
    const topic = s === 2 && BASTIONS.includes(picture.toUpperCase()) ? picture : Library.TOPICS.find((t) => t.stage === s).id;
    return { heading, facts, steps, guide: [['Guides for this split', link(state.name, 'guides', topic)], ...guide], picture };
  }
  const view = (picture) => `url("${new URL(`images/scenes/${picture}.webp`, document.baseURI).href}")`;

  function oneThing() {
    const c = coach(), more = Math.min(100, state.list.length) > state.details.size;
    const deeper = more && h('button', { class: 'btn', onclick: () => setDepth(100) }, 'Read 100 matches');
    const plain = (heading, text) => h('section', { class: 'glass thing plain-thing' }, h('div', { class: 'thing-head' }, h('p', { class: 'eyebrow' }, ORDINALS[0]), h('h2', {}, heading), h('p', {}, text), before, deeper));
    const last = c.few && state.seasons.find((s) => s < state.season), before = last && h('button', { type: 'button', class: 'btn go', onclick: () => load(state.name, state.tab, { season: last }) }, `See season ${last}`);
    if (c.few) return plain('Not enough matches yet', `This needs at least 8 ranked matches from season ${state.season}.`);
    const top = c.ideas[0], rankName = RANKS[c.target].name;
    if (!top || top.gain < 0.005) return plain('No single split is holding you back', `Every split is already about as quick and safe as ${rankName}. Open Stats to look for smaller gains.`);

    const fixes = [top, ...c.ideas.slice(1, 4).filter((i) => i.gain >= 0.005)], at = Math.min(state.fix || 0, fixes.length - 1), idea = fixes[at], { heading, facts, steps, guide, picture } = explain(idea, c), tie = fixes.length > 1 && top.gain - fixes[1].gain < 0.0075, sure = c.steady >= 0.65 && !tie;
    const was = state.picture; state.picture = picture;
    const preload = (i) => () => { new Image().src = view(explain(fixes[i], c).picture).slice(5, -2); };
    return h('section', { class: 'glass thing' },
      h('div', { class: 'thing-art', 'aria-hidden': 'true', style: { 'background-image': view(was || picture) } }, h('div', { class: was && was !== picture ? 'fade' : null, style: { 'background-image': view(picture) } })),
      h('div', { class: 'thing-head', 'aria-live': 'polite' }, h('p', { class: 'eyebrow' }, tie && at < 2 ? ['One of your two best fixes', 'The other best fix'][at] : ORDINALS[at]), h('h2', {}, heading), h('p', { class: 'gain' }, `Worth ${winsText(idea.gain)}`)),
      h('div', { class: 'thing-main' }, facts.map((f) => h('p', {}, f)), steps.length > 1 ? h('ol', {}, steps.map((s) => h('li', {}, s))) : h('p', { class: 'only-tip' }, steps), workButton(idea), links(guide)),
      h('div', { class: 'thing-side' },
        fixes.length > 1 && [h('h3', {}, 'Pick what to work on'),h('div', { class: 'fixes', role: 'group', 'aria-label': 'Fixes, best first' }, fixes.map((i, n) => h('button', { type: 'button', name: 'fix' + n, 'aria-pressed': String(n === at), onpointerenter: preload(n), onfocus: preload(n), onclick: () => { state.fix = n; render(); const top = main.querySelector('.thing-head'); if (top.getBoundingClientRect().top < document.querySelector('.bar').offsetHeight) top.closest('.thing').scrollIntoView(); } },
          h('span', {}, ideaName(i)), h('span', { class: 'num' }, `+${(i.gain * 100).toFixed(1)}`), h('span', { class: 'bar-fill', style: { width: Math.max(3, (i.gain / top.gain) * 100) + '%' } })))), h('p', { class: 'muted small' }, 'Extra wins per 100 matches.')]),
      h('div', { class: 'thing-foot' },
        h('p', {}, sure ? 'The top fix is a clear answer. It stays on top when only some of your matches are used.' : fixes.length > 1 ? `The top two are close. With slightly different matches, “${ideaName(fixes[1])}” could come out on top.` : 'This is a close call, so read more matches if you can.'),
        deeper && h('p', { class: 'muted small' }, `Based on ${state.details.size} matches. Reading more uses about ${Math.min(100, state.list.length) - state.details.size} lookups, once.`), deeper,
        h('details', {}, h('summary', {}, 'How this is worked out'),
          h('p', {}, `We play ${(4000).toLocaleString()} simulated matches between you and the opponents you face, using your real split times, deaths, resets and forfeits. Then we replay them with one split as quick and safe as ${rankName}, and count the extra wins.`),
          h('p', {}, `The simulation has you winning ${percent(c.now)} of matches. You really won ${percent(c.actual)}.`),
          h('p', {}, 'It’s an estimate. It assumes you reach that level on this split and nothing else changes.'))));
  }

  // ---------- goals, fixes and advancements ----------
  // Saved for each player in this browser: { goal, fix, done, earned, known, best }. All of it follows the current season.
  const isNow = () => !state.seasons.some((s) => s > state.season);
  const bookKey = () => `goals:${state.user.uuid}`;
  const book = () => (state.book = state.book || { done: [], earned: null, ...Api.read(bookKey()) });
  // `at` is when the goal or a fix last changed, so the newest one wins when a signed-in player uses several devices.
  const save = (change) => {
    const mine = 'goal' in change || 'fix' in change || 'done' in change ? { at: Date.now() } : {};
    Api.write(bookKey(), Object.assign(book(), change, mine)); Account.changed(state.user.uuid);
  };
  const working = () => (book().fix && isNow() ? Goals.check(book().fix, rowsOf(state), state.list) : null);
  function feats() {
    const { user, list, past } = state, total = (k) => (user.total[k] && user.total[k].ranked) || 0, rows = rowsOf(state), { goal, done } = book(), fix = working(), all = grade().all;
    return { time, sides: rows.map((r) => ({ ...r, log: state.details.get(r.match.id)[user.uuid] || [] })), elo: user.eloRate, seasonBest: user.seasonResult && user.seasonResult.highest, changes: list.map((m) => (eloAfter(m) || {}).change),
      played: total('playedMatches'), forfeits: total('forfeits'), splitGrades: grade().splits.map((g) => g && g.letter), finishes: total('completions'), best: total('bestTime'), wins: total('wins'), streak: total('highestWinStreak'), grade: all && all.letter,
      bastions: BASTIONS.filter((t) => list.some((m) => m.bastionType === t && m.result.uuid === user.uuid)).length,
      highest: Math.max(user.eloRate || 0, ...[user.seasonResult, ...Object.values(past)].map((r) => (r && r.highest) || 0)),
      sGames: rows.map((r) => grades().match(r)).filter((g) => g && g.letter === 'S').length,
      worked: [...done, fix].some((d) => d && d.verdict === 'worked'), goal: !!goal && user.eloRate >= goal.elo };
  }
  // The first time a player is opened nothing pops up, because all of it was earned before.
  function award() {
    if (!isNow()) return;
    const data = feats(), old = book().best, { earned, fresh, known } = Advancements.award(data, book().earned, book().known);
    if (old && data.best && data.best < old) fresh.unshift({ icon: { stage: 6 }, name: `New best time: ${time(data.best)}`, text: `Old best ${time(old)}` });
    save({ earned, known, best: data.best });
    if (fresh.length) GoalPages.celebrate(fresh, state.user.nickname);
  }
  // Redraws after a change. The pressed button may be gone, so keyboard users land on the card it belonged to.
  function changed(id) {
    award(); render();
    const card = document.activeElement === document.body && main.querySelector(id);
    if (card) { card.tabIndex = -1; card.focus({ preventScroll: true }); }
  }
  const setGoal = (elo) => save({ goal: elo && { elo, from: state.user.eloRate } });
  // A fix that already has an answer is kept in the list of finished ones.
  function putAway() {
    const f = working();
    save({ fix: null, done: f && f.verdict !== 'early' ? [{ name: f.name, verdict: f.verdict, at: Date.now() }, ...book().done].slice(0, 20) : book().done });
  }
  const eloAt = (row) => { const e = row && eloAfter(row.match); return e ? e.elo : null; };
  function begin(what, rows, ago, pressed) {
    const fix = Goals.start(what, rows, sample.filter((s) => s.rank === (ownRank() ?? 0)), ago);
    save({ fix: { ...fix, pressed: pressed ?? fix.since, season: state.season, elo: ago ? eloAt(rows[ago]) : state.user.eloRate } });
  }
  function workButton(idea) {
    if (!isNow()) return null;
    const now = working(), same = now && now.kind === idea.kind && now.stage === idea.stage;
    if (same) return h('p', { class: 'doing' }, h('strong', {}, now.verdict === 'early' ? `You’re working on this: ${now.played} of ${Goals.AIM} matches` : 'Your results are in'), h('a', { class: 'btn go', href: link(state.name, 'goals') }, 'Did it work?'));
    return h('p', { class: 'doing' }, h('button', { type: 'button', name: 'work', class: 'btn go', onclick: () => { putAway(); begin({ ...idea, name: ideaName(idea) }, rowsOf(state), 0); changed('.thing-main .doing'); } }, now ? 'Work on this instead' : 'Work on this'),
      h('span', { class: 'muted small' }, now ? `This stops tracking “${now.name}”.` : `We’ll check after ${Goals.AIM} matches if it helped.`));
  }
  function goals() {
    if (!isNow()) return [h('section', { class: 'glass message' }, h('h2', {}, 'Goals follow the current season'), h('p', {}, `You’re looking at season ${state.season}.`), h('button', { type: 'button', class: 'btn go', onclick: () => load(state.name, 'goals') }, 'Go to the current season'))];
    const { user, list } = state, rows = rowsOf(state), { goal, done, earned } = book(), fix = working(), old = fix ? rows.filter((r) => r.match.id <= fix.pressed) : [];
    return [GoalPages.goalCard({ elo: user.eloRate, goal, changes: list.map((m) => (eloAfter(m) || {}).change), mine: Splits.summarise(rows.flatMap((r) => r.runs)),
      theirs: (elo) => ({ name: Splits.rankLabel(elo), sum: Splits.summarise(sample.filter((r) => r.division === Splits.rankLabel(elo)).flatMap((r) => r.runs)) }),
      onGoal: (elo) => { setGoal(elo); changed('#goal'); } }),
    GoalPages.workCard({ fix, link: (tab) => link(state.name, tab), eloChange: fix && fix.elo != null && fix.season === state.season && user.eloRate != null ? user.eloRate - fix.elo : null,
      // Moving the start back is only possible until the next match, while the older matches are all still here.
      agos: old.length === rows.length ? [0, 10, 20, 30].filter((n) => !n || rows.length - n >= 10) : [], onAgo: (n) => { begin(fix, old, n, fix.pressed); changed('#work'); }, onStop: () => { putAway(); changed('#work'); } }),
    GoalPages.finished(done), GoalPages.advancementsCard({ data: feats(), earned: earned || {} })];
  }
  function share() {
    const { user, list } = state, s = (k) => (user.season[k] && user.season[k].ranked) || 0, g = grade(), elo = user.eloRate, decided = s('wins') + s('loses');
    const best = g.splits.map((x, i) => x && { ...x, i }).filter(Boolean).sort((a, b) => b.share - a.share)[0];
    Share.open({ name: user.nickname, rank: elo == null ? 'Unranked' : `${Splits.rankLabel(elo)} · ${elo} Elo`, logo: Splits.rankLogo(elo), grade: g.all && g.all.letter, better: g.all && ofRank(g.all),
      facts: [['Best split', best && STAGES[best.i].name], ['Win rate', decided ? percent(s('wins') / decided) : null], ['Best time', s('bestTime') ? time(s('bestTime')) : null], ['Highest Elo', user.seasonResult && user.seasonResult.highest]].filter((f) => f[1] != null).map(([k, v]) => [k, String(v)]),
      splits: STAGES.map((x, i) => [x.name, g.splits[i] && g.splits[i].letter]), season: `MCSR Ranked, season ${state.season}`, site: NAME }, best ? PICTURES[best.i] : 'village');
  }

  // ---------- grades ----------
  // Every match is graded against the division the player was in then, so climbing or dropping doesn't change the grade of old matches.
  const gradeOf = (who) => grades().player(rowsOf(who));
  const grade = () => (state.grade = state.grade || gradeOf(state));
  const ofRank = (g) => `Better than ${percent(Math.floor(Math.min(0.99, Math.max(0.01, g.share)) * 100) / 100)} at the same Elo`;
  // How far the Elo moved over the matches that count.
  function climb() {
    const rated = rowsOf(state).filter((r) => r.elo != null), from = rated.length && rated[rated.length - 1].elo, moved = state.user.eloRate - from;
    return isNow() && rated.length >= 8 && state.user.eloRate != null && Math.abs(moved) >= 30 ? h('p', { class: `trend ${moved > 0 ? 'good' : 'bad'}` }, `${moved > 0 ? 'Up' : 'Down'} ${Math.abs(moved)} Elo, from ${from} to ${state.user.eloRate}`) : null;
  }
  function gradeCard() {
    const g = grade(), recent = rowsOf(state).slice(0, 10).reverse().map((r) => grades().match(r));
    if (!g.all) return h('section', { class: 'glass' }, h('h2', {}, 'Performance grade'), h('p', {}, 'Grades need at least 8 ranked matches with a rating.'));
    return h('section', { class: 'glass grades' }, h('div', { class: 'grade-main' }, badge(g.all.letter, 'huge'), h('div', {}, h('h2', {}, 'Performance grade'), h('p', {}, `${ofRank(g.all)}.`), climb(), h('p', { class: 'muted small' }, `From your last ${plural(g.all.n, 'match', 'matches')}.`))),
      h('div', { class: 'grade-foot' }, h('h3', {}, 'Last 10 matches'), h('p', { class: 'grade-strip' }, recent.map((m) => (m ? badge(m.letter, 'small') : h('span', { class: 'grade small g-none', role: 'img', 'aria-label': 'No grade' }, '–')))), h('p', { class: 'muted small' }, 'Oldest to newest.')),
      h('ul', { class: 'grade-splits', 'aria-label': 'Grade for each split' }, STAGES.map((s, i) => h('li', {}, icon(Art.stages[i], 'slot small'), h('span', {}, s.name), g.splits[i] ? badge(g.splits[i].letter) : h('span', { class: 'muted small' }, 'Too few')))),
      h('details', {}, h('summary', {}, 'How grades work'),
        h('p', {}, 'Every match is compared with players of the division you were in when you played it, such as Iron II or Gold I. So a grade never drops because you ranked up, and it says how well you play for your Elo, not how high your Elo is.'),
        h('ul', { class: 'grade-key' }, [['S', 'top 10%'], ['A', 'next 20%'], ['B', 'middle 40%'], ['C', 'next 20%'], ['D', 'bottom 10%']].map(([l, t]) => h('li', {}, badge(l, 'small'), t))),
        h('p', {}, 'In a match, each split scores the share of your division’s times it beats. A split where you reset, forfeited or ended the run scores nothing. The average of your splits is then ranked against other matches in that division. Winning isn’t counted, so you can lose with an S.'),
        h('p', {}, `Your overall grade compares your average with how much real players differ. In our ${SAMPLE.matches.toLocaleString()} sampled matches, when two players of the same division met, the one with the better grade won about 8 times in 10.`)));
  }

  // ---------- potential ----------
  // The sums are in js/goals.js. There is always a time once there are a few matches; splits with few runs are marked as estimates.
  function potentialCard() {
    const rows = rowsOf(state), best = (state.user.total.bestTime && state.user.total.bestTime.ranked) || null, more = Math.min(100, state.list.length) - state.details.size, own = ownRank() ?? 0, rankName = RANKS[own].name;
    const p = rows.length >= 8 && Goals.potential(STAGES.map((_, i) => history(rows, i)), STAGES.map((_, i) => rankRuns(own).map((r) => r.splits[i]).filter((t) => t != null)));
    if (!p) return h('section', { class: 'glass' }, h('h2', {}, 'Potential'), h('p', {}, 'Your best possible time shows here after 8 ranked matches.'));
    const gain = Math.max(...p.splits.map((s) => s.usual - s.good)), top = p.splits.findIndex((s) => s.usual - s.good === gain), rough = p.splits.map((s, i) => ({ ...s, name: STAGES[i].name })).filter((s) => s.rough), record = best && Math.round(best / 1000) * 1000;
    return h('section', { class: 'glass potential' },
      h('div', { class: 'potential-main' }, h('h2', {}, 'Potential'), h('p', { class: 'amount' }, `${p.rough ? '~' : ''}${time(p.total)}`),
        h('p', {}, !record ? 'You haven’t finished a ranked run yet, so this is what to aim for.' : p.total < record ? `That’s ${p.rough ? 'about ' : ''}${time(record - p.total)} faster than your best ever, ${time(record)}.` : `Your best ever is ${time(record)}, so you’ve already had a run better than this.`),
        h('p', { class: 'muted small' }, 'If every split went as well as your best 1 in 10.')),
      h('ul', { class: 'potential-splits', 'aria-label': 'Potential for each split' }, p.splits.map((s, i) => h('li', {}, icon(Art.stages[i], 'slot small'), h('span', {}, STAGES[i].name), h('strong', {}, `${s.rough ? '~' : ''}${time(s.good)}`), h('small', {}, `Usually ${time(s.usual)}`), i === top && h('em', {}, 'Most to gain'), s.rough && h('em', { class: 'rough' }, 'Estimate')))),
      rough.length > 0 && h('p', { class: 'potential-note' }, `Estimated because you have few runs there: ${rough.map((s) => `${s.name} (${s.n})`).join(', ')}. `, more > 0 ? `Reading your last 100 matches makes it more exact, and uses about ${more} lookups, once.` : 'It gets more exact as you play.'),
      rough.length > 0 && more > 0 && h('button', { type: 'button', name: 'potential-more', class: 'btn', onclick: () => setDepth(100) }, 'Read 100 matches'),
      h('details', {}, h('summary', {}, 'How this is worked out'),
        h('p', {}, `For each split we take the time you beat about 1 time in 10, from the ${state.details.size} matches read in full, and add the seven together.`),
        h('p', {}, `A split with fewer than ${Goals.ENOUGH} runs is estimated: your usual time there, sped up as much as ${rankName} players speed up when it goes well.`),
        h('p', {}, 'We don’t add up your single best splits. Those are often luck, like a portal that opens right at the bastion, and together they make a time nobody could reach.'),
        h('p', {}, 'It’s still a dream run: every split has to go well in the same match, and good seeds help.')));
  }

  // ---------- overview ----------
  function overview() {
    const { user, list } = state, rows = rowsOf(state), s = (k) => (user.season[k] && user.season[k].ranked) || 0;
    if (!list.length) return [filterBar(), nothing('No ranked matches in this season.')];
    const seeds = typeStats('seed', 0), bastions = typeStats('bastion', 2), enters = history(rows, 0), wins = s('wins'), losses = s('loses');
    const ends = Coach.describe(rows).failed.map((f, i) => [i, f[0] + f[1]]).sort((a, b) => b[1] - a[1])[0], totalEnds = rows.flatMap((r) => r.runs).filter((r) => r.out).length;
    const form = list.slice(0, 10).reverse().map((m) => (m.result.uuid == null ? 'D' : m.result.uuid === user.uuid ? 'W' : 'L'));
    const med = Splits.quantile([...enters].sort((a, b) => a - b), 0.5);
    const tile = (label, value, ...note) => h('div', { class: 'glass tile' }, h('dt', {}, label), h('dd', {}, h('span', { class: 'value' }, value), h('span', { class: 'note' }, note)));
    return [oneThing(), isNow() && GoalPages.strip({ elo: user.eloRate, goal: book().goal, fix: working(), link: (tab) => link(state.name, tab), onGoal: (elo) => { setGoal(elo); changed('.goal-strip'); } }), gradeCard(), potentialCard(),
      h('dl', { class: 'tiles' },
        tile('Win rate', percent(wins + losses ? wins / (wins + losses) : null), `${wins} won, ${losses} lost`),
        tile('Nether enter', time(med), trendNote(enters)),
        tile('Average finish', time(s('completions') ? s('completionTime') / s('completions') : null), `Best ${time(s('bestTime') || null)}`),
        tile('Finished runs', percent(s('playedMatches') ? s('completions') / s('playedMatches') : null), `${s('completions')} of ${plural(s('playedMatches'), 'match', 'matches')}`),
        tile('Best seed', seeds.best ? title(seeds.best.type) : '–', seeds.best ? `${percent(seeds.best.rec.rate)} won, Nether in ${time(seeds.best.sum.median)}` : 'Needs 5 matches on a seed'),
        tile('Best bastion', bastions.best ? title(bastions.best.type) : '–', bastions.best ? `${percent(bastions.best.rec.rate)} won, done in ${time(bastions.best.sum.median)}` : 'Needs 5 matches on a type'),
        tile('Most runs end in', ends && ends[1] ? STAGES[ends[0]].name : '–', ends && ends[1] ? `${ends[1]} of ${totalEnds} that ended early` : ''),
        tile('Last 10', h('span', { class: 'form', role: 'img', 'aria-label': `Oldest to newest: ${form.join(', ')}` }, form.map((f) => h('span', { class: 'f-' + f }, f))), `Forfeits ${percent(s('playedMatches') ? s('forfeits') / s('playedMatches') : null)} of matches`)),
      h('section', {}, h('h2', { class: 'on-scene' }, 'Overworlds'), h('div', { class: 'cards' }, seeds.stats.map((x) => typeCard(x, 'Nether enter', x === seeds.best ? 'Best seed' : x === seeds.worst ? 'Weakest seed' : null, link(state.name, 'seeds'))))),
      h('section', { class: 'glass' }, h('h2', {}, 'Elo over your last 100 matches'), eloChart())];
  }
  function typeCard(x, label, badge, href) {
    const bastion = BASTIONS.includes(x.type), image = x.type;
    return h(href ? 'a' : 'div', { class: `card ${bastion ? 'bastion' : ''}`, href, style: bastion ? null : { 'background-image': scene(image) } }, badge && h('span', { class: `badge ${badge.startsWith('Best') ? 'best' : ''}` }, badge), h('div', { class: `card-art ${x.type.toLowerCase()}`, style: { 'background-image': scene(image) } }),
      h('div', { class: 'card-glass' }, h('h3', {}, title(x.type)), h('dl', {},
        h('div', {}, h('dt', {}, label), h('dd', {}, time(x.sum.median))),
        h('div', {}, h('dt', {}, 'Win rate'), h('dd', {}, percent(x.rec.rate)))),
      h('div', { class: 'card-foot' }, spark(x.values), trendNote(x.values)),
      h('p', { class: 'small' }, `${x.rec.wins} won, ${x.rec.losses} lost${x.rec.played - x.rec.wins - x.rec.losses ? `, ${x.rec.played - x.rec.wins - x.rec.losses} drawn` : ''}`)));
  }

  // ---------- splits ----------
  function rankPicker() {
    const own = ownRank(), picked = target(), { steps, name } = RANKS[picked.rank];
    const choose = (rank, division) => () => { Object.assign(filters, { rank, division }); render(); };
    // Each button shows one logo: the division being compared with, or the one you would get by pressing it.
    const shown = (i) => RANKS[i].steps[i === picked.rank && picked.division !== ALL ? picked.division : usualDivision(i)];
    return h('section', { class: 'glass' }, h('h2', { id: 'pick' }, 'Compare with'), h('div', { class: 'hotbar', role: 'group', 'aria-labelledby': 'pick' }, RANKS.map((r, i) =>
      h('button', { type: 'button', name: 'rank' + i, 'aria-pressed': String(i === picked.rank), onclick: choose(i, null) }, logo(shown(i)), h('span', {}, i === picked.rank ? picked.name : r.name), i === own && h('small', {}, 'Your rank')))),
    steps.length > 1 && h('div', { class: 'hotbar divisions', role: 'group', 'aria-label': `${name} divisions` }, [...steps.keys(), ALL].map((d) =>
      h('button', { type: 'button', name: 'division' + d, 'aria-pressed': String(d === picked.division), onclick: choose(picked.rank, d) }, d === ALL ? `All ${name}` : Splits.rankLabel(steps[d])))));
  }
  function splits() {
    const rows = matching(rowsOf(state), filters), own = ownRank(), picked = target();
    if (!rows.length) return [filterBar(true), rankPicker(), nothing('Try another season or clear the seed and bastion filters.')];
    const mine = Splits.summarise(rows.flatMap((r) => r.runs)), theirs = Splits.summarise(picked.runs), ownSum = own != null && own !== picked.rank ? Splits.summarise(rankRuns(own, filters)) : null;
    const result = Splits.compare(mine, theirs), ordered = [...result.filter((r) => r.enough).sort((a, b) => b.score - a.score), ...result.filter((r) => !r.enough)];
    return [filterBar(true), rankPicker(), splitTable(ordered, ownSum, own, picked.name, rows)];
  }
  function splitTable(result, ownSum, own, name, rows) {
    const col = (label, value, cls = 'num') => h('td', { class: cls, 'data-label': label }, value);
    return h('section', { class: 'glass' }, h('h2', {}, 'Your splits, worst first'), h('p', { class: 'muted' }, `Median times from ${plural(rows.length, 'match', 'matches')}.`),
      h('p', { class: 'key', 'aria-hidden': 'true' }, h('span', { class: 'k-you' }), ' You ', h('span', { class: 'k-mid' }), ` ${name} median `, h('span', { class: 'k-band' }), ` Middle half of ${name} runs`),
      h('table', { class: 'grid stack' },
        h('thead', {}, h('tr', {}, ['Split', 'You', ownSum && RANKS[own].name, name, 'Gap', 'Time compared', 'Trend', 'Fail rate', 'Runs'].filter(Boolean).map((t, i) => h('th', { scope: 'col', class: i && t !== 'Time compared' ? 'num' : null }, t)))),
        h('tbody', {}, result.map((r) => h('tr', {},
          h('th', { scope: 'row' }, h('span', { class: 'with-icon' }, icon(Art.stages[r.index], 'slot small'), h('span', {}, r.stage.name, h('small', {}, r.stage.help)))),
          col('You', h('strong', {}, time(r.mine.median))), ownSum && col(RANKS[own].name, time(ownSum[r.index].median)), col(name, time(r.theirs.median)),
          col('Gap', !r.enough ? h('span', { class: 'muted' }, 'Not enough data') : h('span', { class: r.gap >= 500 ? 'bad' : 'good' }, signed(r.gap), h('span', { class: 'word' }, r.gap >= 500 ? ' slower' : r.gap <= -500 ? ' faster' : ' even'))),
          col('Time compared', strip(r.mine, r.theirs, name), 'wide'), col('Trend', trendNote(history(rows, r.index))),
          col('Fail rate', `${percent(r.mine.failRate)} vs ${percent(r.theirs.failRate)}`), col('Runs', `${r.mine.n} vs ${r.theirs.n}`))))),
      h('details', {}, h('summary', {}, 'How this is worked out'),
        h('p', {}, 'The order uses a score out of 100. Up to 70 points come from time (your biggest gap scores 70, unless every gap is under a minute) and up to 30 from failing more often than the rank you picked.'),
        h('p', {}, 'Fail rate is how often you die, reset or forfeit during that split. Times only count runs that got through it, so read the two together.'),
        h('p', {}, `Splits with fewer than ${MIN_SAMPLES} runs on either side aren’t scored. If you reach the fortress before the bastion, the three Nether splits are skipped for that run.`),
        h('p', {}, `Rank times come from ${SAMPLE.matches.toLocaleString()} matches${SAMPLE.all > SAMPLE.matches ? `, picked from ${SAMPLE.all.toLocaleString()} we collected,` : ''} by randomly picked players and their opponents in season ${SAMPLE.season}, grouped by Elo at the time of each match. One division has about a third of its rank’s matches, so pick the whole rank for steadier times, or if a filter leaves too little data.`)));
  }

  // ---------- seeds and bastions ----------
  const TYPE_PAGES = {
    seed: { stage: 0, label: 'Nether enter', info: Guides.SEEDS, best: 'Best seed', worst: 'Weakest seed', heading: 'Nether enter against each rank' },
    bastion: { stage: 2, label: 'Bastion time', info: Guides.BASTIONS, best: 'Best bastion', worst: 'Weakest bastion', heading: 'Bastion time against each rank' },
  };
  const typePage = (key) => () => {
    const page = TYPE_PAGES[key], { stats, best, worst } = typeStats(key, page.stage), bar = filterBar();
    if (!stats.length) return [bar, nothing('No ranked matches in this season.')];
    const badge = (x) => (x === best ? page.best : x === worst ? page.worst : null);
    return [bar,
      h('div', { class: 'rows' }, stats.map((x) => h('section', { class: 'glass type-row' }, typeCard(x, page.label, badge(x), null),
        h('div', {}, h('p', { class: 'fact' }, page.info[x.type].facts), h('dl', { class: 'mini-facts' },
          [['Best', time(x.sum.best)], ['Fail rate', percent(x.sum.failRate)], ['Deaths', x.sum.deaths], [`${RANKS[ownRank() ?? 0].name} median`, x.rank.n >= MIN_SAMPLES ? time(x.rank.median) : 'Too few']].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, String(v))))),
        links([...(key === 'bastion' ? [['How to spot and play it', link(state.name, 'guides', x.type.toLowerCase())]] : []), ...page.info[x.type].links]))))),
      h('section', { class: 'glass' }, h('h2', {}, page.heading), h('div', { class: 'scroll', tabindex: 0, role: 'region', 'aria-label': page.heading }, h('table', { class: 'grid' }, head(['Type', 'You', ...RANKS.map((r) => r.name)]),
        h('tbody', {}, stats.map((x) => h('tr', {}, h('th', { scope: 'row' }, title(x.type)), h('td', { class: 'num' }, h('strong', {}, time(x.sum.median))),
          RANKS.map((_, i) => { const s = Splits.summarise(rankRuns(i, { [key]: x.type }))[page.stage]; return h('td', { class: 'num' }, s.n >= MIN_SAMPLES ? time(s.median) : h('span', { class: 'muted' }, 'Too few')); })))))),
      h('p', { class: 'muted small' }, `Win rates use your last ${state.list.length} matches. Times use the ${state.details.size} read in full. Best and weakest weigh your win rate and your time against your own rank.`, key === 'seed' && ' Ruined Portal seeds start at 600 Elo and Buried Treasure at 1200, so lower ranks have none.'))];
  };

  // ---------- progress ----------
  const eloAfter = (m) => { const c = m.changes.find((x) => x.uuid === state.user.uuid); return c && c.eloRate != null && c.change != null ? { elo: c.eloRate + c.change, change: c.change } : null; };
  function eloChart() {
    const pts = state.list.map((m) => ({ m, e: eloAfter(m) })).filter((p) => p.e).reverse(), elos = pts.map((p) => p.e.elo);
    return lineChart(pts.map((p) => ({ value: p.e.elo, note: `${p.e.elo} Elo (${p.e.change >= 0 ? '+' : '−'}${Math.abs(p.e.change)}) on ${day(p.m.date)}` })), {
      summary: `Elo went from ${elos[0]} to ${elos[elos.length - 1]} over ${pts.length} matches, between ${Math.min(...elos)} and ${Math.max(...elos)}.`,
      marks: RANKS.map((r) => ({ value: r.min, label: `${r.name} ${r.min}` })), from: pts.length ? day(pts[0].m.date) : '', to: pts.length ? day(pts[pts.length - 1].m.date) : '' });
  }
  let chartStage = 0;
  function progress() {
    const rows = rowsOf(state), s = state.user.season, v = (k) => (s[k] && s[k].ranked) || 0, all = state.user.total, result = state.user.seasonResult || {};
    // Middle of each run of 5, so one bad game doesn't hide the direction.
    const values = history(rows, chartStage), smooth = values.map((_, i) => Splits.quantile(values.slice(Math.max(0, i - 4), i + 1).sort((a, b) => a - b), 0.5)).slice(4);
    const facts = [['Highest Elo', result.highest ?? '–'], ['Lowest Elo', result.lowest ?? '–'], ['Best win streak', v('highestWinStreak')], ['Matches this season', v('playedMatches')], ['Matches all time', (all.playedMatches && all.playedMatches.ranked) || 0], ['Best time ever', time((all.bestTime && all.bestTime.ranked) || null)]];
    const picker = select('Split', chartStage, STAGES.map((x, i) => [i, x.name]), (n) => { chartStage = Number(n); render(); });
    picker.querySelector('select').name = 'stage';
    return [filterBar(), h('section', { class: 'glass' }, h('h2', {}, 'Elo over your last 100 matches'), eloChart()),
      h('section', { class: 'glass' }, h('div', { class: 'row-head' }, h('h2', {}, 'Split over time'), picker), smooth.length > 1 ? [h('p', { class: 'muted' }, 'Median of every 5 runs. Lower is faster.'), lineChart(smooth.map((t, i) => ({ value: t, note: `${time(t)}, runs ${i + 1} to ${i + 5}` })), { summary: `${STAGES[chartStage].name} went from ${time(smooth[0])} to ${time(smooth[smooth.length - 1])}.`, format: time, from: 'Oldest', to: 'Newest', pad: 5000 }), h('p', {}, trendNote(values))] : h('p', {}, 'This split needs at least 6 runs. Pick another or read more matches.')),
      h('section', { class: 'glass' }, h('h2', {}, `Season ${state.season}`), h('dl', { class: 'mini-facts wide' }, facts.map(([k, x]) => h('div', {}, h('dt', {}, k), h('dd', {}, String(x)))))),
      h('section', { class: 'glass' }, h('h2', {}, 'Season history'), h('table', { class: 'grid' }, head(['Season', 'Last Elo', 'Highest', 'Lowest']), h('tbody', {}, state.seasons.filter((n) => state.past[n]).map((n) => { const r = state.past[n]; return h('tr', {}, h('th', { scope: 'row' }, `Season ${n}`), h('td', { class: 'num' }, logo(r.last.eloRate), r.last.eloRate == null ? 'Unranked' : `${r.last.eloRate} (${Splits.rankLabel(r.last.eloRate)})`), h('td', { class: 'num' }, r.highest ?? '–'), h('td', { class: 'num' }, r.lowest ?? '–')); }))))];
  }

  // ---------- versus ----------
  const who = (user) => h('span', { class: 'name with-head' }, Skin.head(user.uuid, user.nickname, '', 26), user.nickname);
  function versus() {
    const others = recent().filter((n) => n.toLowerCase() !== state.user.nickname.toLowerCase()).slice(0, 5);
    const form = h('section', { class: 'glass' }, h('h2', {}, 'Compare with another player'), h('form', { class: 'search', onsubmit: (e) => { e.preventDefault(); const name = new FormData(e.currentTarget).get('rival').trim(); if (name) location.hash = link(state.name, 'versus', name); } },
      h('label', { class: 'hidden', for: 'rival' }, 'Other player’s username'), h('input', { id: 'rival', name: 'rival', type: 'text', placeholder: 'Other player’s username', value: state.rivalName || null, autocomplete: 'off', spellcheck: 'false', maxlength: 40, required: true }), h('button', { class: 'btn go', type: 'submit' }, 'Compare')),
    others.length > 0 && h('p', { class: 'recent' }, h('span', {}, 'Recent'), others.map((n) => h('a', { href: link(state.name, 'versus', n) }, n))));
    if (state.rivalError) return [form, h('section', { class: 'glass message' }, h('h2', {}, 'Couldn’t compare'), h('p', {}, state.rivalError))];
    if (!state.rival || !state.rivalName) return [form];
    const r = state.rival, me = state.user, a = Splits.summarise(rowsOf(state).flatMap((x) => x.runs)), b = Splits.summarise(rowsOf(r).flatMap((x) => x.runs)), v = (u, k) => (u.season[k] && u.season[k].ranked) || 0;
    const wins = (r.record && r.record.ranked) || {}, mineW = wins[me.uuid] || 0, theirW = wins[r.user.uuid] || 0, faster = STAGES.filter((_, i) => a[i].median != null && b[i].median != null && a[i].median < b[i].median).length, both = STAGES.filter((_, i) => a[i].median != null && b[i].median != null).length;
    const avg = (u) => (v(u, 'completions') ? v(u, 'completionTime') / v(u, 'completions') : null), rate = (u) => (v(u, 'wins') + v(u, 'loses') ? v(u, 'wins') / (v(u, 'wins') + v(u, 'loses')) : null);
    const g = [grade().all, gradeOf(r).all], stats = [['Grade at their Elo', ...g.map((x) => (x ? badge(x.letter) : 'Too few matches'))], ['Elo', ...[me, r.user].map((u) => [logo(u.eloRate), u.eloRate == null ? 'Unranked' : `${u.eloRate} (${Splits.rankLabel(u.eloRate)})`])], ['Win rate', percent(rate(me)), percent(rate(r.user))], ['Average finish', time(avg(me)), time(avg(r.user))], ['Best time', time(v(me, 'bestTime') || null), time(v(r.user, 'bestTime') || null)], ['Finished runs', v(me, 'completions'), v(r.user, 'completions')]];
    return [form, h('section', { class: 'glass' }, h('h2', {}, h('span', { class: 'name' }, me.nickname), ` is faster in ${faster} of ${plural(both, 'split')}`), h('p', {}, mineW + theirW ? `Head to head in season ${state.season}: ${mineW} to ${theirW}.` : `They haven’t played a decided ranked match against each other in season ${state.season}.`),
      h('table', { class: 'grid' }, head(['Split', who(me), who(r.user), 'Gap']), h('tbody', {}, STAGES.map((s, i) => { const gap = a[i].median != null && b[i].median != null ? (Math.round(a[i].median / 1000) - Math.round(b[i].median / 1000)) * 1000 : null; return h('tr', {}, h('th', { scope: 'row' }, h('span', { class: 'with-icon' }, icon(Art.stages[i], 'slot small'), s.name)), h('td', { class: 'num' }, time(a[i].median)), h('td', { class: 'num' }, time(b[i].median)), h('td', { class: 'num' }, gap == null ? '–' : h('span', { class: gap >= 500 ? 'bad' : 'good' }, signed(gap)))); })))),
      h('section', { class: 'glass' }, h('h2', {}, `Season ${state.season}`), h('table', { class: 'grid' }, head(['', who(me), who(r.user)]), h('tbody', {}, stats.map(([k, x, y]) => h('tr', {}, h('th', { scope: 'row' }, k), h('td', { class: 'num' }, x), h('td', { class: 'num' }, y)))))),
      h('p', { class: 'on-scene small' }, `Median splits from ${state.details.size} and ${r.details.size} matches.`)];
  }

  // ---------- network ----------
  // The search itself is in js/network.js.
  let leaders = null;
  const networkContext = () => ({ me: state.user.nickname, aim: state.aim, net: state.net, season: state.season, scene, leaders: (leaders || []).filter((n) => n !== state.user.nickname), recent: recent().filter((n) => n.toLowerCase() !== state.user.nickname.toLowerCase() && !(leaders || []).includes(n)).slice(0, 3),
    link, versus: (n) => link(state.name, 'versus', n), to: (n) => link(state.name, 'network', n), onAim: (n) => { if (location.hash === link(state.name, 'network', n)) findLink(); else location.hash = link(state.name, 'network', n); } });
  function network() {
    if (!leaders) { leaders = []; Api.leaders().then((l) => { leaders = l; if (state && state.ready && state.tab === 'network') render(); }, () => {}); }
    return Network.page(networkContext());
  }
  async function findLink() {
    const { aim, season, user } = state, net = (state.net = { aim, used: 0, room: Math.min(Network.MOST, Api.remaining() - 8) }), stale = () => !state || state.net !== net;
    const draw = () => { const box = !stale() && document.getElementById('link'); if (box) box.replaceWith(Network.result(networkContext())); showBudget(); };
    const stop = (text) => Object.assign(net, { error: text });
    draw();
    try {
      if (net.room < 10) stop(`This needs more lookups than are left. More are available in ${Api.minutes(Api.waitFor(Network.MOST))}.`);
      else {
        const { user: them } = await Api.player(aim, isNow() ? undefined : season);
        if (stale()) return;
        if (them.uuid === user.uuid) stop('That’s the same player. Pick someone else.');
        else {
          net.target = { uuid: them.uuid, name: them.nickname, elo: them.eloRate }; net.aim = them.nickname;
          net.done = await Network.search({ me: { uuid: user.uuid, name: user.nickname, elo: user.eloRate }, target: net.target, room: net.room, isStale: stale, fetchMatches: (id, options) => Api.opponents(id, season, options), onProgress: (used, steps) => { net.used = used; net.steps = steps; draw(); } });
        }
      }
    } catch (e) { if (!e.kind) console.error(e); stop(e.kind === 'missing' ? `There is no MCSR Ranked player called “${aim}”.` : e.kind ? e.message : 'Something went wrong on this page. Try again.'); }
    draw();
  }

  // ---------- matches ----------
  const logInfo = ({ match: m, seed, bastion }, rank) => ({ rank: rank ?? ownRank() ?? 0, seed, bastion, end: m.result.time });
  function matches() {
    const items = matching(rowsOf(state), filters).map((row) => {
      const { match: m, foe, won, lost } = row, g = grades().match(row), e = eloAfter(m), slow = MatchLog.slowest(state.details.get(m.id)[state.user.uuid] || [], logInfo(row, row.rank)), word = won ? 'Won' : lost ? 'Lost' : 'Draw', body = h('div', { class: 'duel' });
      return h('details', { class: `match ${word.toLowerCase()}`, ontoggle: (ev) => { if (ev.target.open && !body.firstChild) body.append(duel(row)); } },
        h('summary', {}, h('span', { class: `thumb ${(m.seedType || '').toLowerCase()}`, style: { 'background-image': m.seedType ? scene(m.seedType) : 'none' } }), h('span', { class: 'result' }, word), g ? badge(g.letter) : h('span', {}),
          h('span', { class: 'foe' }, foe ? foe.nickname : 'Unknown player', h('small', {}, `${title(m.seedType)}, ${title(m.bastionType)} bastion`)),
          h('span', { class: 'slowest' }, slow ? [h('small', {}, 'Lost most'), `${slow.name} `, h('span', { class: 'cost' }, `+${time(slow.lost)}`)] : [h('small', {}, 'Lost most'), 'Nothing big']),
          h('span', { class: 'num outcome' }, !won && !lost ? '' : m.forfeited ? 'Forfeit' : time(m.result.time)), h('span', { class: 'num extra outcome' }, e ? (e.change >= 0 ? '+' : '−') + Math.abs(e.change) : ''), h('span', { class: 'num extra muted' }, day(m.date))), body);
    });
    return [filterBar(true), h('section', { class: 'glass' }, h('h2', {}, 'Your matches'), h('p', { class: 'muted' }, 'Open a match to see, step by step, where you lost time.'), items.length ? items : h('p', {}, 'No matches fit these filters.'))];
  }
  // The breakdown at the top of an open match. It starts from the main moments and fills in the small steps once the full log is here.
  function autopsy(row) {
    const { match: m, foe, won, lost } = row, me = state.user, box = h('div', {}), main = state.details.get(m.id);
    const show = (logs, full, note) => box.replaceChildren(MatchLog.view({ mine: logs[me.uuid] || [], theirs: (foe && logs[foe.uuid]) || [], me: me.nickname, foe: foe && foe.nickname, info: logInfo(row, row.rank), foeInfo: logInfo(row, row.foeRank), won, lost, forfeited: m.forfeited, full }), note ? h('p', { class: 'muted small', role: 'status' }, note) : '');
    const saved = Api.savedLog(m.id);
    if (saved) show(saved, true); else {
      show(main, false, 'Reading the full match log…');
      Api.log(m.id).then((l) => show(l, true), (e) => { if (!e.kind) console.error(e); show(main, false, `The small steps are missing. ${e.kind ? e.message : 'Try again later.'}`); }).finally(showBudget);
    }
    return box;
  }
  function duel(row) {
    const { match: m, foe, elo, foeElo, runs, foeRuns } = row;
    const graded = (name, side) => { const g = grades().match(side); return g && h('span', {}, badge(g.letter, 'small'), ` ${name}, against ${Splits.rankLabel(side.elo)} players`); };
    const events = state.details.get(m.id), last = (uuid) => { const runs = Splits.parseRuns((uuid && events[uuid]) || []); return { run: runs[runs.length - 1], resets: runs.length - 1 }; };
    const me = last(state.user.uuid), them = last(foe && foe.uuid);
    const resets = [[state.user.nickname, me], [foe && foe.nickname, them]].filter(([n, r]) => n && r.resets).map(([n, r]) => `${n} reset ${r.resets === 1 ? 'once' : r.resets + ' times'}`);
    return h('div', {}, autopsy(row), h('h3', { class: 'group' }, 'Split by split'), h('p', { class: 'duel-grades' }, graded('You', { elo, runs }), foe && graded(foe.nickname, { elo: foeElo, runs: foeRuns })), h('table', { class: 'grid' }, head(['Split', 'You', foe ? who(foe) : 'Opponent', 'Gap']), h('tbody', {}, STAGES.map((s, i) => {
      const a = me.run.splits[i], b = them.run.splits[i], gap = a != null && b != null ? a - b : null;
      return h('tr', {}, h('th', { scope: 'row' }, s.name), h('td', { class: 'num' }, time(a)), h('td', { class: 'num' }, time(b)), h('td', { class: 'num' }, gap == null ? '–' : h('span', { class: gap >= 500 ? 'bad' : 'good' }, signed(gap))));
    }))), resets.length > 0 && h('p', { class: 'muted' }, `${resets.join('. ')}. Times shown are from the last run.`), foe && h('p', {}, h('a', { href: link(foe.nickname) }, `Look up ${foe.nickname}`)));
  }

  // ---------- guides ----------
  // Shown to everyone at #/guides, and on a player's own tab with their level and picks filled in.
  let chosenLevel = null;
  const finishedSteps = () => Api.read('steps') || [];
  function levelOf(user) {
    const elo = user.eloRate, runs = (user.total.completions && user.total.completions.ranked) || 0;
    return elo == null || elo < RANKS[1].min || !runs ? 0 : elo < RANKS[3].min ? 1 : 2;
  }
  // One guide for each of the best fixes. A slow bastion split goes to the routes of the bastion that costs the most time.
  function picks(level) {
    const c = coach();
    if (c.few) return [];
    return c.ideas.filter((i) => i.kind !== 'forfeit' && i.gain >= 0.005).slice(0, 3).map((idea) => {
      const id = Library.PICKS[idea.stage][idea.focus][level], type = explain(idea, c).picture, bastion = idea.stage === 2 && idea.focus === 'quicker' && BASTIONS.includes(type.toUpperCase());
      return { guide: bastion ? { id: type, title: `${title(type)} routes`, level } : Library.entry(id, level), reason: `${ideaName(idea)}: ${winsText(idea.gain)}` };
    });
  }
  function guideContext(redraw, extra) {
    return { ...extra, lang: Api.read('craft-language') || 'en_us', onLang: (id) => { Api.write('craft-language', id); redraw(); }, done: finishedSteps(), onLevel: (i) => { chosenLevel = i; redraw(); },
      onDone: (id) => { const done = finishedSteps(); Api.write('steps', done.includes(id) ? done.filter((d) => d !== id) : [...done, id]); redraw();
        // The finished step may have folded up, so keyboard users move on to the next open one.
        const button = main.querySelector(`[name="done-${id}"]`), next = main.querySelector('.guide[open] summary'); if (!button.closest('details').open && next) next.focus(); } };
  }
  function guides() {
    const own = levelOf(state.user), level = chosenLevel ?? own, rank = state.user.eloRate == null ? 'unranked' : Splits.rankLabel(state.user.eloRate);
    return GuidePages.page(guideContext(render, { level, topic: state.topic, link: (id) => link(state.name, 'guides', id), picks: picks(level),
      playerText: own ? `${state.user.nickname} is ${rank}, so the basics are folded away. Pick another level if that doesn’t fit.` : `${state.user.nickname} is ${rank}, so we start from the beginning. Pick another level if that doesn’t fit.` }));
  }
  function guidesPage(topic) {
    const draw = () => {
      const held = document.activeElement && document.activeElement.name, t = topic && GuidePages.topicOf(topic);
      document.title = `Guides${t ? ': ' + t.name : ''} | ${NAME}`;
      main.replaceChildren(...GuidePages.page(guideContext(draw, { level: chosenLevel ?? 0, topic, top: true, link: (id) => '#/guides/' + id })).flat(Infinity).filter(Boolean));
      const again = held && main.querySelector(`[name="${held}"]`); if (again) again.focus();
      showBudget();
    };
    draw(); GuidePages.reveal(topic);
  }

  const PAGES = { overview, splits, seeds: typePage('seed'), bastions: typePage('bastion'), progress, goals, versus, network, matches, guides };

  // ---------- start ----------
  document.documentElement.style.setProperty('--wall', `url(${Art.wall})`);
  document.documentElement.style.setProperty('--lens', `url(${Art.lens})`);
  Art.chain.forEach((art, i) => document.documentElement.style.setProperty(i ? '--chain-down' : '--chain', `url(${art})`));
  document.getElementById('sample-note').textContent = SAMPLE.built ? `${(SAMPLE.all || SAMPLE.matches).toLocaleString()} matches in our database, last updated ${SAMPLE.built}.` : '';
  document.getElementById('top-search').addEventListener('submit', onSearch);
  document.querySelector('.skip').addEventListener('click', (e) => { e.preventDefault(); main.focus(); });
  // Back to the top for another page or player, but not when moving between guide topics or picking another opponent.
  const place = () => location.hash.split('/').slice(1, 4).join('/').replace(/^guides.*/, 'guides');
  let lastPlace = place();
  addEventListener('hashchange', () => { UI.hideTip(); const now = place(); if (now !== lastPlace) scrollTo(0, 0); lastPlace = now; route(); });
  setInterval(showBudget, 30e3);
  route();
  Account.start({ draw: () => drawAccount(), book: (uuid) => { if (state && state.ready && state.user.uuid === uuid) { state.book = null; award(); if (/^#\/player\//.test(location.hash)) render(); } } });
})();
