// Shows where time was lost in one match, step by step.
// Every step is compared with when players of the same rank usually get there, counted from the start of the split and on the same
// seed or bastion type (data/steps.js). "Lost" at a step is how much further behind that you are than at the step before.
(function () {
  const { h, time, signed, icon } = UI;
  const { STAGES, RANKS, LOG_TYPES } = Splits;
  const STEPS = window.MCSR_STEPS || {};
  const RESET = 7, DEATH = 8, FORFEIT = 9, FINISH = 10, BLIND = 3, DRAGON = 6;
  const NOTABLE = 5000, SLOW = 10000;
  // What each code in a log means, in the order of Splits.LOG_TYPES.
  const NAMES = ['Entered the Nether', 'Reached the bastion', 'Reached the fortress', 'Left the Nether for the blind', 'Reached the stronghold', 'Entered the End', 'Killed the dragon', 'Reset', 'Died', 'Gave up', 'Finished',
    'Got a crafting table', 'Got cobblestone', 'Got iron', 'Got an iron pickaxe', 'Filled a lava bucket', 'Got obsidian', 'Got iron armour', 'Got a diamond', 'Ate something', 'Opened a bastion chest', 'Got crying obsidian',
    'Distracted a piglin with gold', 'Killed a mob', 'Got a blaze rod', 'Slept in a bed', 'Died, back at the spawn point', 'Disconnected', 'Hit something with an arrow', 'Made a stone pickaxe', 'Charged a respawn anchor', 'Fired a crossbow'];
  // Steps that most runs have, by split. Must match tools/collect.ps1.
  const JUDGED = { 0: [14, 15], 2: [20, 21], 3: [24] };
  const STARTS = ['start', 'Nether', 'bastion', 'fortress', 'blind', 'stronghold', 'the End', 'dragon'];
  const SHORT = { 14: 'iron pickaxe', 15: 'lava', 20: 'first chest', 21: 'crying obsidian', 24: 'blaze rod' };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  // Usual times for a split: the same seed or bastion type if there are enough runs, otherwise all of them.
  function usualFor({ rank, seed, bastion }, stage) {
    const kind = stage === 0 ? seed : stage === 2 ? bastion : null, group = STEPS[`${rank}|${stage}|${kind}`] || STEPS[`${rank}|${stage}|all`];
    if (!group) return null;
    const steps = {};
    for (const code of JUDGED[stage] || []) { const s = group[LOG_TYPES[code]]; if (s && s[1] >= group.end[1] * 0.4) steps[code] = s[0]; }
    return { end: group.end[0], steps };
  }

  // log: flat list [code, ms, ...]. info: { rank, seed, bastion, end }, where end is when the match ended.
  function analyse(log, info) {
    const parts = [], losses = [];
    let part, runStart = 0, odd = false, over = false;
    const open = (stage, start) => { part = { stage, start, runStart, steps: [], end: null, how: null, judged: false }; parts.push(part); };
    const close = (how, at) => { part.how = how; part.end = at; part.judged = !odd; };
    open(0, 0);
    for (let i = 0; i < log.length; i += 2) {
      const code = log[i], at = log[i + 1];
      if (code === RESET) { if (!over) close('reset', at); runStart = at; odd = over = false; open(0, at); continue; }
      if (over) continue;
      if (code === DRAGON || code === FINISH) { part.steps.push({ code, at }); close('done', at); over = true; continue; }
      part.steps.push({ code, at });
      if (code === FORFEIT) { close('forfeit', at); over = true; } else if (code <= 5) {
        // Fortress before bastion: the three Nether splits overlap, so none of them are judged.
        if (code !== part.stage) odd = true;
        if (code + 1 > part.stage) { close('done', at); if (code === BLIND) odd = false; open(code + 1, at); }
      }
    }
    if (!part.how) close('over', Math.max(info.end || 0, part.start));

    for (const p of parts) {
      const usual = p.judged && usualFor(info, p.stage), took = p.end - p.start;
      if (p.how === 'reset') losses.push({ lost: p.end - p.runStart, text: 'The run you reset', note: `Everything up to ${time(p.end)} had to be played again.`, stage: p.stage, whole: true });
      if (!usual) continue;
      const thrown = parts.some((q) => q.how === 'reset' && q.runStart === p.runStart), add = (from, to, lost) => { if (!thrown && lost >= NOTABLE) losses.push({ lost, stage: p.stage, text: `${cap(from)} ${to}` }); };
      let before = 0, from = STARTS[p.stage];
      const seen = new Set();
      for (const s of p.steps) {
        if (usual.steps[s.code] == null || seen.has(s.code)) continue;
        seen.add(s.code);
        const behind = s.at - p.start - usual.steps[s.code];
        s.lost = behind - before; add(from, `to ${SHORT[s.code]}`, s.lost); before = behind; from = SHORT[s.code];
      }
      const behind = took - usual.end;
      p.usual = usual.end;
      if (p.how === 'done') { p.gap = behind; const last = p.steps[p.steps.length - 1]; last.lost = behind - before; add(from, `to ${STARTS[p.stage + 1]}`, last.lost); } else if (p.how !== 'reset' && behind > 0) { p.gap = behind; add(from, p.how === 'forfeit' ? 'until you gave up' : 'until the match ended', behind - Math.max(0, before)); }
    }
    losses.sort((a, b) => b.lost - a.lost);
    return { parts, losses };
  }
  // The split that cost the most, for the list of matches. Works with the main moments alone.
  function slowest(log, info) {
    const { parts, losses } = analyse(log, info), reset = losses.find((l) => l.whole), kept = parts.filter((p) => p.gap >= SLOW && !parts.some((q) => q.how === 'reset' && q.runStart === p.runStart)).sort((a, b) => b.gap - a.gap)[0];
    if (reset && (!kept || reset.lost > kept.gap)) return { name: 'Reset', lost: reset.lost };
    return kept ? { name: STAGES[kept.stage].name, lost: kept.gap } : null;
  }

  // When the lead changed for the last time. Whoever is in a later split is ahead.
  function lead(mine, theirs, end) {
    const stageAt = (log, t) => { let s = 0; for (let i = 0; i < log.length && log[i + 1] <= t; i += 2) if (log[i] === RESET) s = 0; else if (log[i] <= 6) s = Math.max(s, log[i] + 1); return s; };
    const moments = [[mine, 1], [theirs, -1]].flatMap(([log, who]) => { const out = []; for (let i = 0; i < log.length; i += 2) if (log[i] <= RESET && log[i + 1] < end) out.push({ at: log[i + 1], code: log[i], who }); return out; }).sort((a, b) => a.at - b.at);
    let sign = 0, flip = null;
    for (const m of moments) { const now = Math.sign(stageAt(mine, m.at) - stageAt(theirs, m.at)); if (now !== sign && now) flip = m; sign = now; }
    return { sign, flip, stage: stageAt(mine, end - 1) };
  }
  function story({ mine, theirs, end, won, lost, forfeited, foe }) {
    const { sign, flip, stage } = lead(mine, theirs, end), name = foe || 'Your opponent', did = flip && `${flip.who > 0 ? 'you' : sign < 0 ? 'they' : name} ${NAMES[flip.code].replace(/^./, (c) => c.toLowerCase())}`;
    if (!won && !lost) return sign === 0 ? `A draw, with both of you ${where(stage)}.` : `A draw, although ${sign > 0 ? 'you were' : `${name} was`} ahead.`;
    if (sign === 0 && stage === 7) return `You both killed the dragon, but ${won ? 'you' : name} finished first.`;
    if (sign === 0 && won && forfeited) return `${name} gave up while you were both ${where(stage)}.`;
    if (flip && flip.code === DRAGON && sign > 0 === won) return `It was open until ${time(flip.at)}, when ${sign > 0 ? 'you' : name} killed the dragon.`;
    if (sign === 0) return lost && forfeited ? `You were level when you gave up, both ${where(stage)}.` : `It was close. You were both ${where(stage)} when the match ended.`;
    if (sign > 0) return lost ? (forfeited ? 'You were ahead when you gave up.' : `You were ahead until the end, but ${name} finished first.`) : `You got ahead for good at ${time(flip.at)}, when ${did}.`;
    return won ? `${name} was ahead, but you still won.` : `${name} got ahead for good at ${time(flip.at)}, when ${did}.`;
  }
  const where = (stage) => ['in the Overworld', 'on the way to the bastion', 'in the bastion', 'in the fortress', 'on the way to the stronghold', 'in the stronghold', 'in the End', 'done'][stage];

  // ---------- drawing ----------
  // Coloured from 10 seconds and 15% of the usual time, so ordinary differences stay grey.
  const tone = (p) => { const big = Math.max(SLOW, (p.usual || 0) * 0.15); return p.how === 'reset' ? 'gone' : p.gap == null ? '' : p.gap >= big ? 'slow' : p.how === 'done' && p.gap <= -big ? 'fast' : ''; };
  const about = (p) => `${STAGES[p.stage].name} ${time(p.end - p.start)}${p.how === 'reset' ? ', then reset' : p.how === 'forfeit' ? ', then gave up' : p.how === 'over' ? ', not finished' : ''}${p.gap == null || Math.abs(p.gap) < 500 ? '' : `, ${time(Math.abs(p.gap))} ${p.gap > 0 ? 'slower' : 'faster'} than usual`}`;
  function lane(name, { parts }, end) {
    const x = (t) => (Math.min(t, end) / end) * 100, deaths = parts.flatMap((p) => p.steps).filter((s) => s.code === DEATH);
    return h('div', { class: 'lane' }, h('span', { class: 'name' }, name), h('div', { class: 'lane-track', role: 'img', 'aria-label': `${name}: ${parts.map(about).join('. ')}.${deaths.length ? ` Died at ${deaths.map((d) => time(d.at)).join(', ')}.` : ''}` },
      parts.filter((p) => p.end > p.start).map((p) => { const w = x(p.end) - x(p.start); return h('span', { class: `leg ${tone(p)}`, 'data-tip': about(p), style: { left: x(p.start) + '%', width: w + '%' } }, w > 7 && h('img', { src: Art.stages[p.stage], alt: '' })); }),
      deaths.map((d) => h('span', { class: 'death', 'data-tip': `Died at ${time(d.at)}`, style: { left: x(d.at) + '%' } }, '×'))));
  }
  function fullLog(mine, theirs, foe) {
    const last = new Map(); for (const p of theirs.parts) for (const s of p.steps) last.set(s.code, s.at);
    return h('details', {}, h('summary', {}, 'Every step'), h('table', { class: 'grid steps' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Step'), h('th', { scope: 'col', class: 'num' }, 'You'), h('th', { scope: 'col', class: 'num' }, 'Lost or gained'), h('th', { scope: 'col', class: 'num' }, 'Opponent'))),
      mine.parts.map((p) => h('tbody', {}, h('tr', { class: 'part' }, h('th', { scope: 'rowgroup', colspan: 4 }, h('span', { class: 'with-icon' }, icon(Art.stages[p.stage], 'slot small'), STAGES[p.stage].name))),
        p.steps.map((s) => h('tr', {}, h('th', { scope: 'row' }, NAMES[s.code]), h('td', { class: 'num' }, time(s.at)), h('td', { class: 'num' }, s.lost == null ? '' : h('span', { class: s.lost >= NOTABLE ? 'bad' : s.lost <= -NOTABLE ? 'good' : null }, signed(s.lost))), h('td', { class: 'num' }, time(last.get(s.code))))),
        p.how === 'reset' && h('tr', {}, h('th', { scope: 'row' }, 'Reset'), h('td', { class: 'num' }, time(p.end)), h('td', {}), h('td', {}))))),
      h('p', { class: 'muted small' }, `Times are on the match clock. If ${foe || 'your opponent'} reset, you see the last run.`));
  }

  // m: { mine, theirs, me, foe, info, foeInfo, won, lost, forfeited, full }. `full` is false when only the main moments are known.
  function view(m) {
    const a = analyse(m.mine, m.info), b = analyse(m.theirs, m.foeInfo), top = a.losses.slice(0, 3), group = RANKS[m.info.rank].name;
    return h('div', { class: 'autopsy' }, h('h3', {}, 'Where you lost time'),
      m.theirs.length > 0 && h('p', {}, story({ ...m, end: m.info.end })),
      top.length ? h('ol', { class: 'losses' }, top.map((l) => h('li', {}, icon(Art.stages[l.stage], 'slot small'), h('div', {}, h('strong', {}, l.text), l.note && h('p', { class: 'small' }, l.note)), h('span', { class: 'cost' }, l.whole ? time(l.lost) : `+${time(l.lost)}`)))) : h('p', {}, `Nowhere. You kept up with ${group} players the whole way.`),
      h('div', { class: 'race' }, lane(m.me, a, m.info.end), m.theirs.length > 0 && lane(m.foe || 'Opponent', b, m.info.end)),
      h('p', { class: 'key small', 'aria-hidden': 'true' }, h('span', { class: 'leg slow' }), ' Slower ', h('span', { class: 'leg fast' }), ' Faster ', h('span', { class: 'leg' }), ' About usual ', h('span', { class: 'leg gone' }), ' Reset ', h('b', { class: 'cross' }, '×'), ' Death'),
      h('p', { class: 'muted small' }, `Compared with when ${group} players usually get there on the same seed and bastion type.`),
      m.full && fullLog(a, b, m.foe));
  }
  // The part of a split where a player usually loses the most, over many matches: [{ log, info }]. Only for splits with steps in between,
  // and only if one part costs 5 seconds or more and most of what they lose there. Gives { from, to, code, lost, n } or null.
  const REACH = ['the start', 'entering the Nether', 'reaching the bastion', 'reaching the fortress', 'leaving the Nether'], GOT = { 14: 'your iron pickaxe', 15: 'your lava bucket', 20: 'your first chest', 21: 'your first crying obsidian', 24: 'your first blaze rod' };
  function habit(matches, stage) {
    if (!JUDGED[stage]) return null;
    const found = new Map();
    for (const { log, info } of matches) for (const p of analyse(log, info).parts) {
      if (p.stage !== stage || p.how !== 'done' || p.gap == null) continue;
      let from = REACH[stage];
      for (const s of p.steps) {
        if (s.lost == null) continue;
        const to = GOT[s.code] || REACH[stage + 1], key = `${from}|${to}`;
        if (!found.has(key)) found.set(key, { from, to, code: s.code, all: [] });
        found.get(key).all.push(s.lost); from = to;
      }
    }
    const parts = [...found.values()].filter((x) => x.all.length >= 8).map((x) => ({ from: x.from, to: x.to, code: x.code, n: x.all.length, lost: Splits.quantile(x.all.sort((a, b) => a - b), 0.5) })).sort((a, b) => b.lost - a.lost);
    return parts.length > 1 && parts[0].lost >= 5000 && parts[0].lost >= 0.6 * parts.reduce((a, x) => a + Math.max(0, x.lost), 0) ? parts[0] : null;
  }

  window.MatchLog = { analyse, slowest, habit, view, NAMES };
})();
