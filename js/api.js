// MCSR Ranked API access. Everything used here is public, so there is no key.
// The API allows 500 requests per 10 minutes, so everything is cached in the browser and every request is counted.
(function () {
  const BASE = 'https://api.mcsrranked.com';
  const WINDOW = 10 * 60e3;
  const LIMIT = 470; // a little under 500, so other tabs or tools don't tip it over
  const PLAYER_FRESH = 10 * 60e3, SEASONS_FRESH = 24 * 60 * 60e3;
  const MATCH = 'match1:', LOG = 'log1:', PLAYER = 'player1:', SEASONS = 'seasons1:', VERSUS = 'versus1:';
  const KEEP_PLAYERS = 25;

  class ApiError extends Error {
    constructor(kind, message) { super(message); this.kind = kind; }
  }

  // ---------- storage ----------
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const keys = (prefix) => { try { return Object.keys(localStorage).filter((k) => k.startsWith(prefix)); } catch { return []; } };
  function write(key, value) {
    const text = JSON.stringify(value);
    for (let attempt = 0; attempt < 4; attempt++) {
      try { localStorage.setItem(key, text); return; } catch {
        // Full: drop the oldest third of the full logs, or of the saved matches when no logs are left (match ids go up over time).
        const kind = keys(LOG).length ? LOG : MATCH, old = keys(kind).sort((a, b) => a.slice(kind.length) - b.slice(kind.length));
        if (!old.length) return;
        old.slice(0, Math.ceil(old.length / 3)).forEach((k) => localStorage.removeItem(k));
      }
    }
  }
  function prunePlayers() {
    const saved = keys(PLAYER).map((k) => [k, (read(k) || {}).t || 0]).sort((a, b) => b[1] - a[1]);
    saved.slice(KEEP_PLAYERS).forEach(([k]) => localStorage.removeItem(k));
  }

  // ---------- request budget ----------
  const sent = () => (read('requests') || []).filter((t) => Date.now() - t < WINDOW);
  const blockedFor = () => Math.max(0, (read('blocked') || 0) - Date.now());
  const remaining = () => (blockedFor() ? 0 : Math.max(0, LIMIT - sent().length));
  // Milliseconds until n requests are available.
  function waitFor(n) {
    const used = sent(), over = used.length + Math.min(n, LIMIT) - LIMIT;
    return Math.max(blockedFor(), over > 0 ? used[over - 1] + WINDOW - Date.now() : 0);
  }
  const minutes = (ms) => { const m = Math.max(1, Math.ceil(ms / 60e3)); return m === 1 ? 'about a minute' : `about ${m} minutes`; };

  async function get(path) {
    if (remaining() < 1) throw new ApiError('limit', `You’ve used this browser’s share of MCSR Ranked requests. More are available in ${minutes(waitFor(1))}. Players you’ve already looked up still open.`);
    write('requests', [...sent(), Date.now()]);
    let res;
    // The API lets browsers reuse an answer for 4 hours, which would hide new matches, so always ask whether it changed.
    try { res = await fetch(BASE + path, { cache: 'no-cache', signal: AbortSignal.timeout(20000) }); } catch {
      throw new ApiError('network', 'Could not reach MCSR Ranked. Check your connection and try again.');
    }
    if (res.status === 429) {
      write('blocked', Date.now() + Math.max(60e3, Math.min(WINDOW, (sent()[0] || 0) + WINDOW - Date.now())));
      throw new ApiError('limit', `MCSR Ranked is limiting requests from your connection. Try again in ${minutes(blockedFor())}.`);
    }
    const body = await res.json().catch(() => null);
    if (!res.ok || !body || body.status !== 'success') {
      if (res.status === 400 || res.status === 404) throw new ApiError('missing', 'No player found with that name.');
      throw new ApiError('server', 'MCSR Ranked had a problem answering. Try again in a moment.');
    }
    return body.data;
  }

  // Returns saved data while it is fresh. If a refresh fails, older saved data is better than nothing.
  async function cached(key, fresh, force, load) {
    const saved = read(key);
    if (saved && !force && Date.now() - saved.t < fresh) return saved;
    try {
      const next = { t: Date.now(), ...(await load()) };
      write(key, next);
      return next;
    } catch (e) {
      if (saved && e.kind !== 'missing') return { ...saved, problem: e.message };
      throw e;
    }
  }

  const slim = (m) => ({
    id: m.id, date: m.date, season: m.season, seedType: m.seedType, bastionType: m.bastionType, forfeited: m.forfeited, result: m.result, changes: m.changes,
    players: m.players.map((p) => ({ uuid: p.uuid, nickname: p.nickname, eloRate: p.eloRate })),
  });

  // Profile and last 100 matches: 2 requests, saved for 10 minutes.
  async function player(name, season, force) {
    const id = encodeURIComponent(name), out = await cached(`${PLAYER}${name.toLowerCase()}:${season || ''}`, PLAYER_FRESH, force, async () => {
      const [user, list] = await Promise.all([
        get(`/users/${id}${season ? `?season=${season}` : ''}`),
        get(`/users/${id}/matches?count=100&type=2&excludedecay=true${season ? `&season=${season}` : ''}`),
      ]);
      const { uuid, nickname, eloRate, eloRank, statistics, seasonResult } = user;
      return { user: { uuid, nickname, eloRate, eloRank, season: statistics.season, total: statistics.total, seasonResult }, list: list.map(slim) };
    });
    prunePlayers();
    return out;
  }
  // What is saved about a player looked up before, however old, for the list under the search bar.
  const known = (name) => { const saved = read(`${PLAYER}${name.toLowerCase()}:`); return saved && saved.user ? { uuid: saved.user.uuid, elo: saved.user.eloRate } : {}; };
  const seasons = (name, force) => cached(`${SEASONS}${name.toLowerCase()}`, SEASONS_FRESH, force, async () => ({ results: (await get(`/users/${encodeURIComponent(name)}/seasons`)).seasonResults || {} }));
  const versus = (a, b, season, force) => cached(`${VERSUS}${a}:${b}:${season || ''}`, PLAYER_FRESH, force, async () => ({ results: (await get(`/users/${a}/versus/${b}${season ? `?season=${season}` : ''}`)).results }));

  // Up to 100 matches of a season with who played, for the player network. One request, kept until the page is closed.
  const met = new Map();
  async function opponents(uuid, season, { before, oldest } = {}) {
    const key = [uuid, season, before || '', oldest ? 'oldest' : ''].join();
    if (!met.has(key)) met.set(key, (await get(`/users/${uuid}/matches?count=100&type=2&excludedecay=true&season=${season}${before ? `&before=${before}` : ''}${oldest ? '&sort=oldest' : ''}`)).map(slim));
    return met.get(key);
  }
  const forgetOpponents = () => met.clear();
  // Names of the best three players right now.
  const leaders = async () => (await cached('leaders1', PLAYER_FRESH * 6, false, async () => ({ names: (await get('/leaderboard')).users.slice(0, 3).map((u) => u.nickname) }))).names;

  // One match with every small step: { uuid: log }. Matches read since this was added are saved with their log, older ones take 1 request.
  const saveLog = (full) => { const log = {}; for (const p of full.players) log[p.uuid] = Splits.fullLog(full, p.uuid); write(LOG + full.id, log); return log; };
  const savedLog = (id) => read(LOG + id);
  const log = async (id) => savedLog(id) || saveLog(await get(`/matches/${id}`));

  const savedMatches = (list) => list.filter((m) => { try { return localStorage.getItem(MATCH + m.id) != null; } catch { return false; } }).length;

  // Returns a Map of match id -> { uuid: events }. Finished matches never change, so each is downloaded once.
  // Stops before the budget runs out and hands back what it has.
  async function details(list, onProgress, isStale) {
    const found = new Map(), queue = [];
    for (const m of list) { const hit = read(MATCH + m.id); if (hit) found.set(m.id, hit); else queue.push(m); }
    const room = Math.max(0, remaining() - 6), left = queue.length - Math.min(queue.length, room);
    queue.length = Math.min(queue.length, room);
    let problem = left ? `More requests are available in ${minutes(waitFor(left))}.` : null, failed = false;
    const total = found.size + queue.length;
    onProgress(found.size, total);
    async function worker() {
      while (queue.length && !failed && !isStale()) {
        const m = queue.shift();
        try {
          const full = await get(`/matches/${m.id}`), events = {};
          for (const p of full.players) events[p.uuid] = Splits.compact(full, p.uuid);
          found.set(m.id, events);
          write(MATCH + m.id, events);
          saveLog(full);
          if (!isStale()) onProgress(found.size, total);
        } catch (e) { failed = true; problem = e.message; }
      }
    }
    await Promise.all(Array.from({ length: 5 }, worker));
    return { found, problem };
  }

  window.Api = { player, known, seasons, versus, opponents, forgetOpponents, leaders, details, log, savedLog, savedMatches, remaining, waitFor, minutes, read, write, LIMIT };
})();
