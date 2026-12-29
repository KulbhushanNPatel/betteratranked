// The sums behind the Goals page: did a fix work, and how far is a rank goal. Advancements are in js/advancements.js.
// Nothing here touches the page. A "side" is one match from the player's view: { match, runs, foeRuns, won, lost, rank, foeRank }.
(function () {
  const { RANKS, STAGES } = Splits;

  // ---------- did it work? ----------
  // Matches before and after starting on a fix are compared on what the fix is about: runs lost there, time taken, or matches given up.
  // The split was picked because it was going badly, so some of the improvement comes by itself. To allow for that, the "before" side
  // is first pulled towards what is normal for the rank, with the weight of 20 extra runs.
  // Tested on random matches from the rank sample: when nothing changed, one check still says "worked" 10 to 13% of the time, and one of the
  // first two checks does so 18% of the time. A split that got 20% faster
  // is recognised in about 1 of 2 cases after 20 matches and 2 of 3 after 40, and half as many failed runs in 1 of 3 and just under half.
  const AIM = 20, LEAST = 5, PRIOR = 20, SURE = 0.93, LIKELY = 0.8;
  const gaveUp = (side) => { const last = side.runs[side.runs.length - 1]; return side.lost && last.out && last.out.how === 'forfeit'; };
  function measure(sides, kind, stage) {
    if (kind === 'forfeit') return { visits: sides.length, fails: sides.filter(gaveUp).length, times: [] };
    const runs = sides.flatMap((s) => s.runs), sum = Splits.summarise(runs)[stage];
    return { visits: sum.visits, fails: Math.round((sum.failRate || 0) * sum.visits), times: runs.map((r) => r.splits[stage]).filter((t) => t != null) };
  }
  // What is normal for the rank, small enough to save with the fix.
  function normal(sides, kind, stage) {
    const m = measure(sides, kind, stage), sorted = m.times.sort((a, b) => a - b);
    return { fail: m.visits ? m.fails / m.visits : 0.2, times: sorted.length >= PRIOR ? Array.from({ length: PRIOR }, (_, i) => Math.round(Splits.quantile(sorted, (i + 0.5) / PRIOR))) : [] };
  }
  // How likely it is that the real rate went down, not just this handful of matches.
  function chanceFewer(before, after, base) {
    const a = (before.fails + PRIOR * base.fail) / (before.visits + PRIOR), b = (after.fails + 0.5) / (after.visits + 1);
    return Grades.under((a - b) / Math.sqrt((a * (1 - a)) / (before.visits + PRIOR) + (b * (1 - b)) / (after.visits + 1)));
  }
  // The same for times: how often a new time beats an old one, and how far that is from a coin flip.
  function chanceFaster(before, after, base) {
    const old = [...before.times, ...base.times], n = old.length, m = after.times.length;
    let wins = 0; for (const x of after.times) for (const y of old) wins += x < y ? 1 : x === y ? 0.5 : 0;
    return Grades.under((wins - (n * m) / 2) / Math.sqrt((n * m * (n + m + 1)) / 12));
  }
  function judge(fix, after, matches) {
    const byTime = fix.focus === 'quicker', n = byTime ? after.times.length : after.visits;
    if (matches < AIM) return { verdict: 'early', n };
    if (n < LEAST) return { verdict: 'few', n };
    const chance = byTime ? chanceFaster(fix.before, after, fix.base) : chanceFewer(fix.before, after, fix.base);
    return { verdict: chance >= SURE ? 'worked' : chance >= LIKELY ? 'likely' : chance <= 1 - SURE ? 'worse' : 'unclear', chance, n };
  }
  // sides: newest first. ago: how many of them were already played while working on it.
  function start({ kind, stage, focus, name }, sides, rankSides, ago = 0) {
    const since = sides[ago] ? sides[ago].match.id : 0;
    return { kind, stage, focus: kind === 'forfeit' ? 'safer' : focus, name, since, ago, started: Date.now(), matches: sides.length - ago, before: measure(sides.slice(ago), kind, stage), base: normal(rankSides, kind, stage) };
  }
  // The answer only changes every 20 matches. Judging again after every match would give luck many more chances to look like progress.
  // list: every listed match, sides: the ones read in full, both newest first.
  function check(fix, sides, list) {
    const since = sides.filter((s) => s.match.id > fix.since), rounds = Math.floor(since.length / AIM), judged = rounds ? since.slice(since.length - rounds * AIM) : since, after = measure(judged, fix.kind, fix.stage);
    return { ...fix, after, played: since.length, judged: judged.length, listed: list.filter((m) => m.id > fix.since).length, ...judge(fix, after, judged.length) };
  }

  // ---------- rank goal ----------
  // The next division, then the first step of every rank above.
  function choices(elo) {
    const steps = RANKS.flatMap((r) => r.steps), next = steps.find((s) => s > elo);
    return next == null ? [] : [...new Set([next, ...RANKS.map((r) => r.min).filter((m) => m > elo)])];
  }
  // How many more wins than losses it takes, and roughly how many matches at the current win rate.
  function distance(elo, goal, changes) {
    const real = changes.filter((c) => c), size = real.length >= 5 ? real.reduce((a, c) => a + Math.abs(c), 0) / real.length : 20;
    const recent = real.slice(0, 50), rate = recent.length >= 20 ? recent.filter((c) => c > 0).length / recent.length : null, wins = Math.ceil((goal - elo) / size);
    return { wins, rate, matches: rate != null && rate > 0.52 ? Math.ceil(wins / (2 * rate - 1)) : null, n: recent.length };
  }
  // Each split against players of the goal rank. Small gaps count as ready.
  function gaps(mine, theirs) {
    return STAGES.map((_, s) => {
      const a = mine[s], b = theirs[s], enough = a.n >= LEAST && b.n >= Splits.MIN_SAMPLES;
      const slower = enough ? a.median - b.median : null, failing = a.visits >= LEAST && b.visits ? a.failRate - b.failRate : null;
      return { stage: s, mine: a, theirs: b, enough, slower: slower > 3000 ? slower : 0, failing: failing > 0.05 ? failing : 0 };
    });
  }

  // ---------- potential ----------
  // Every split as fast as the player manages about 1 time in 10, added up. The single best split isn't used, because one lucky moment
  // in each split adds up to a run nobody could play. On eight tested players this landed 2 to 23% under their real best time.
  // A split with fewer than 10 runs is estimated: the player's usual time, sped up as much as their rank speeds up on a good day.
  // With fewer than 3 runs, it is their rank's own good time. mine and rank: lists of times for each split.
  const GOOD_DAY = 0.1, ENOUGH = 10;
  function potential(mine, rank) {
    const sort = (l) => [...l].sort((a, b) => a - b), whole = (ms) => Math.round(ms / 1000) * 1000;
    const splits = STAGES.map((_, i) => {
      const t = sort(mine[i]), r = sort(rank[i]), n = t.length, theirs = r.length >= Splits.MIN_SAMPLES ? { good: Splits.quantile(r, GOOD_DAY), usual: Splits.quantile(r, 0.5) } : null, usual = n >= 3 ? Splits.quantile(t, 0.5) : theirs && theirs.usual;
      if (n >= ENOUGH) return { n, good: whole(Splits.quantile(t, GOOD_DAY)), usual: whole(usual), rough: false };
      return theirs && { n, good: whole(n >= 3 ? usual * (theirs.good / theirs.usual) : theirs.good), usual: whole(usual), rough: true };
    });
    return splits.every(Boolean) ? { splits, total: splits.reduce((a, s) => a + s.good, 0), rough: splits.some((s) => s.rough) } : null;
  }

  window.Goals = { potential, ENOUGH, AIM, LEAST, measure, start, check, judge, choices, distance, gaps };
})();
