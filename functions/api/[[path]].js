// The only part of the site that runs on a server: Discord sign-in, and saving goals and advancements for signed-in players.
// Cloudflare runs it for every address under /api. It needs a D1 database called DB and two settings, DISCORD_CLIENT_ID and
// DISCORD_CLIENT_SECRET. Without them it answers "off" and the rest of the site works as before.
//
// Kept for each person: Discord ID and name, their Minecraft player, whether it is verified, and their goals and advancements.
// Never kept: email, password, or Discord's access token.
const HOUR = 3600e3, KEEP = 30 * 24 * HOUR, WAIT = 8e3, BIGGEST = 32000;
const SESSION = '__Host-session', STATE = '__Host-state';
const DISCORD = 'https://discord.com/api/v10', RANKED = 'https://api.mcsrranked.com';
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, player TEXT, player_name TEXT, verified INTEGER, checked INTEGER, book TEXT, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS users_player ON users (player)',
  'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user TEXT NOT NULL, expires INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user)',
];

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
const problem = (status, error) => json({ error }, status);
const cookie = (name, value, seconds) => `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;
const cookies = (request) => Object.fromEntries((request.headers.get('Cookie') || '').split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
const secret = () => hex(crypto.getRandomValues(new Uint8Array(32)));
// Only a fingerprint of the session is stored, so a copy of the database can't be used to sign in as anyone.
const fingerprint = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
// Where to go after signing in. Only places on this site, which all start with #/.
const safeBack = (text) => (/^#\/[\w\-/%.]{0,200}$/.test(text || '') ? text : '#/account');
const go = (place, ...set) => { const headers = new Headers({ Location: place, 'Cache-Control': 'no-store' }); set.forEach((c) => headers.append('Set-Cookie', c)); return new Response(null, { status: 302, headers }); };

// ---------- signing in ----------
async function login({ url, env }) {
  const state = secret(), back = safeBack(url.searchParams.get('back'));
  const ask = new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, response_type: 'code', redirect_uri: `${url.origin}/api/callback`, scope: 'identify', state, prompt: 'none' });
  return go(`https://discord.com/oauth2/authorize?${ask}`, cookie(STATE, `${state}.${encodeURIComponent(back)}`, 600));
}
async function callback({ url, env, request }) {
  const [state, back] = (cookies(request)[STATE] || '').split('.'), clear = cookie(STATE, '', 0), code = url.searchParams.get('code');
  if (!state || state !== url.searchParams.get('state')) return go('/#/account/expired', clear);
  if (!code) return go('/#/account/cancelled', clear);
  const form = { client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET };
  const token = await fetch(`${DISCORD}/oauth2/token`, { method: 'POST', body: new URLSearchParams({ ...form, grant_type: 'authorization_code', code, redirect_uri: `${url.origin}/api/callback` }) });
  if (!token.ok) return go('/#/account/failed', clear);
  const { access_token: access } = await token.json(), who = await fetch(`${DISCORD}/users/@me`, { headers: { Authorization: `Bearer ${access}` } });
  if (!who.ok) return go('/#/account/failed', clear);
  const me = await who.json(), now = Date.now(), session = secret();
  // The access token has done its job, so it is cancelled straight away.
  await fetch(`${DISCORD}/oauth2/token/revoke`, { method: 'POST', body: new URLSearchParams({ ...form, token: access, token_type_hint: 'access_token' }) }).catch(() => 0);
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
  await env.DB.batch([
    env.DB.prepare('INSERT INTO users (id, name, created) VALUES (?1, ?2, ?3) ON CONFLICT (id) DO UPDATE SET name = ?2').bind(String(me.id), String(me.global_name || me.username).slice(0, 64), now),
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?1').bind(now),
    env.DB.prepare('INSERT INTO sessions (token, user, expires) VALUES (?1, ?2, ?3)').bind(await fingerprint(session), String(me.id), now + KEEP),
  ]);
  let place = '#/account'; try { place = safeBack(decodeURIComponent(back)); } catch { /* keep the account page */ }
  return go('/' + place, clear, cookie(SESSION, session, KEEP / 1000));
}
async function whoIs({ env, request }) {
  const session = cookies(request)[SESSION];
  if (!/^[0-9a-f]{64}$/.test(session || '')) return null;
  return env.DB.prepare('SELECT users.* FROM sessions JOIN users ON users.id = sessions.user WHERE sessions.token = ?1 AND sessions.expires > ?2').bind(await fingerprint(session), Date.now()).first();
}
const show = (u) => ({ name: u.name, player: u.player ? { uuid: u.player, name: u.player_name, verified: !!u.verified } : null });

// ---------- linking a Minecraft player ----------
// Verified means: MCSR Ranked itself says this player is linked to the Discord account that is signed in.
async function link({ env, user, body }) {
  const name = String((body && body.name) || '');
  if (!/^\w{2,16}$/.test(name)) return problem(400, 'That doesn’t look like a Minecraft name.');
  const now = Date.now();
  if (user.checked && now - user.checked < WAIT) return problem(429, 'Wait a few seconds, then try again.');
  await env.DB.prepare('UPDATE users SET checked = ?2 WHERE id = ?1').bind(user.id, now).run();
  const res = await fetch(`${RANKED}/users/${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(10000) }).catch(() => null), full = res && (await res.json().catch(() => null)), found = full && full.status === 'success' && full.data;
  if (!found) return res && (res.status === 400 || res.status === 404) ? problem(404, `There is no MCSR Ranked player called “${name}”.`) : problem(502, 'MCSR Ranked didn’t answer. Try again in a moment.');
  const linked = found.connections && found.connections.discord, matches = !!linked && String(linked.id) === user.id, same = user.player === found.uuid;
  // A link that is private now doesn't undo an earlier check, but a link to somebody else does.
  const verified = matches ? now : same && !linked ? user.verified : null;
  const steps = [env.DB.prepare('UPDATE users SET player = ?2, player_name = ?3, verified = ?4, book = CASE WHEN player = ?2 THEN book ELSE NULL END WHERE id = ?1').bind(user.id, found.uuid, found.nickname, verified)];
  // One player has one owner, so an older Discord account loses the mark.
  if (matches) steps.push(env.DB.prepare('UPDATE users SET verified = NULL WHERE player = ?1 AND id <> ?2').bind(found.uuid, user.id));
  await env.DB.batch(steps);
  return json({ ...show({ ...user, player: found.uuid, player_name: found.nickname, verified }), why: verified ? null : linked ? 'other' : 'private' });
}
async function isVerified({ env, uuid }) {
  if (!/^[0-9a-f]{32}$/.test(uuid || '')) return problem(400, 'Not a player.');
  const row = await env.DB.prepare('SELECT 1 AS yes FROM users WHERE player = ?1 AND verified IS NOT NULL').bind(uuid).first().catch(() => null);
  return json({ verified: !!row }, 200, { 'Cache-Control': 'public, max-age=300' });
}

// ---------- goals and advancements ----------
const number = (v, most = 1e14) => (Number.isFinite(v) && v >= 0 && v <= most ? v : null);
const text = (v, most) => (typeof v === 'string' ? v.slice(0, most) : '');
// Keeps only what a book can hold, in the sizes it can have.
export function clean(b, now = Date.now()) {
  b = b && typeof b === 'object' && !Array.isArray(b) ? b : {};
  const earned = {};
  for (const [id, when] of Object.entries(b.earned || {}).slice(0, 300)) if (/^[a-z0-9-]{1,40}$/.test(id) && number(when) != null) earned[id] = Math.min(when, now);
  const goal = b.goal && number(b.goal.elo, 10000) != null ? { elo: b.goal.elo, from: number(b.goal.from, 10000) ?? 0 } : null;
  const fix = b.fix && typeof b.fix === 'object' && JSON.stringify(b.fix).length < 12000 ? b.fix : null;
  const done = (Array.isArray(b.done) ? b.done : []).slice(0, 20).map((d) => ({ name: text(d && d.name, 80), verdict: text(d && d.verdict, 12), at: number(d && d.at) ?? now }));
  return { goal, fix, done, earned, best: number(b.best) || null, at: Math.min(number(b.at) ?? 0, now) };
}
// Goals, the current fix and finished fixes come from whichever device changed them last. Advancements add up and are never lost.
export function merge(a, b) {
  const newer = b.at >= a.at ? b : a, earned = { ...a.earned }, times = [a.best, b.best].filter(Boolean);
  for (const [id, when] of Object.entries(b.earned)) earned[id] = Math.min(when, earned[id] ?? when);
  return { goal: newer.goal, fix: newer.fix, done: newer.done, at: newer.at, earned, best: times.length ? Math.min(...times) : null };
}
async function saveBook({ env, user, body }) {
  if (!user.player || !body || body.player !== user.player) return problem(409, 'This isn’t the player you linked.');
  let kept = {}; try { kept = JSON.parse(user.book || '{}'); } catch { /* start again */ }
  const book = merge(clean(kept), clean(body.book)), packed = JSON.stringify(book);
  if (packed !== user.book) await env.DB.prepare('UPDATE users SET book = ?2 WHERE id = ?1').bind(user.id, packed).run();
  return json({ book });
}

// ---------- leaving ----------
async function logout({ env, request }) {
  await env.DB.prepare('DELETE FROM sessions WHERE token = ?1').bind(await fingerprint(cookies(request)[SESSION])).run();
  return json({ ok: true }, 200, { 'Set-Cookie': cookie(SESSION, '', 0) });
}
async function forget({ env, user }) {
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE user = ?1').bind(user.id), env.DB.prepare('DELETE FROM users WHERE id = ?1').bind(user.id)]);
  return json({ ok: true }, 200, { 'Set-Cookie': cookie(SESSION, '', 0) });
}

// ---------- skins ----------
// A web page can't ask Mojang which skin a player wears, so this asks and passes the picture on. Nothing is saved about it.
// Mojang often refuses requests from Cloudflare, so two public services are asked after it: PlayerDB, which gives Mojang's own
// address for the skin, and MC-Heads, which gives the picture. Only the player's id is sent to them.
const ask = (to, seconds) => fetch(to, { headers: { 'User-Agent': 'BetterAtRanked/1.0' }, cf: { cacheTtl: seconds, cacheEverything: true }, signal: AbortSignal.timeout(5000) }).catch(() => ({ ok: false, status: 0 }));
const mojangSkin = (address) => { const id = /^https?:\/\/textures\.minecraft\.net\/texture\/([0-9a-f]{1,64})$/.exec(address || ''); return id && `https://textures.minecraft.net/texture/${id[1]}`; };
const SKINS = {
  async mojang(uuid) { const res = await ask(`https://sessionserver.mojang.com/session/minecraft/profile/${uuid}`, 3600); if (res.status !== 200) return null; const worn = ((await res.json()).properties || []).find((p) => p.name === 'textures'); return worn && mojangSkin(((JSON.parse(atob(worn.value)).textures || {}).SKIN || {}).url); },
  async playerdb(uuid) { const res = await ask(`https://playerdb.co/api/player/minecraft/${uuid}`, 3600); if (res.status !== 200) return null; const { data } = await res.json(); return mojangSkin(data && data.player && data.player.skin_texture); },
  async mcheads(uuid) { return `https://mc-heads.net/skin/${uuid}`; },
};
async function skin(uuid) {
  if (!/^[0-9a-f]{32}$/.test(uuid)) return problem(400, 'Not a player.');
  for (const [from, find] of Object.entries(SKINS)) {
    const address = await find(uuid).catch(() => null), image = address && (await ask(address, 86400));
    if (image && image.ok) return new Response(image.body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'X-Skin-From': from } });
  }
  return new Response(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=600' } });
}

const OPEN = { 'GET login': login, 'GET callback': callback };
const PRIVATE = { 'POST link': link, 'POST save': saveBook, 'POST logout': logout, 'POST forget': forget };
export async function onRequest({ request, env }) {
  const url = new URL(request.url), path = url.pathname.replace(/^\/api\/?/, ''), key = `${request.method} ${path}`;
  if (request.method === 'GET' && path.startsWith('skin/')) return skin(path.slice(5)).catch(() => new Response(null, { status: 502 }));
  if (!env.DB || !env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) return json({ off: true }, 503);
  try {
    if (OPEN[key]) return await OPEN[key]({ url, env, request });
    if (request.method === 'GET' && path.startsWith('verified/')) return await isVerified({ env, uuid: path.slice(9) });
    if (key === 'GET me') { const user = cookies(request)[SESSION] ? await whoIs({ env, request }) : null; return json({ user: user && show(user) }); }
    if (!PRIVATE[key]) return problem(404, 'Not found.');
    // Changes are only accepted from this site's own pages.
    if (request.headers.get('Origin') !== url.origin) return problem(403, 'Not allowed.');
    const user = await whoIs({ env, request });
    if (!user) return problem(401, 'You’re not signed in any more.');
    const raw = await request.text(); if (raw.length > BIGGEST) return problem(413, 'Too much to save.');
    let body = null; try { body = raw ? JSON.parse(raw) : null; } catch { return problem(400, 'That couldn’t be read.'); }
    return await PRIVATE[key]({ env, request, user, body });
  } catch (e) { console.error(key, e && e.message); return key === 'GET callback' ? go('/#/account/failed') : problem(500, 'Something went wrong on our side. Try again in a moment.'); }
}
