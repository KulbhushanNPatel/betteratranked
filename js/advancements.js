// Every advancement, and which of them a player has earned. The ones under "Oops" are for things going wrong.
// To add one: give it an id nobody has used before, and never change an id, because earned ones are saved under it.
//
// [id, name, what to do, picture, now(d)]. now(d) gives { value, goal } for a progress bar, or { done, note } when a bar makes no sense.
// d.sides: the matches read in full, newest first, each with its log: [code, ms, ...] (codes in js/splits.js). Totals come from the player's profile.
(function () {
  const { RANKS, STAGES } = Splits;
  const DEATH = 8, MINUTE = 60000;
  const count = (value, goal) => ({ value: Math.min(value, goal), goal, done: value >= goal });
  const ever = (list, ok) => ({ done: list.some(ok) });
  const under = (best, minutes, time) => ({ done: best > 0 && best < minutes * MINUTE, note: best > 0 ? `Your best is ${time(best)}` : 'No finished run yet' });
  const longest = (list, ok) => list.reduce(([best, run], x) => { const next = ok(x) ? run + 1 : 0; return [Math.max(best, next), next]; }, [0, 0])[0];
  const most = (list, key) => { const n = {}; let top = 0; for (const x of list) { const k = key(x); if (k != null) top = Math.max(top, (n[k] = (n[k] || 0) + 1)); } return top; };

  // ---------- reading one match ----------
  const last = (s) => s.runs[s.runs.length - 1];
  const gaveUp = (s) => s.lost && last(s).out && last(s).out.how === 'forfeit';
  const finished = (s) => last(s).end != null;
  const deaths = (s) => { const out = []; for (let i = 0; i < s.log.length; i += 2) if (s.log[i] === DEATH) out.push(s.log[i + 1]); return out; };
  const diedIn = (s, stage) => s.runs.some((r) => (r.died >> stage) & 1);
  const foeStage = (s, time) => Coach.position(s.foeRuns, time).stage;
  const wasBehind = (s, by) => s.foeRuns.some((r) => Object.values(r.at).some((t) => foeStage(s, t) - Coach.position(s.runs, t).stage >= by));
  // The quickest and the slowest time for a split, with a note that says how close it is.
  const splits = (d, stage) => d.sides.flatMap((s) => s.runs.map((r) => r.splits[stage])).filter((t) => t != null);
  const quick = (stage, ms) => (d) => { const best = Math.min(...splits(d, stage)); return { done: best < ms, note: best < Infinity ? `Your best is ${d.time(best)}` : null }; };
  const slow = (stage, ms) => (d) => ({ done: splits(d, stage).some((t) => t > ms) });
  // Beating someone after having lost to them. Matches run newest first.
  const revenge = (sides) => sides.some((s, i) => s.won && s.foe && sides.slice(i + 1).some((o) => o.lost && o.foe && o.foe.uuid === s.foe.uuid));
  // The most Elo gained over any 10 matches in a row.
  const climb = (changes) => Math.max(0, ...changes.map((_, i) => changes.slice(i, i + 10).reduce((a, c) => a + (c || 0), 0)));

  const ADVANCEMENTS = [
    ['Finishing', [
      ['finish-1', 'First kill', 'Finish a ranked run', { stage: 6 }, (d) => count(d.finishes, 1)],
      ['finish-50', 'Regular guest', 'Finish 50 ranked runs', { text: '50' }, (d) => count(d.finishes, 50)],
      ['finish-250', 'Bad news for dragons', 'Finish 250 ranked runs', { text: '250' }, (d) => count(d.finishes, 250)],
      ['time-20', 'Under twenty', 'Finish in under 20 minutes', { text: '20' }, (d) => under(d.best, 20, d.time)],
      ['time-15', 'Quarter of an hour', 'Finish in under 15 minutes', { text: '15' }, (d) => under(d.best, 15, d.time)],
      ['time-12', 'No time to eat', 'Finish in under 12 minutes', { text: '12' }, (d) => under(d.best, 12, d.time)],
      ['time-10', 'Single digits', 'Finish in under 10 minutes', { text: '10' }, (d) => under(d.best, 10, d.time)],
      ['time-8', 'Is this a TAS?', 'Finish in under 8 minutes', { text: '8' }, (d) => under(d.best, 8, d.time)],
    ]],
    ['Fast splits', [
      ['fast-0', 'Out the door', 'Enter the Nether within 2 minutes', { stage: 0 }, quick(0, 2 * MINUTE)],
      ['fast-1', 'I can smell gold', 'Find the bastion within 20 seconds', { stage: 1 }, quick(1, 20000)],
      ['fast-2', 'In and out', 'Get from bastion to fortress within 2 minutes', { stage: 2 }, quick(2, 2 * MINUTE)],
      ['fast-3', 'Blaze it', 'Leave the fortress within a minute', { stage: 3 }, quick(3, MINUTE)],
      ['fast-4', 'Lucky throw', 'Find the stronghold within a minute of leaving the Nether', { stage: 4 }, quick(4, MINUTE)],
      ['fast-5', 'Knows the way', 'Get through the stronghold within 30 seconds', { stage: 5 }, quick(5, 30000)],
      ['fast-6', 'Bedtime', 'Kill the dragon within 45 seconds', { stage: 6 }, quick(6, 45000)],
    ]],
    ['Winning', [
      ['win-10', 'Getting the hang of it', 'Win 10 ranked matches', { text: '10' }, (d) => count(d.wins, 10)],
      ['win-100', 'Hundred up', 'Win 100 ranked matches', { text: '100' }, (d) => count(d.wins, 100)],
      ['win-1000', 'Living in the Nether', 'Win 1,000 ranked matches', { text: '1K' }, (d) => count(d.wins, 1000)],
      ['streak-5', 'On fire', 'Win 5 in a row', { text: '×5' }, (d) => count(d.streak, 5)],
      ['streak-10', 'Untouchable', 'Win 10 in a row', { text: '×10' }, (d) => count(d.streak, 10)],
      ['comeback', 'Never say die', 'Win a match after resetting', { stage: 0 }, (d) => ever(d.sides, (s) => s.won && s.runs.length > 1)],
      ['behind', 'Back from the dead', 'Win after being 2 splits behind', { text: '−2' }, (d) => ever(d.sides, (s) => s.won && wasBehind(s, 2))],
      ['spotless', 'Not a scratch', 'Win by killing the dragon, without dying or resetting', { stage: 6 }, (d) => ever(d.sides, (s) => s.won && finished(s) && s.runs.length === 1 && !deaths(s).length)],
      ['upset', 'Giant slayer', 'Beat someone from a higher rank', { stage: 3 }, (d) => ever(d.sides, (s) => s.won && s.rank != null && s.foeRank > s.rank)],
      ['revenge', 'Sweet revenge', 'Beat someone who beat you before', { text: 'VS' }, (d) => ({ done: revenge(d.sides) })],
      ['tour', 'Grand tour', 'Win on all 4 bastion types within your last 100 matches', { stage: 2 }, (d) => count(d.bastions, 4)],
    ]],
    ['Ranks', [
      ...RANKS.slice(1).map((r) => [`rank-${r.name.toLowerCase()}`, r.name, `Reach ${r.name} in any season`, { logo: r.min }, (d) => ({ done: d.highest >= r.min, note: d.highest ? `Your highest is ${d.highest} Elo` : null })]),
      ['climb', 'Rocket', 'Gain 100 Elo within 10 matches', { text: '100' }, (d) => count(climb(d.changes), 100)],
    ]],
    ['Playing well', [
      ['match-s', 'Clean run', 'Get an S in a match', { grade: 'S' }, (d) => ({ done: d.sGames > 0 })],
      ['match-s-10', 'Making it a habit', 'Get an S in 10 of your last 100 matches', { grade: 'S' }, (d) => count(d.sGames, 10)],
      ['player-a', 'Ahead of the pack', 'Reach an overall grade of A', { grade: 'A' }, (d) => ({ done: d.grade === 'A' || d.grade === 'S', note: d.grade && `You’re on ${d.grade} now` })],
      ['player-s', 'Overqualified', 'Reach an overall grade of S', { grade: 'S' }, (d) => ({ done: d.grade === 'S', note: d.grade && `You’re on ${d.grade} now` })],
      ['rounded', 'No weak spots', 'Have a B or better in all 7 splits', { grade: 'B' }, (d) => count(d.splitGrades.filter((g) => g && g <= 'B' || g === 'S').length, 7)],
      ['calm', 'No white flag', 'Play 20 matches in a row without giving up', { text: '20' }, (d) => count(longest(d.sides, (s) => !gaveUp(s)), 20)],
      ['played-1000', 'Touch grass', 'Play 1,000 ranked matches', { text: '1K' }, (d) => count(d.played, 1000)],
      ['worked', 'It worked', 'Fix a split and have the numbers prove it', { stage: 5 }, (d) => ({ done: d.worked })],
      ['goal', 'Goal reached', 'Reach a rank goal you set here', { stage: 4 }, (d) => ({ done: d.goal })],
    ]],
    ['Oops', [
      ['oops-early', 'Speedrunning death', 'Die in the first 2 minutes of a match', { stage: 0 }, (d) => ever(d.sides, (s) => deaths(s).some((t) => t < 2 * MINUTE))],
      ['oops-nether', 'Warm welcome', 'Die within 30 seconds of entering the Nether', { stage: 1 }, (d) => ever(d.sides, (s) => deaths(s).some((t) => s.runs.some((r) => r.at[0] != null && t >= r.at[0] && t - r.at[0] < 30000)))],
      ['oops-piglin', 'Piglin food', 'Die in the bastion in 10 different matches', { stage: 2 }, (d) => count(d.sides.filter((s) => diedIn(s, 2)).length, 10)],
      ['oops-end', 'So close', 'Die in the End', { stage: 6 }, (d) => ever(d.sides, (s) => diedIn(s, 6))],
      ['oops-everywhere', 'Been there, died there', 'Die in all 7 splits', { text: '7' }, (d) => count(STAGES.filter((_, i) => d.sides.some((s) => diedIn(s, i))).length, 7)],
      ['oops-deaths', 'Respawn any%', 'Die 5 times in one match', { text: '×5' }, (d) => count(Math.max(0, ...d.sides.map((s) => deaths(s).length)), 5)],
      ['oops-resets', 'Groundhog Day', 'Reset 3 times in one match', { text: '×3' }, (d) => count(Math.max(0, ...d.sides.map((s) => s.runs.length - 1)), 3)],
      ['oops-sunk', 'There goes 10 minutes', 'Reset a run that was over 10 minutes in', { text: '10' }, (d) => ever(d.sides, (s) => s.runs.some((r) => r.out && r.out.how === 'reset' && r.out.time - r.base > 10 * MINUTE))],
      ['oops-early-quit', 'That’s enough for today', 'Give up in the first 3 minutes', { text: '3' }, (d) => ever(d.sides, (s) => gaveUp(s) && last(s).out.time < 3 * MINUTE)],
      ['oops-ahead', 'Wait, I was winning?', 'Give up while you’re ahead', { stage: 4 }, (d) => ever(d.sides, (s) => gaveUp(s) && last(s).out.stage > foeStage(s, last(s).out.time))],
      ['oops-forfeits', 'White flag collector', 'Give up 100 ranked matches', { text: '100' }, (d) => count(d.forfeits, 100)],
      ['oops-photo', 'Photo finish', 'Kill the dragon and still lose', { stage: 6 }, (d) => ever(d.sides, (s) => s.lost && finished(s))],
      ['oops-streak', 'One more game', 'Lose 5 in a row', { text: '×5' }, (d) => count(longest(d.sides, (s) => s.lost), 5)],
      ['oops-charity', 'Charity work', 'Lose to someone from a lower rank', { text: 'Elo' }, (d) => ever(d.sides, (s) => s.lost && s.rank != null && s.foeRank != null && s.foeRank < s.rank)],
      ['oops-drop', 'Mind the gap', 'Fall 200 Elo below your best of the season', { text: '200' }, (d) => count(d.seasonBest && d.elo ? Math.max(0, d.seasonBest - d.elo) : 0, 200)],
      ['oops-nemesis', 'Nemesis', 'Lose to the same player 3 times', { text: '×3' }, (d) => count(most(d.sides.filter((s) => s.lost), (s) => s.foe && s.foe.uuid), 3)],
      ['oops-bastion', 'Paying rent', 'Spend over 10 minutes in a bastion', { stage: 2 }, slow(2, 10 * MINUTE)],
      ['oops-blind', 'Are we there yet?', 'Need over 8 minutes to find the stronghold', { stage: 4 }, slow(4, 8 * MINUTE)],
      ['oops-dragon', 'Dragon sitter', 'Need over 6 minutes to kill the dragon', { stage: 6 }, slow(6, 6 * MINUTE)],
      ['oops-slow', 'A win is a win', 'Win by finishing in over 30 minutes', { text: '30' }, (d) => ever(d.sides, (s) => s.won && finished(s) && s.match.result.time > 30 * MINUTE)],
      ['oops-draw', 'Let’s call it', 'Play a draw', { text: '=' }, (d) => ever(d.sides, (s) => !s.won && !s.lost)],
      ['oops-night', 'Go to bed', 'Play between 3 and 5 in the morning', { stage: 5 }, (d) => ever(d.sides, (s) => [3, 4].includes(new Date(s.match.date * 1000).getHours()))],
    ]],
  ].map(([group, list]) => ({ group, list: list.map(([id, name, text, icon, now]) => ({ id, name, text, icon, now, oops: group === 'Oops' })) }));

  // saved: { id: when }, or null the first time a player is opened. known: the ids that existed at the last visit.
  // Only things earned since then pop up, so nobody is flooded when advancements are added. Once earned, always earned.
  function award(data, saved, known) {
    const earned = { ...(saved || {}) }, fresh = [], all = ADVANCEMENTS.flatMap((g) => g.list);
    for (const a of all) if (!earned[a.id] && a.now(data).done) { earned[a.id] = Date.now(); if (saved && known && known.includes(a.id)) fresh.push(a); }
    return { earned, fresh, known: all.map((a) => a.id) };
  }

  // ---------- how rare ----------
  // Named after the game's own item rarities. Some are known as a share of players, others only as how often they happen in a match
  // (data/rarity.js, made by tools/build-rarity.ps1). A few can't be measured and show nothing.
  const LEVELS = ['Common', 'Uncommon', 'Rare', 'Epic'], LIMITS = { players: [0.4, 0.15, 0.05], matches: [0.1, 0.03, 0.01] };
  function rarity(id) {
    const data = window.MCSR_RARITY; if (!data) return null;
    const kind = id in data.players ? 'players' : id in data.matches ? 'matches' : null; if (!kind) return null;
    const share = data[kind][id], at = LIMITS[kind].findIndex((l) => share >= l), level = at < 0 ? 3 : at;
    // The sample is too small to tell very small numbers apart.
    const least = kind === 'players' ? 0.01 : 0.002, times = Math.round(1 / Math.max(share, least));
    const text = kind === 'players' ? (share < least ? 'Under 1% of players' : `${Math.round(share * 100)}% of players`) : share < least ? 'Under 1 in 500 matches' : times < 2 ? 'Most matches' : `1 in ${times > 20 ? Math.round(times / 5) * 5 : times} matches`;
    return { level, name: LEVELS[level], text, share: kind === 'players' ? share : Math.min(1, share * 4) };
  }
  window.Advancements = { ADVANCEMENTS, award, rarity };
})();
