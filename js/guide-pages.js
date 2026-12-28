// Draws the Guides pages from js/library.js. app.js decides the level, the address of each topic and the personal picks.
(function () {
  const { h, icon, links, xpBar } = UI;
  const { TOPICS, LEVELS, IDENTIFY, ROUTES, RULES, CHECKED, CREDIT } = Library;
  // Parts of the bastion page that can be linked to, next to the guides themselves.
  const PARTS = ['tell-apart', 'look-closer', 'good-gap', 'housing', 'stables', 'bridge', 'treasure', ...IDENTIFY.compare.map((c) => c.id)];
  const S = window.SpeedGuides;
  const topicOf = (id) => (id === 'languages' ? Library.topicOf('search-crafting') : Library.topicOf(id)) || (PARTS.includes(id) ? Library.topicOf('bastions') : undefined);
  const address = (path) => new URL(path, document.baseURI).href;
  const tag = (level) => h('span', { class: `level l-${level}` }, LEVELS[level].name);
  const shot = ([file, text]) => h('figure', { class: `shot ${file.split('_')[0]}` }, h('div', {}, h('img', { src: address(`images/guides/${file}.webp`), alt: text, width: 960, height: 600, loading: 'lazy' }),
    (IDENTIFY.pins[file] || []).map(([x, y, label]) => h('span', { class: label ? 'pin' : 'pin ring', 'aria-hidden': 'true', style: { left: x + '%', top: y + '%' } }, label))), h('figcaption', {}, text));

  // ctx: { level, heading, done, onDone }
  function guide(g, ctx, n) {
    const finished = n && ctx.done.includes(g.id);
    return h('details', { class: 'guide', id: 'g-' + g.id, open: g.id === ctx.open },
      h('summary', {}, n && h('span', { class: `step ${finished ? 'done' : ''}`, role: 'img', 'aria-label': finished ? `Step ${n}, done` : `Step ${n}` }, finished ? '✓' : String(n)), h('span', { class: 'guide-title' }, g.title, h('small', {}, g.why)), !n && tag(g.level)),
      h('div', { class: 'guide-body' }, h('ol', {}, g.steps.map((s) => h('li', {}, s))), g.rule && h('p', { class: 'rule' }, h('strong', {}, 'Rule: '), g.rule), g.note && h('p', { class: 'muted' }, g.note),
        g.links.length > 0 && links(g.links), n && h('button', { type: 'button', name: 'done-' + g.id, class: 'btn', onclick: () => ctx.onDone(g.id) }, finished ? 'Mark as not done' : 'Mark as done')));
  }
  // The reader's own level comes first. Past the first level, the basics are folded away at the end.
  function byLevel(guides, ctx) {
    const basics = ctx.level ? guides.filter((g) => !g.level) : [];
    return [[ctx.level, ...[0, 1, 2].filter((l) => l !== ctx.level)].map((l) => [l, guides.filter((g) => g.level === l && !basics.includes(g))]).filter(([, set]) => set.length)
      .map(([l, set]) => [h('h3', { class: 'group' }, LEVELS[l].name, l === ctx.level && h('small', {}, 'Your level')), set.map((g) => guide(g, ctx))]),
    basics.length > 0 && h('details', { class: 'basics', open: basics.some((g) => g.id === ctx.open) }, h('summary', {}, `Basics you probably know (${basics.length})`), basics.map((g) => guide(g, ctx)))];
  }

  // ---------- search crafting ----------
  const CRAFTS = window.MCSR_CRAFTS || [], IN_ENGLISH = { fy_nl: 'Frisian', no_no: 'Norwegian', nn_no: 'Norwegian, Nynorsk', da_dk: 'Danish', is_is: 'Icelandic', ovd: 'Elfdalian', so_so: 'Somali' };
  const plain = (names) => names.map((n, i) => (i ? n.toLowerCase() : n[0] + n.slice(1).toLowerCase()));
  const lettersOf = (search) => [...(search[0] === ':' ? search : search.replace(/_/g, ' '))];
  const key = (c) => h('kbd', { class: c.length > 1 || c === ' ' ? 'wide' : null }, c === ' ' ? 'Space' : c);
  const keys = (search) => h('span', { class: 'keys' }, lettersOf(search).map(key));
  // The searches of one moment in a row, with what to press between them.
  function line(lang, items) {
    const list = items.map((i) => lang.crafts[i][0][0]).filter((s, i, all) => s !== all[i - 1]);
    return h('p', { class: 'line' }, list.map((s, i) => {
      if (!i) return keys(s);
      const was = lettersOf(list[i - 1]), now = lettersOf(s); let same = 0; while (same < was.length && was[same] === now[same]) same++;
      if (same && same >= was.length - 1) return [was.length > same && h('kbd', { class: 'wide' }, 'Backspace'), h('span', { class: 'keys' }, now.slice(same).map(key))];
      return [h('kbd', { class: 'wide' }, 'Shift + Home'), keys(s)];
    }));
  }
  function crafting(ctx) {
    const lang = CRAFTS.find((l) => l.id === ctx.lang) || CRAFTS[0], english = lang.id === 'en_us', all = Object.values(lang.crafts).flat();
    const special = [...new Set(all.flatMap(([s]) => lettersOf(s)))].filter((c) => !/[a-z0-9 +\-.:_]/.test(c)), short = (name) => name.split(' (')[0];
    return [h('section', { class: 'glass', id: 'g-languages' }, h('h2', {}, 'Pick a language'), h('p', {}, 'Set the same one in Minecraft under Options, Language. The game’s texts and subtitles change with it, so learn the few words you need.'),
      h('div', { class: 'hotbar languages', role: 'group', 'aria-label': 'Language' }, CRAFTS.map((l) => h('button', { type: 'button', name: 'lang-' + l.id, 'aria-pressed': String(l === lang), onclick: () => ctx.onLang(l.id) }, short(l.name), h('small', {}, IN_ENGLISH[l.id] || 'Default')))),
      h('p', {}, h('strong', {}, lang.name + '. '), lang.about), h('p', {}, special.length ? ['Letters to add to your keyboard: ', h('span', { class: 'keys' }, special.map(key))] : 'You don’t need any extra letters for this one.'),
      links([[`Full ${short(lang.name)} sheet by ${lang.by}`, lang.sheet]])),
    S.MOMENTS.map((m) => h('section', { class: 'glass', id: 'g-' + m.id }, h('h2', {}, m.name), h('p', { class: 'muted' }, m.text), h('table', { class: 'grid crafts' },
      h('thead', {}, h('tr', {}, ['Item', 'Type', 'Also shows'].map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, Object.entries(m.items).map(([id, name]) => lang.crafts[id].map(([search, own, en, extra], n) => h('tr', {}, h('th', { scope: 'row' }, lang.crafts[id].length > 1 ? plain(en).join(' or ') : name, !english && h('small', {}, own.join(', '))),
        h('td', {}, keys(search)), h('td', { class: extra.length ? null : 'muted' }, extra.length ? plain(extra).join(', ') : 'Nothing else'))))))
      , m.line && [h('h3', {}, 'All in one go'), line(lang, m.line)])),
    h('section', { class: 'glass' }, h('h2', {}, 'Works in every language'), h('p', {}, 'These look at item ids and hidden tool numbers instead of names.'), h('table', { class: 'grid crafts' }, h('tbody', {}, S.EVERYWHERE.map(([s, name]) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, keys(s))))))),
    h('section', { class: 'glass' }, h('h2', {}, 'How to do it'), byLevel(S.SEARCH, ctx), h('p', { class: 'muted small' }, 'We tested every search above against the item names and recipes of 1.16.1, with the things you normally carry at that moment. Other items in your inventory can add more results.'))];
  }

  // ---------- packing ----------
  let trip = { pearls: 10, halves: 20 };
  function breadBox() {
    const out = h('div', { class: 'answer', 'aria-live': 'polite' });
    const show = () => {
      const points = S.need(trip.pearls, trip.halves), bread = Math.ceil(points / 11);
      out.replaceChildren(h('p', { class: 'amount' }, `${bread} bread`), h('p', {}, `That’s ${UI.plural(Math.ceil(bread / 3), 'hay bale')}. The same amount of food in other forms:`),
        h('ul', {}, S.FOOD.slice(1).map(([name, worth]) => h('li', {}, `${Math.ceil(points / worth)} × ${name.toLowerCase()}`))));
    };
    show();
    return h('div', { class: 'bread' }, h('div', {}, UI.select('Pearls you throw', trip.pearls, [4, 6, 8, 10, 12, 14, 16].map((n) => [n, `${n} pearls`]), (v) => { trip.pearls = Number(v); show(); }),
      UI.select('Other damage you take', trip.halves, [[10, '5 hearts, a clean run'], [20, '10 hearts, a normal run'], [40, '20 hearts, a rough run']], (v) => { trip.halves = Number(v); show(); })), out);
  }
  function packing() {
    const planks = S.WOOD.reduce((a, [, n]) => a + n, 0), walk = S.COST.blocks * S.COST.block;
    return [h('section', { class: 'glass', id: 'g-bread' }, h('h2', {}, 'How much bread to take'), h('p', {}, `Distance hardly matters. Sprint-jumping from your portal to the bastion, the fortress and the stronghold is about ${S.COST.blocks} blocks at worst, which costs under 3 bread. Healing is what eats your food: every 3 pearls cost about 2 bread.`),
      breadBox(), h('p', {}, 'A good habit is 4 hay bales, which is 12 bread. Take 7 if you die to low food a lot. That’s 63 wheat, so it still fits in one slot. More than 7 only costs time.'),
      h('details', {}, h('summary', {}, 'How this is worked out'), h('p', {}, 'Healing half a heart uses 1.5 food points, and a pearl does 2.5 hearts of damage. Sprint-jumping uses about 1 point every 27 blocks. A bread gives 11 points: 5 hunger and 6 saturation. You start with 25, but can’t sprint on the last 6.'), h('p', {}, 'It assumes you heal everything back. If you do a hunger reset, you get a full bar for free, which saves about 4 bread.'), h('p', {}, 'The last stretch, to the stronghold, isn’t fixed by Ranked. We counted 300 blocks for it.'))),
    h('section', { class: 'glass', id: 'g-wood' }, h('h2', {}, 'How much wood to take'), h('p', { class: 'amount' }, `${Math.ceil(planks / 4)} logs`), h('table', { class: 'grid' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'For'), h('th', { scope: 'col', class: 'num' }, 'Planks'), h('th', { scope: 'col' }, 'Why'))),
      h('tbody', {}, S.WOOD.map(([what, n, why]) => h('tr', {}, h('th', { scope: 'row' }, what), h('td', { class: 'num' }, String(n)), h('td', {}, why))), h('tr', {}, h('th', { scope: 'row' }, 'Total'), h('td', { class: 'num' }, h('strong', {}, String(planks))), h('td', {}, `${Math.ceil(planks / 4)} logs, with a few planks left over`)))),
      h('ul', {}, h('li', {}, 'Ocean seeds: take 13. You need 6 planks for doors at the magma portal, and have no village beds.'), h('li', {}, 'Each respawn anchor you make saves a bed, so 3 planks.'), h('li', {}, 'Crimson and warped stems work too. If one is next to your portal, leave with less.'))),
    h('section', { class: 'glass', id: 'g-blocks' }, h('h2', {}, 'How many blocks to take'), h('p', { class: 'amount' }, '1 stack'), h('p', {}, 'Ranked checks that the way to the bastion and on to the fortress is open, so you rarely bridge far. The routes themselves need about 28 blocks for Treasure and 15 for Bridge or Stables. Leaves, dirt or cobblestone all work. Go to 2 stacks only if you bridge a lot.')),
    h('section', { class: 'glass', id: 'g-distances' }, h('h2', {}, 'How far everything is'), h('p', {}, 'Ranked only uses seeds that stay within these limits, so this is the furthest you ever go. Times are for sprint-jumping in a straight line.'),
      h('table', { class: 'grid' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'From and to'), ['Chunks', 'Blocks', 'Time'].map((c) => h('th', { scope: 'col', class: 'num' }, c)))), h('tbody', {}, S.RANGES.map(([what, n]) => h('tr', {}, h('th', { scope: 'row' }, what), h('td', { class: 'num' }, String(n)), h('td', { class: 'num' }, String(n * 16)), h('td', { class: 'num' }, `${Math.round((n * 16) / 7.13)} s`))))),
      h('ul', {}, h('li', {}, 'Your bastion is the one closest to 0, 0. The next one is at least 10 chunks further out.'), h('li', {}, 'The nearest strongholds are 160 to 352 Nether blocks from 0, 0. That’s vanilla, not a Ranked limit.'), h('li', {}, 'If you’ve gone 14 chunks out without seeing a bastion, you’re on the wrong side of 0, 0.')), links([['Ranked seed rules', S.SEEDS]]))];
  }

  function steps(topic, ctx) {
    const left = topic.guides.filter((g) => !ctx.done.includes(g.id)), at = topic.guides.length - left.length;
    return h('section', { class: 'glass' }, xpBar(at, topic.guides.length, at === topic.guides.length ? 'All steps done' : `${at} of ${topic.guides.length} steps done`), topic.guides.map((g, i) => guide(g, { ...ctx, open: ctx.open || (left[0] && left[0].id) }, i + 1)));
  }

  const JUMP = [['tell-apart', 'Which one is it?'], ['look-closer', 'Housing or Stables?'], ['good-gap', 'Stables gaps'], ...Object.keys(ROUTES).map((k) => [k.toLowerCase(), UI.title(k)])];
  function bastions(ctx) {
    const compare = (c) => h('div', { class: 'compare', id: 'g-' + c.id }, h('h3', {}, c.title), h('p', {}, c.text), c.tip && h('p', { class: 'muted' }, c.tip), c.pics && h('div', { class: `shots n${c.pics.length}` }, c.pics.map(shot)), c.small && h('div', { class: 'shots n2' }, c.small.map(shot)));
    return [
      h('section', { class: 'glass', id: 'g-tell-apart' }, h('h2', {}, 'Which bastion is it?'), h('p', {}, 'Learn the shapes first. We’ve removed the Nether around them here, so expect to see only a part of this.'),
        h('div', { class: 'wholes' }, IDENTIFY.wholes.map(([id, name, text]) => h('a', { href: ctx.link(id) }, h('img', { src: address(`images/guides/whole_${id}.webp`), alt: '', width: 960, height: 600, loading: 'lazy' }), h('h3', {}, name), h('p', {}, text)))),
        h('h3', { class: 'group' }, 'If you only see one thing'),
        h('table', { class: 'grid tells' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'You see'), h('th', { scope: 'col' }, 'It’s'))), h('tbody', {}, IDENTIFY.checks.map(([see, is]) => h('tr', {}, h('td', {}, see), h('td', {}, h('strong', {}, is))))))),
      h('section', { class: 'glass', id: 'g-look-closer' }, h('h2', {}, 'Housing or Stables?'), h('p', {}, 'These two look the most alike, and Bridge shares some of their parts. Any one of these checks is enough.'), IDENTIFY.compare.map(compare)),
      h('section', { class: 'glass', id: 'g-good-gap' }, h('h2', {}, IDENTIFY.gap.title), h('p', {}, IDENTIFY.gap.text), h('ul', {}, IDENTIFY.gap.list.map((t) => h('li', {}, t))), h('div', { class: 'shots n2' }, IDENTIFY.gap.pics.map(shot))),
      Object.entries(ROUTES).map(([key, r]) => h('section', { class: 'glass', id: 'g-' + key.toLowerCase() }, h('h2', {}, UI.title(key)), h('p', {}, r.text),
        r.routes.map(([level, title, text, list]) => h('div', { class: 'route' }, h('h3', {}, title, tag(level)), h('p', {}, text), links(list))))),
    ];
  }

  // ctx: { level, topic, anchor, link(id), picks, playerText, onLevel, top, done, onDone }
  function page(ctx) {
    const topic = ctx.topic && topicOf(ctx.topic), H = ctx.top ? 'h1' : 'h2', open = topic && ctx.topic !== topic.id ? ctx.topic : null, inner = { ...ctx, open };
    const intro = h('section', { class: 'glass' }, h(H, {}, 'Guides'), h('p', {}, ctx.playerText || 'Pick your level and we’ll show the right guides first.'),
      h('div', { class: 'hotbar levels', role: 'group', 'aria-label': 'Your level' }, LEVELS.map((l, i) => h('button', { type: 'button', name: 'level' + i, 'aria-pressed': String(i === ctx.level), onclick: () => ctx.onLevel(i) }, h('span', {}, l.who), h('small', {}, l.text)))));
    const shown = TOPICS.filter((t) => !t.beginner || !ctx.level || t === topic), nav = h('nav', { class: 'topics', 'aria-label': 'Guide topics' }, (ctx.level ? shown : [...shown.filter((t) => t.beginner), ...shown.filter((t) => !t.beginner)]).map((t) => h('a', { href: ctx.link(t.id), 'aria-current': t === topic ? 'page' : null }, h('span', { class: 'topic-art', style: { 'background-image': `url("${address(`images/scenes/${t.picture}.webp`)}")` } }), h('span', {}, t.name))));
    const credit = h('p', { class: 'on-scene small' }, 'Written by us, using ', h('a', { href: CREDIT, target: '_blank', rel: 'noopener' }, 'Couriway’s Ultimate Minecraft Speedrun Guide'), ', the ', h('a', { href: 'https://mcsr.miraheze.org/wiki/Main_Page', target: '_blank', rel: 'noopener' }, 'MCSR Wiki'), ` and the videos linked in each guide. Last checked ${CHECKED}.`);
    if (topic) {
      return [intro, nav, h('section', { class: 'glass topic-head', id: 'topic' }, topic.stage != null && icon(Art.stages[topic.stage]), h('div', {}, h('h2', {}, topic.name), h('p', {}, topic.text)), topic.id === 'bastions' && h('nav', { class: 'jump', 'aria-label': 'On this page' }, JUMP.map(([id, name]) => h('a', { class: 'btn', href: ctx.link(id) }, name)))),
        topic.ordered ? steps(topic, inner) : topic.id === 'search-crafting' ? crafting(inner) : topic.id === 'packing' ? packing() : [topic.id === 'bastions' && bastions(inner), h('section', { class: 'glass' }, topic.id === 'bastions' && h('h2', {}, 'In every bastion'), byLevel(topic.guides, inner))], credit];
    }
    const start = TOPICS.find((t) => t.beginner), next = start.guides.find((g) => !ctx.done.includes(g.id));
    return [intro,
      ctx.level === 0 && next && h('section', { class: 'glass begin' }, h('div', {}, h('h2', {}, ctx.done.length ? 'Carry on where you stopped' : 'Start here'), h('p', {}, `${start.guides.length} steps from installing the game to killing the dragon. Next up: ${next.title.toLowerCase()}.`)), h('a', { class: 'btn go', href: ctx.link(next.id) }, ctx.done.length ? 'Next step' : 'First step')),
      ctx.level > 0 && h('section', { class: 'glass' }, h('h2', {}, 'Faster hands, lighter bags'), h('div', { class: 'offers' }, TOPICS.slice(0, 3).map((t) => h('a', { href: ctx.link(t.id) }, h('h3', {}, t.name), h('p', {}, t.text))))),
      ctx.picks && ctx.picks.length > 0 && h('section', { class: 'glass' }, h('h2', {}, 'Picked for you'), h('p', {}, 'From your own matches, the guides most likely to win you more.'), h('ol', { class: 'picks' }, ctx.picks.map((p) => h('li', {}, h('a', { href: ctx.link(p.guide.id) }, p.guide.title), h('span', {}, p.reason), tag(p.guide.level))))),
      h('h2', { class: 'on-scene' }, 'All topics'), nav,
      h('section', { class: 'glass' }, h('h2', {}, 'What’s allowed in Ranked'), h('div', { class: 'rules' }, h('div', {}, h('h3', { class: 'good' }, 'Allowed'), h('ul', {}, RULES.allowed.map((t) => h('li', {}, t)))), h('div', {}, h('h3', { class: 'bad' }, 'Not allowed'), h('ul', {}, RULES.banned.map((t) => h('li', {}, t))))), links(RULES.links)), credit];
  }
  // Brings the thing the address points at into view, once the page is drawn.
  function reveal(id) {
    const topic = id && topicOf(id), el = id && (document.getElementById('g-' + id) || (topic && document.getElementById('topic')));
    if (el && (el.id !== 'topic' || el.getBoundingClientRect().top > innerHeight * 0.7 || el.getBoundingClientRect().top < 0)) { el.scrollIntoView(); document.fonts.ready.then(() => el.isConnected && el.scrollIntoView()); } // again once the pixel font is in, because it changes the heights
  }
  window.GuidePages = { page, reveal, topicOf };
})();
