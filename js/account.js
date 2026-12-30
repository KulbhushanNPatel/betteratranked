// Signing in with Discord, linking a Minecraft player, and keeping that player's goals and advancements the same on every device.
// The server part is functions/api/[[path]].js. Where it isn't running, such as on a local copy, the sign-in button stays hidden.
(function () {
  const { h } = UI, key = (uuid) => `goals:${uuid}`;
  const button = document.getElementById('account-link'), marks = new Map();
  let on = false, me = null, known = false, onBook = () => {}, redraw = () => {}, timer = 0, sent = '';

  async function ask(path, body) {
    const res = await fetch('/api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const answer = /json/.test(res.headers.get('Content-Type') || '') ? await res.json() : { off: true };
    if (res.status === 401) { me = null; label(); }
    if (!res.ok || answer.off) throw Object.assign(new Error(answer.error || 'Something went wrong. Try again in a moment.'), { off: answer.off });
    return answer;
  }
  function label() { button.hidden = !on; button.textContent = me ? 'Account' : 'Sign in'; }

  // book: called with a player's id when their saved goals changed. draw: redraws the account page if it is open.
  async function start({ book, draw }) {
    onBook = book; redraw = draw;
    try { me = (await ask('me')).user; on = true; } catch { on = false; }
    known = true; label(); redraw();
    if (me && me.player) sync();
  }
  // Sends this device's goals and gets back the combined ones.
  async function sync() {
    const uuid = me && me.player && me.player.uuid; if (!uuid) return;
    const mine = Api.read(key(uuid)) || {}, { goal, fix, done, earned, best, at } = mine, now = JSON.stringify({ goal, fix, done, earned, best, at });
    if (now === sent) return;
    try {
      const { book } = await ask('save', { player: uuid, book: JSON.parse(now) }), latest = Api.read(key(uuid)) || {};
      if ((latest.at || 0) > (at || 0)) { later(); return; } // changed again while this was on its way
      const next = { ...latest, ...book, earned: { ...book.earned, ...latest.earned }, best: book.best || latest.best };
      // A device that never opened this player has no list of known advancements, so nothing pops up for old ones.
      if (!mine.earned && !Object.keys(book.earned).length) next.earned = latest.earned ?? null;
      Api.write(key(uuid), next);
      sent = JSON.stringify({ goal: next.goal, fix: next.fix, done: next.done, earned: next.earned, best: next.best, at: next.at });
      if (sent !== now) onBook(uuid);
    } catch (e) { if (!e.off) console.warn('Goals not saved online yet:', e.message); }
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(sync, 1500); };
  const changed = (uuid) => { if (me && me.player && me.player.uuid === uuid) later(); };
  // Whether a player has proved who they are. Asked once for each player.
  async function verified(uuid) {
    if (!known) await new Promise((ok) => { const t = setInterval(() => { if (known) { clearInterval(t); ok(); } }, 100); });
    if (!on) return false;
    if (!marks.has(uuid)) marks.set(uuid, ask('verified/' + uuid).then((a) => a.verified, () => false));
    return marks.get(uuid);
  }

  // ---------- pages ----------
  const NOTES = { cancelled: 'You cancelled signing in. Nothing was saved.', expired: 'That took too long, so signing in was stopped. Try again.', failed: 'Discord didn’t let us finish signing in. Try again in a moment.', deleted: 'Everything we had about you is deleted. Goals on this device stay until you clear them.', out: 'You’re signed out. Goals on this device stay here.' };
  const card = (...kids) => h('section', { class: 'glass' }, kids);
  const say = (text, tone) => h('p', { class: `status ${tone || ''}`, role: 'status' }, text);
  let note = '', tone = '', typed = '', busy = false, sure = false;
  async function act(job) { busy = true; redraw(); try { await job(); } catch (e) { note = e.message; tone = 'bad'; } busy = false; redraw(); }
  const press = (name, text, onclick, cls = '') => h('button', { type: 'button', name, class: `btn ${cls}`, disabled: busy, onclick }, text);
  const player = (name) => act(async () => {
    typed = name;
    const answer = await ask('link', { name }); me = { name: answer.name, player: answer.player }; sent = typed = ''; marks.delete(me.player.uuid);
    note = me.player.verified ? 'Verified! Everyone who looks up this player sees the mark.' : answer.why === 'other' ? 'Linked, but MCSR Ranked shows a different Discord account for this player, so it can’t be verified.' : 'Linked. To verify it, make your Discord public on MCSR Ranked first.'; tone = me.player.verified ? 'good' : '';
    await sync();
  });

  function page(arg, recent) {
    if (NOTES[arg]) { note = NOTES[arg]; tone = ''; history.replaceState(null, '', '#/account'); }
    const said = note && say(note, tone);
    if (!known) return [card(h('h1', {}, 'Your account'), h('p', {}, 'One moment…'))];
    if (!on) return [card(h('h1', {}, 'Your account'), said, h('p', {}, 'Signing in isn’t available here right now. Everything else works without it.'))];
    if (!me) return [card(h('h1', {}, 'Sign in'), said, h('p', {}, 'You don’t need an account to use BetterAtRanked. Signing in adds two things:'),
      h('ul', {}, h('li', {}, 'Your goals, fixes and advancements on every device.'), h('li', {}, 'A verified mark on your player page, if your Discord is linked on MCSR Ranked.')),
      h('p', {}, h('a', { class: 'btn go', href: `/api/login?back=${encodeURIComponent('#/account')}` }, 'Sign in with Discord')),
      h('p', { class: 'muted small' }, 'We only see your Discord ID and name, never your email, messages or servers. ', h('a', { href: '#/privacy' }, 'What we save')))];
    const p = me.player, submit = (e) => { e.preventDefault(); const name = new FormData(e.currentTarget).get('player').trim(); if (name) player(name); };
    return [
      card(h('h1', {}, 'Your account'), h('p', {}, 'Signed in with Discord as ', h('span', { class: 'name' }, me.name), '.'), said,
        h('div', { class: 'row' }, p && h('a', { class: 'btn go', href: `#/player/${encodeURIComponent(p.name)}/goals` }, 'Open my goals'), press('out', 'Sign out', () => act(async () => { await ask('logout', {}); me = null; sent = ''; note = NOTES.out; tone = ''; label(); })))),
      card(h('h2', {}, 'Your Minecraft player'),
        p ? h('p', {}, h('span', { class: 'name' }, p.name), ' ', p.verified ? h('span', { class: 'verified' }, '✓ Verified') : h('span', { class: 'muted' }, 'Not verified')) : h('p', {}, 'Tell us who you are, and that player’s goals and advancements are saved to your account.'),
        p && !p.verified && [h('p', {}, 'Your goals are saved either way. To get the mark:'), h('ol', {}, h('li', {}, 'Link this Discord account in your MCSR Ranked profile settings.'), h('li', {}, 'Make that connection public.'), h('li', {}, 'Press “Check again”. You can make it private again afterwards.')), h('p', {}, press('check', busy ? 'Checking…' : 'Check again', () => player(p.name), 'go'))],
        h('form', { class: 'search', onsubmit: submit }, h('label', { class: 'hidden', for: 'my-player' }, 'Minecraft username'), h('input', { id: 'my-player', name: 'player', type: 'text', placeholder: 'Minecraft username', value: typed || (p ? null : recent) || null, autocomplete: 'off', spellcheck: 'false', maxlength: 16, required: true }), h('button', { class: `btn ${p ? '' : 'go'}`, type: 'submit', name: 'link', disabled: busy }, p ? 'Change player' : 'This is me')),
        p && h('p', { class: 'muted small' }, 'Changing player removes the goals saved online for the old one.')),
      card(h('h2', {}, 'Delete my data'), h('p', {}, 'Removes your account and everything saved online, right away. It can’t be undone.'),
        sure ? h('div', { class: 'row' }, press('really', 'Yes, delete everything', () => act(async () => { await ask('forget', {}); if (me.player) marks.delete(me.player.uuid); me = null; sent = ''; sure = false; note = NOTES.deleted; tone = ''; label(); }), 'danger'), press('keep', 'Keep it', () => { sure = false; redraw(); })) : press('delete', 'Delete my data', () => { sure = true; redraw(); }),
        h('p', { class: 'muted small' }, h('a', { href: '#/privacy' }, 'What we save'))),
    ];
  }
  const leave = () => { note = typed = ''; sure = false; };

  const privacy = () => [
    card(h('h1', {}, 'Privacy'), h('p', {}, 'Short version: you can use the whole site without an account, there are no ads or tracking cookies, and you can delete your account data yourself at any time.')),
    card(h('h2', {}, 'Without an account'), h('p', {}, 'Players you look up, their matches, your goals and advancements are kept in your own browser. Clearing your browser data removes them.'),
      h('p', {}, 'Your browser asks MCSR Ranked for match data and Google for the pixel font, so those services see your IP address, like any site you visit. Cloudflare hosts this site and sees it too. Our server fetches player skins from Mojang, PlayerDB or MC-Heads, so those only see which player was looked up, not you.'),
      h('p', {}, 'Cloudflare Web Analytics counts visits, so we know how many people use the site. It uses no cookies. It sees the page address, the site you came from, your country, and your browser and device type.')),
    card(h('h2', {}, 'If you sign in with Discord'), h('p', {}, 'We save:'),
      h('ul', {}, h('li', {}, 'your Discord ID and display name'), h('li', {}, 'the Minecraft player you link, and when it was verified'), h('li', {}, 'that player’s goals, fixes and advancements'), h('li', {}, 'when you first signed in, and a sign-in that ends after 30 days')),
      h('p', {}, 'We never get your password, email, messages or servers. We use one cookie, to keep you signed in, and one more for a few minutes while you sign in.'),
      h('p', {}, 'Other people can only see one thing: the verified mark on your player page. Your Discord name is never shown.')),
    card(h('h2', {}, 'Who gets it'), h('p', {}, 'Nobody. It’s stored with Cloudflare, which hosts the site, and isn’t sold or shared. To check your player, we ask MCSR Ranked for its public profile.')),
    card(h('h2', {}, 'Deleting it'), h('p', {}, 'Press “Delete my data” on the ', h('a', { href: '#/account' }, 'account page'), '. It’s gone right away, apart from Cloudflare’s own short-term backups.')),
  ];

  window.Account = { start, changed, verified, page, privacy, leave };
})();
