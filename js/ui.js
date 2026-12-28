// Shared building blocks: elements, formatting, tooltip and charts.
(function () {
  // Text always goes in as text nodes, so names from the API can never become markup.
  function h(tag, props, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (k === 'style') for (const [p, val] of Object.entries(v)) node.style.setProperty(p, val);
      else node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...kids.flat(Infinity).filter((x) => x != null && x !== false && x !== ''));
    return node;
  }
  function svg(tag, attrs, ...kids) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.append(...kids);
    return node;
  }

  const time = (ms) => {
    if (ms == null) return '–';
    const s = Math.round(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const signed = (ms) => (Math.round(ms / 1000) === 0 ? '0:00' : (ms > 0 ? '+' : '−') + time(Math.abs(ms)));
  const percent = (x) => (x == null ? '–' : Math.round(x * 100) + '%');
  const title = (s) => (s ? s.toLowerCase().split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') : 'Unknown');
  const day = (sec) => new Date(sec * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const ago = (ms) => { const m = Math.floor((Date.now() - ms) / 60e3); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`; };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
  const icon = (src, cls = 'slot') => h('span', { class: cls }, h('img', { src, alt: '', width: 32, height: 32 }));
  const links = (list) => h('ul', { class: 'links' }, list.map(([text, href]) => h('li', {}, h('a', { class: 'btn', href, ...(href.startsWith('#') ? {} : { target: '_blank', rel: 'noopener' }) }, text))));
  const head = (cells) => h('thead', {}, h('tr', {}, cells.map((c, i) => h('th', { scope: 'col', class: i ? 'num' : null }, c))));
  const select = (label, value, options, onchange) => h('label', { class: 'field' }, h('span', {}, label),
    h('select', { onchange: (e) => onchange(e.target.value) }, options.map(([v, text]) => h('option', { value: v, selected: String(v) === String(value) }, text))));
  const logo = (elo) => h('img', { class: 'logo', src: Splits.rankLogo(elo), alt: '' });
  const badge = (letter, size = '') => h('span', { class: `grade g-${letter} ${size}`, role: 'img', 'aria-label': `Grade ${letter}` }, letter);
  const xpBar = (done, total, label, image) => h('div', { class: 'xp' }, h('div', { class: 'xp-label' }, image, label),
    h('div', { class: 'xp-track', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total || 1, 'aria-valuenow': done, 'aria-label': label }, h('div', { class: 'xp-fill', style: { width: (total ? (done / total) * 100 : 0) + '%' } })));

  // ---------- tooltip ----------
  const tip = document.getElementById('tip');
  function showTip(text, x, y) {
    tip.textContent = text;
    tip.hidden = false;
    const w = tip.offsetWidth, ht = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px';
    tip.style.top = (y - ht - 14 < 8 ? y + 18 : y - ht - 14) + 'px';
  }
  const hideTip = () => { tip.hidden = true; };
  const tipFor = (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) { const b = t.getBoundingClientRect(); showTip(t.dataset.tip, b.left + b.width / 2, b.top); }
  };
  document.addEventListener('pointerover', tipFor);
  document.addEventListener('focusin', tipFor);
  document.addEventListener('pointerout', (e) => { if (e.target.closest && e.target.closest('[data-tip]')) hideTip(); });
  document.addEventListener('focusout', hideTip);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  addEventListener('scroll', hideTip, { passive: true });

  // ---------- charts ----------
  // Your time as a marker over the middle half of a rank's times.
  function strip(mine, theirs, rankName) {
    if (mine.median == null || theirs.median == null) return h('span', { class: 'muted' }, '–');
    const max = Math.max(mine.median, theirs.high) * 1.12, x = (v) => (v / max) * 100 + '%';
    const text = `You ${time(mine.median)}. ${rankName} ${time(theirs.median)}, with the middle half between ${time(theirs.low)} and ${time(theirs.high)}.`;
    return h('div', { class: 'strip', tabindex: 0, role: 'img', 'aria-label': text, 'data-tip': text },
      h('span', { class: 'band', style: { left: x(theirs.low), width: ((theirs.high - theirs.low) / max) * 100 + '%' } }),
      h('span', { class: 'mid', style: { left: x(theirs.median) } }), h('span', { class: 'you', style: { left: x(mine.median) } }));
  }

  // Compares the newer half of a list with the older half. Needs 6 values. Oldest first.
  function trend(values) {
    if (values.length < 6) return null;
    const mid = Math.floor(values.length / 2), med = (l) => Splits.quantile([...l].sort((a, b) => a - b), 0.5);
    return med(values.slice(mid)) - med(values.slice(0, mid));
  }
  function trendNote(values) {
    const d = trend(values);
    if (d == null) return h('span', { class: 'trend' }, 'Too few for a trend');
    const s = Math.round(Math.abs(d) / 1000);
    return s < 3 ? h('span', { class: 'trend' }, 'Steady lately') : h('span', { class: `trend ${d < 0 ? 'good' : 'bad'}` }, `${time(Math.abs(d))} ${d < 0 ? 'faster' : 'slower'} lately`);
  }
  // Tiny line of times, oldest to newest. Lower is faster.
  function spark(values) {
    if (values.length < 3) return null;
    const W = 120, H = 32, lo = Math.min(...values), hi = Math.max(...values), y = (v) => 4 + (1 - (v - lo) / (hi - lo || 1)) * (H - 8), x = (i) => 3 + (i / (values.length - 1)) * (W - 6);
    const text = `Last ${values.length} times, oldest to newest. Lower is faster. Between ${time(lo)} and ${time(hi)}, most recent ${time(values[values.length - 1])}.`;
    return h('span', { class: 'spark', tabindex: 0, role: 'img', 'aria-label': text, 'data-tip': text }, svg('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' },
      svg('path', { d: values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('') }), svg('rect', { x: x(values.length - 1) - 3, y: y(values[values.length - 1]) - 3, width: 6, height: 6 })));
  }

  // One line over time. points: [{ value, note }], oldest first. marks: [{ value, label }].
  function lineChart(points, { summary, marks = [], format = String, from, to, pad = 25 }) {
    if (points.length < 2) return h('p', {}, 'Play a few more ranked matches to see this chart.');
    const small = innerWidth < 640, W = small ? 400 : 800, H = small ? 240 : 260, L = 48, R = marks.length ? 108 : 16, T = 14, B = 30, vals = points.map((p) => p.value), lo = Math.min(...vals) - pad, hi = Math.max(...vals) + pad;
    const x = (i) => L + (i / (points.length - 1)) * (W - L - R), y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B), text = (attrs, str) => svg('text', attrs, document.createTextNode(str));
    const chart = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', tabindex: 0, 'aria-label': `${summary} Use the arrow keys to read each point.` });
    const steps = format === time ? [15e3, 30e3, 60e3, 120e3, 300e3] : [25, 50, 100, 200, 500], step = steps.find((s) => (hi - lo) / s <= 5) || steps[4];
    for (let v = Math.ceil(lo / step) * step; v < hi; v += step) chart.append(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'gridline' }), text({ x: L - 8, y: y(v) + 5, 'text-anchor': 'end' }, format(v)));
    marks.filter((m) => m.value > lo && m.value < hi).forEach((m) => chart.append(svg('line', { x1: L, x2: W - R, y1: y(m.value), y2: y(m.value), class: 'rankline' }), text({ x: W - R + 8, y: y(m.value) + 5 }, m.label)));
    chart.append(text({ x: L, y: H - 6 }, from), text({ x: W - R, y: H - 6, 'text-anchor': 'end' }, to), svg('path', { class: 'line', d: points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('') }));
    const cross = svg('line', { class: 'cross', y1: T, y2: H - B, visibility: 'hidden' }), dot = svg('rect', { class: 'dot', width: 10, height: 10, visibility: 'hidden' });
    chart.append(cross, dot);
    let at = points.length - 1;
    const show = (i) => {
      at = Math.max(0, Math.min(points.length - 1, i));
      const px = x(at), py = y(points[at].value), box = chart.getBoundingClientRect();
      cross.setAttribute('x1', px); cross.setAttribute('x2', px); dot.setAttribute('x', px - 5); dot.setAttribute('y', py - 5);
      [cross, dot].forEach((n) => n.setAttribute('visibility', 'visible'));
      showTip(points[at].note, box.left + (px / W) * box.width, box.top + (py / H) * box.height);
    };
    const hide = () => { [cross, dot].forEach((n) => n.setAttribute('visibility', 'hidden')); hideTip(); };
    chart.addEventListener('pointermove', (e) => { const b = chart.getBoundingClientRect(); show(Math.round(((((e.clientX - b.left) / b.width) * W - L) / (W - L - R)) * (points.length - 1))); });
    chart.addEventListener('pointerleave', hide);
    chart.addEventListener('blur', hide);
    chart.addEventListener('keydown', (e) => { const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (move) { e.preventDefault(); show(at + move); } });
    return chart;
  }

  window.UI = { h, time, signed, percent, title, day, ago, plural, icon, logo, badge, links, head, select, xpBar, hideTip, strip, trend, trendNote, spark, lineChart };
})();
