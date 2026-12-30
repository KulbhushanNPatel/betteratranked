// Grades from D to S. Every match is compared with players of the division the player was in when they played it, never with their rank now:
// somebody who just climbed out of Iron played those matches against Iron players.
//
// 1. Every split in a match scores 0 to 1: the share of that division's times it beats. A split where the run ended scores 0.
// 2. A match's score is the average of its splits, pulled slightly towards the middle so one split can't decide it.
//    Its grade is where that score falls among all sampled matches of the division.
// 3. A player's grade uses the average of their matches. Averages are much closer together than single matches,
//    so they are compared with how much real players' averages differ, allowing for luck when there are few matches.
//
// A "side" is one player's view of one match, with their Elo going into it: { elo, runs, player }. Matches without a rating aren't graded.
(function () {
  const S = Splits.STAGES.length, ENOUGH = 25; // times a division needs for a split, before its whole rank is used instead
  // Share of players or matches that a grade starts above.
  const GRADES = [['S', 0.9], ['A', 0.7], ['B', 0.3], ['C', 0.1], ['D', 0]];
  const letter = (share) => (share == null ? null : GRADES.find((g) => share >= g[1])[0]);
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  const variance = (l) => { const m = mean(l); return l.length > 1 ? l.reduce((a, b) => a + (b - m) ** 2, 0) / (l.length - 1) : 0; };

  // How much of a sorted list is below a value. Ties count half.
  function below(sorted, v) {
    let lo = 0, hi = sorted.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < v) lo = m + 1; else hi = m; }
    let end = lo;
    while (end < sorted.length && sorted[end] === v) end++;
    return (lo + end) / 2 / sorted.length;
  }
  // Chance that a normally spread value is under z.
  function under(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }

  function build(sample) {
    const timesOf = (sides) => Array.from({ length: S }, (_, s) => sides.flatMap((x) => x.runs.map((r) => r.splits[s])).filter((t) => t != null).sort((a, b) => a - b));
    const wide = Splits.RANKS.map((_, k) => timesOf(sample.filter((s) => Splits.rankIndex(s.elo) === k)));
    const groups = Splits.DIVISIONS.map((min, k) => {
      const sides = sample.filter((s) => Splits.divisionIndex(s.elo) === k), whole = wide[Splits.rankIndex(min)];
      return { sides, times: timesOf(sides).map((t, s) => (t.length >= ENOUGH ? t : whole[s])) };
    });
    const groupOf = (side) => groups[Splits.divisionIndex(side.elo)];
    // Scores for each split of a match, then for the match. `null` where a split wasn't played.
    function score(side) {
      const { times } = groupOf(side), parts = Array.from({ length: S }, () => []);
      for (const r of side.runs) for (let s = 0; s < S; s++) {
        if (r.out && r.out.stage === s) parts[s].push(0);
        else if (r.splits[s] != null && times[s].length >= Splits.MIN_SAMPLES) parts[s].push(1 - below(times[s], r.splits[s]));
      }
      const all = parts.flat();
      return { all: all.length ? (all.reduce((a, b) => a + b, 0) + 0.5) / (all.length + 1) : null, splits: parts.map((p) => (p.length ? mean(p) : null)) };
    }
    const kinds = ['all', ...Array.from({ length: S }, (_, s) => s)], pick = (x, kind) => (kind === 'all' ? x.all : x.splits[kind]);
    for (const r of groups) {
      r.scores = r.sides.map((side) => ({ player: side.player, ...score(side) }));
      r.sorted = r.scores.map((x) => x.all).filter((v) => v != null).sort((a, b) => a - b);
      r.typical = new Map(kinds.map((kind) => { const l = r.scores.map((x) => pick(x, kind)).filter((v) => v != null); return [kind, { mean: l.length ? mean(l) : 0.5, n: l.length }]; }));
    }
    // How much players really differ (spread) and how much one player's matches jump around (noise), over all divisions.
    const spread = new Map(kinds.map((kind) => {
      const people = new Map();
      for (const r of groups) for (const x of r.scores) { const v = pick(x, kind); if (v != null && x.player != null) people.set(x.player, [...(people.get(x.player) || []), v - r.typical.get(kind).mean]); }
      const lists = [...people.values()].filter((l) => l.length >= 4);
      const noise = lists.length ? mean(lists.map(variance)) : 0.05, between = lists.length ? variance(lists.map(mean)) - mean(lists.map((l) => noise / l.length)) : 0;
      return [kind, { noise, between: Math.max(between, 0.002), players: lists.length }];
    }));

    function match(side) {
      if (side.elo == null) return null;
      const v = score(side).all, r = groupOf(side);
      if (v == null || r.sorted.length < 30) return null;
      const share = below(r.sorted, v);
      return { share, letter: letter(share) };
    }
    function average(scored, kind, least) {
      const l = scored.map(({ side, x }) => ({ v: pick(x, kind), t: groupOf(side).typical.get(kind) })).filter((q) => q.v != null && q.t.n >= Splits.MIN_SAMPLES).map((q) => q.v - q.t.mean);
      if (l.length < least) return null;
      const { noise, between } = spread.get(kind), share = under(mean(l) / Math.sqrt(between + noise / l.length));
      return { share, letter: letter(share), n: l.length };
    }
    function player(sides) {
      const scored = sides.filter((s) => s.elo != null).map((side) => ({ side, x: score(side) }));
      return { all: average(scored, 'all', 8), splits: Array.from({ length: S }, (_, s) => average(scored, s, 5)) };
    }
    return { match, player, spread };
  }

  window.Grades = { GRADES, letter, build, under };
})();
