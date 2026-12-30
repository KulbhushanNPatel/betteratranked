// Turns match events into split times. The same code reads your matches and the rank samples,
// so both sides of every comparison are measured identically.
(function () {
  // tools/collect.ps1 reads this list and LOG_TYPES from here. 10 = finished the match.
  const EVENT_CODES = {
    'story.enter_the_nether': 0,
    'nether.find_bastion': 1,
    'nether.find_fortress': 2,
    'projectelo.timeline.blind_travel': 3,
    'story.follow_ender_eye': 4,
    'story.enter_the_end': 5,
    'projectelo.timeline.dragon_death': 6,
    'projectelo.timeline.reset': 7,
    'projectelo.timeline.death': 8,
    'projectelo.timeline.forfeit': 9,
  };
  // Everything a full match log can show. The first 11 are the codes above, so the short lists above are also valid logs.
  // Left out on purpose: events that always come together with another one, and "adventure.root", which can mean a kill or a death.
  const LOG_TYPES = [...Object.keys(EVENT_CODES), 'finish', 'story.root', 'story.mine_stone', 'story.smelt_iron', 'story.iron_tools', 'story.lava_bucket', 'story.form_obsidian', 'story.obtain_armor', 'story.mine_diamond', 'husbandry.root',
    'nether.loot_bastion', 'nether.obtain_crying_obsidian', 'nether.distract_piglin', 'adventure.kill_a_mob', 'nether.obtain_blaze_rod', 'adventure.sleep_in_bed', 'projectelo.timeline.death_spawnpoint', 'projectelo.timeline.disconnect',
    'adventure.shoot_arrow', 'story.upgrade_tools', 'nether.charge_respawn_anchor', 'adventure.ol_betsy'];
  const RESET = 7, DEATH = 8, FORFEIT = 9, FINISH = 10, DRAGON = 6;

  const STAGES = [
    { name: 'Overworld', help: 'Start of the run until you enter the Nether' },
    { name: 'Find bastion', help: 'Entering the Nether until you reach the bastion' },
    { name: 'Bastion', help: 'Reaching the bastion until you reach the fortress' },
    { name: 'Fortress', help: 'Reaching the fortress until you leave the Nether for the blind' },
    { name: 'Blind', help: 'Leaving the Nether until you find the stronghold' },
    { name: 'Stronghold', help: 'Finding the stronghold until you enter the End' },
    { name: 'The End', help: 'Entering the End until the dragon dies' },
  ];

  const RANKS = [
    { name: 'Coal', min: 0, steps: [0, 400, 500] },
    { name: 'Iron', min: 600, steps: [600, 700, 800] },
    { name: 'Gold', min: 900, steps: [900, 1000, 1100] },
    { name: 'Emerald', min: 1200, steps: [1200, 1300, 1400] },
    { name: 'Diamond', min: 1500, steps: [1500, 1650, 1800] },
    { name: 'Netherite', min: 2000, steps: [2000] },
  ];

  function rankIndex(elo) {
    if (elo == null) return null;
    let i = 0;
    while (i + 1 < RANKS.length && elo >= RANKS[i + 1].min) i++;
    return i;
  }

  // Every division counted from the bottom: 0 is Coal I, 15 is Netherite.
  const DIVISIONS = RANKS.flatMap((r) => r.steps);
  function divisionIndex(elo) {
    if (elo == null) return null;
    let i = 0;
    while (i + 1 < DIVISIONS.length && elo >= DIVISIONS[i + 1]) i++;
    return i;
  }

  function rankLabel(elo) {
    if (elo == null) return 'Unranked';
    const rank = RANKS[rankIndex(elo)];
    if (rank.steps.length === 1) return rank.name;
    return rank.name + ' ' + 'I'.repeat(rank.steps.filter((s) => elo >= s).length);
  }

  // Logo file for an Elo, such as images/ranks/iron-2.png. Netherite has no divisions.
  function rankLogo(elo) {
    const file = elo == null ? 'unrated' : rankLabel(elo).toLowerCase().replace(/ (i+)$/, (_, i) => '-' + i.length);
    return `images/ranks/${file}.png`;
  }

  // Flat list [code, ms, code, ms, ...] for one player in one match.
  function compact(match, uuid) {
    const events = (match.timelines || [])
      .filter((t) => t.uuid === uuid && t.type in EVENT_CODES)
      .sort((a, b) => a.time - b.time)
      .flatMap((t) => [EVENT_CODES[t.type], t.time]);
    for (const c of match.completions || []) if (c.uuid === uuid) events.push(FINISH, c.time);
    return events;
  }

  // The same list with every small step in it.
  function fullLog(match, uuid) {
    const events = (match.timelines || []).filter((t) => t.uuid === uuid).map((t) => [LOG_TYPES.indexOf(t.type), t.time]).filter((e) => e[0] >= 0);
    for (const c of match.completions || []) if (c.uuid === uuid) events.push([FINISH, c.time]);
    return events.sort((a, b) => a[1] - b[1]).flat();
  }

  // One match can hold several runs, because a reset starts the split timer again.
  function parseRuns(events) {
    const runs = [];
    let run;
    const begin = (base) => { run = { base, at: {}, stage: 0, reached: 1, died: 0, quit: 0, end: null, out: null }; };
    // How a run stopped: which split, how long into it, and whether it was a reset or a forfeit.
    const stop = (how, time) => { run.quit |= 1 << run.stage; run.out = { how, stage: run.stage, spent: time - (run.stage ? run.at[run.stage - 1] : run.base), time }; };
    const close = () => { run.splits = splitTimes(run); runs.push(run); };
    begin(0);
    for (let i = 0; i < events.length; i += 2) {
      const code = events[i], time = events[i + 1];
      if (code === RESET) {
        if (run.end == null) stop('reset', time);
        close();
        begin(time);
      } else if (code === DRAGON || code === FINISH) {
        if (run.end == null) run.end = time;
      } else if (run.end != null) {
        continue;
      } else if (code === DEATH) {
        run.died |= 1 << run.stage;
      } else if (code === FORFEIT) {
        stop('forfeit', time);
      } else if (!(code in run.at)) {
        run.at[code] = time;
        run.stage = Math.max(run.stage, code + 1);
        run.reached |= 1 << (code + 1);
      }
    }
    close();
    return runs;
  }

  function splitTimes(run) {
    const at = run.at;
    const between = (a, b) => (a != null && b != null && b >= a ? b - a : null);
    const out = [
      between(run.base, at[0]), between(at[0], at[1]), between(at[1], at[2]), between(at[2], at[3]),
      between(at[3], at[4]), between(at[4], at[5]), between(at[5], run.end),
    ];
    // Fortress found before the bastion: the three Nether splits overlap, so none are usable.
    if (at[2] != null && (at[1] == null || at[2] < at[1])) out[1] = out[2] = out[3] = null;
    return out;
  }

  function quantile(sorted, q) {
    if (!sorted.length) return null;
    const pos = (sorted.length - 1) * q, lo = Math.floor(pos);
    const hi = Math.min(lo + 1, sorted.length - 1);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }

  // Per stage: typical time, middle half of times, and how often a run failed there.
  function summarise(runs) {
    return STAGES.map((_, s) => {
      const times = runs.map((r) => r.splits[s]).filter((t) => t != null).sort((a, b) => a - b);
      const visits = runs.filter((r) => (r.reached >> s) & 1);
      const failed = visits.filter((r) => ((r.died | r.quit) >> s) & 1).length;
      return {
        n: times.length,
        median: quantile(times, 0.5), low: quantile(times, 0.25), high: quantile(times, 0.75),
        best: times.length ? times[0] : null,
        visits: visits.length,
        deaths: visits.filter((r) => (r.died >> s) & 1).length,
        failRate: visits.length ? failed / visits.length : null,
      };
    });
  }

  const MIN_SAMPLES = 8;

  // 0-100. Up to 70 points for time (your biggest gap, or a minute if that is larger, = 70) and
  // up to 30 for failing more often (25 percentage points more = 30).
  function compare(mine, theirs) {
    const isEnough = (s) => mine[s].n >= MIN_SAMPLES && theirs[s].n >= MIN_SAMPLES;
    const worstGap = Math.max(60000, ...STAGES.map((_, s) => (isEnough(s) ? mine[s].median - theirs[s].median : 0)));
    return STAGES.map((stage, s) => {
      const a = mine[s], b = theirs[s];
      const enough = isEnough(s);
      // Whole seconds, so the gap always equals the two times shown next to it.
      const seconds = (ms) => Math.round(ms / 1000);
      const gap = a.median != null && b.median != null ? (seconds(a.median) - seconds(b.median)) * 1000 : null;
      const failGap = a.failRate != null && b.failRate != null ? a.failRate - b.failRate : null;
      const clamp = (x) => Math.max(0, Math.min(1, x));
      const score = enough ? Math.round(clamp(gap / worstGap) * 70 + clamp(failGap / 0.25) * 30) : null;
      return { stage, index: s, mine: a, theirs: b, enough, gap, failGap, score };
    });
  }

  window.Splits = { STAGES, RANKS, MIN_SAMPLES, DIVISIONS, rankIndex, divisionIndex, rankLabel, rankLogo, LOG_TYPES, compact, fullLog, parseRuns, summarise, compare, quantile };
})();
