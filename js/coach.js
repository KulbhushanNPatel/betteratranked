// Finds the one change that would win a player the most extra matches.
//
// 1. Describe the player from their own matches: how long each split takes, how often a run ends there,
//    and whether they then reset or forfeit. Being behind changes all of that, so it is tracked separately.
//    Thin data is blended with the average for their rank.
// 2. Play thousands of simulated matches against the opponents they really face.
// 3. Repeat with one split changed at a time, played as quickly and as safely as the next rank plays it,
//    and measure how many more matches are won.
// 4. Forfeits are judged by how often real players won after resetting with their opponent at the same point.
//    (Simulating that part was tested and came out far too hopeful.)
//
// tools/check-coach.html tests the predictions against real matches.
//
// A "side" is one player's view of one match: { runs, foeRuns, won, lost }.
(function () {
  const { STAGES, RANKS } = Splits;
  const S = STAGES.length, BLEND_TIME = 8, BLEND_FAIL = 10, MATCHES = 4000;
  const LEVEL = 0, BEHIND = 1;

  // Small seeded generators, one per player. The same match has the same luck before and after a change,
  // so any difference comes from the change.
  function stream(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const sorted = (list) => list.slice().sort((a, b) => a - b);
  const draw = (list, u) => { const p = (list.length - 1) * u, i = Math.floor(p); return i + 1 < list.length ? list[i] + (list[i + 1] - list[i]) * (p - i) : list[i]; };

  // Where a player was at a moment in a real match.
  function position(runs, time) {
    let run = runs[0];
    for (const r of runs) if (r.base <= time) run = r;
    let stage = 0, start = run.base;
    for (let c = 0; c < S - 1; c++) if (run.at[c] != null && run.at[c] <= time && c + 1 > stage) { stage = c + 1; start = run.at[c]; }
    return { stage, into: Math.max(0, time - start) };
  }
  const standing = (side, stage, time) => (position(side.foeRuns, time).stage > stage ? BEHIND : LEVEL);

  // What a set of matches looks like, split by split.
  function describe(sides) {
    const each = (make) => Array.from({ length: S }, make);
    const out = { times: each(() => []), spent: each(() => []), failed: each(() => [0, 0]), passed: each(() => [0, 0]), forfeits: [0, 0], resets: [0, 0] };
    for (const side of sides) for (const r of side.runs) {
      for (let s = 0; s < S; s++) {
        if (r.splits[s] != null) out.times[s].push(r.splits[s]);
        if (!((r.reached >> s) & 1)) continue;
        const g = standing(side, s, s ? r.at[s - 1] : r.base);
        if (r.out && r.out.stage === s) { out.failed[s][g]++; out.spent[s].push(r.out.spent); } else if (r.end != null || r.stage > s) out.passed[s][g]++;
      }
      if (r.out) out[r.out.how === 'forfeit' ? 'forfeits' : 'resets'][standing(side, r.out.stage, r.out.time)]++;
    }
    out.times = out.times.map(sorted); out.spent = out.spent.map(sorted);
    return out;
  }

  // A player to simulate: `raw` blended with `base` where there isn't much data.
  function build(raw, base) {
    const p = { sample: raw.times, fallback: base.times, trust: [], spent: [], fail: [], forfeit: [] };
    const rate = (bad, good, prior) => (raw === base ? (bad + 1) / (bad + good + 4) : (bad + BLEND_FAIL * prior) / (bad + good + BLEND_FAIL));
    for (let s = 0; s < S; s++) {
      p.trust[s] = raw === base ? 1 : raw.times[s].length / (raw.times[s].length + BLEND_TIME);
      p.spent[s] = raw.spent[s].length >= 3 ? raw.spent[s] : base.spent[s].length ? base.spent[s] : [60000];
      p.fail[s] = [0, 1].map((g) => rate(raw.failed[s][g], raw.passed[s][g], (base.failed[s][g] + 1) / (base.failed[s][g] + base.passed[s][g] + 4)));
    }
    p.forfeit = [0, 1].map((g) => rate(raw.forfeits[g], raw.resets[g], (base.forfeits[g] + 1) / (base.forfeits[g] + base.resets[g] + 4)));
    return p;
  }

  // Simulates one match. Returns 1 if `a` wins. `from` starts partway: { clock, a: {stage, into}, b: {stage, into} }.
  function match(pa, pb, n, from) {
    const A = { p: pa, u: stream(n * 7919 + 13), stage: 0 }, C = { p: pb, u: stream(n * 104729 + 77), stage: 0 };
    A.foe = C; C.foe = A;
    const begin = (x, clock, stage, into) => {
      const { p, u } = x, a = u(), b = u(), c = u();
      x.stage = stage;
      x.fails = a < p.fail[stage][x.foe.stage > stage ? BEHIND : LEVEL];
      let time;
      if (x.fails) time = draw(p.spent[stage], b);
      else {
        time = draw(p.sample[stage].length && c < p.trust[stage] ? p.sample[stage] : p.fallback[stage], b);
        if (p.cap && p.cap.stage === stage) time = Math.min(time, draw(p.cap.times, b));
      }
      x.due = clock + Math.max(3000, time - into);
    };
    const start = from || { clock: 0, a: { stage: 0, into: 0 }, b: { stage: 0, into: 0 } };
    A.stage = start.a.stage; C.stage = start.b.stage;
    begin(A, start.clock, start.a.stage, start.a.into); begin(C, start.clock, start.b.stage, start.b.into);
    for (let i = 0; i < 80; i++) {
      const x = A.due <= C.due ? A : C;
      if (x.fails) {
        if (x.u() < x.p.forfeit[x.foe.stage > x.stage ? BEHIND : LEVEL]) return x === A ? 0 : 1;
        begin(x, x.due, 0, 0);
      } else if (x.stage === S - 1) return x === A ? 1 : 0;
      else begin(x, x.due, x.stage + 1, 0);
    }
    return 0;
  }
  function winRate(a, b, count, from) {
    let wins = 0;
    for (let i = 0; i < count; i++) wins += match(a, b, i, from);
    return wins / count;
  }

  // How often players really won after resetting, by where their opponent was.
  const GROUPS = [0, 0, 1, 1, 2, 2, 2];
  function resetOdds(sides) {
    const seen = [[0, 0], [0, 0], [0, 0]];
    for (const side of sides) for (const r of side.runs) {
      if (!r.out || r.out.how !== 'reset' || r.out.time < 60000) continue;
      const g = seen[GROUPS[position(side.foeRuns, r.out.time).stage]];
      g[0]++; if (side.won) g[1]++;
    }
    return GROUPS.map((g) => (seen[g][0] ? seen[g][1] / seen[g][0] : 0));
  }

  // Each match lost by giving up, and the chance a reset would have had.
  function forfeits(sides, odds) {
    const cases = [];
    for (const side of sides) {
      const last = side.runs[side.runs.length - 1];
      if (!side.lost || !last.out || last.out.how !== 'forfeit') continue;
      const { stage } = position(side.foeRuns, last.out.time);
      cases.push({ stage, chance: odds[stage] });
    }
    return cases;
  }

  // real: { pool(rank) returning that rank's sides, odds from resetOdds }.
  function analyse(sides, rank, real, count = MATCHES) {
    const pools = real.pool;
    const own = rank == null ? 0 : rank, target = Math.min(own + 1, RANKS.length - 1);
    const base = describe(pools(own)), goal = describe(pools(target)), mine = describe(sides);
    const foes = describe([...sides.map((s) => ({ runs: s.foeRuns, foeRuns: s.runs })), ...pools(own)]);
    const me = build(mine, base), them = build(foes, foes), goalFail = build(goal, goal).fail, now = winRate(me, them, count);
    const decided = sides.filter((s) => s.won || s.lost).length, ideas = [];
    for (let s = 0; s < S; s++) {
      const n = mine.times[s].length, visits = mine.failed[s][0] + mine.failed[s][1] + mine.passed[s][0] + mine.passed[s][1];
      const cap = n >= 4 && goal.times[s].length >= Splits.MIN_SAMPLES ? { stage: s, times: goal.times[s] } : null;
      const fail = visits >= 6 ? me.fail.map((f, i) => (i === s ? f.map((x, g) => Math.min(x, goalFail[s][g])) : f)) : me.fail;
      if (!cap && visits < 6) continue;
      const quicker = cap ? winRate({ ...me, cap }, them, count) - now : 0, safer = winRate({ ...me, fail }, them, count) - now;
      ideas.push({ kind: 'split', stage: s, n: visits, quicker, safer, focus: safer > quicker ? 'safer' : 'quicker', gain: winRate({ ...me, cap, fail }, them, count) - now });
    }
    const cases = forfeits(sides, real.odds);
    if (cases.length >= 3 && decided) ideas.push({ kind: 'forfeit', stage: null, n: cases.length, gain: cases.reduce((a, c) => a + c.chance, 0) / decided, cases });
    ideas.sort((a, b) => b.gain - a.gain);
    return { ideas, now, actual: decided ? sides.filter((s) => s.won).length / decided : null, matches: sides.length, target, mine };
  }

  // How steady the answer is: redo it on random parts of the matches and count how often the same idea comes out on top.
  function steadiness(sides, rank, real, best, rounds = 12) {
    let same = 0;
    for (let i = 0; i < rounds; i++) {
      const u = stream(i * 5003 + 7);
      const part = sides.map((r) => [u(), r]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(8, Math.round(sides.length * 0.7))).map((k) => k[1]);
      const top = analyse(part, rank, real, 1500).ideas[0];
      if (top && top.kind === best.kind && top.stage === best.stage) same++;
    }
    return same / rounds;
  }

  window.Coach = { analyse, steadiness, resetOdds, describe, build, position, winRate };
})();
