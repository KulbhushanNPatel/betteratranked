// The share card: draws a player's results on a picture of 1200 by 630, the size Discord and other sites show in full.
(function () {
  const { h, select } = UI;
  const W = 1200, H = 630, PIXEL = '"Jersey 10", monospace', PLAIN = 'system-ui, "Segoe UI", Roboto, sans-serif';
  const GRADE = { S: '#ffd94a', A: '#7fe07f', B: '#79c4ff', C: '#ffb066', D: '#ff8f8f' };
  const SCENES = [['village', 'Village'], ['shipwreck', 'Shipwreck'], ['desert_temple', 'Desert temple'], ['ruined_portal', 'Ruined portal'], ['buried_treasure', 'Beach'], ['find_bastion', 'Nether'], ['housing', 'Housing'], ['stables', 'Stables'], ['treasure', 'Treasure'], ['bridge', 'Bridge'], ['fortress', 'Fortress'], ['blind', 'Blind portal'], ['stronghold', 'Stronghold'], ['end', 'The End']];
  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

  // card: { name, rank, logo, grade, better, splits: [[name, letter]], facts: [[label, value]], season, site }
  async function paint(canvas, card, scene) {
    const g = canvas.getContext('2d'), [back, logo, site] = await Promise.all([load(`images/scenes/${scene}.webp`), load(card.logo), load('images/logo/logo.png'), document.fonts.load(`40px ${PIXEL}`).catch(() => 0)]);
    const text = (t, x, y, size, { font = PIXEL, colour = '#fff', align = 'left', weight = '', max } = {}) => {
      g.textAlign = align; g.textBaseline = 'alphabetic';
      do g.font = `${weight} ${size}px ${font}`.trim(); while (max && g.measureText(t).width > max && size-- > 18);
      g.fillStyle = 'rgba(8, 10, 16, .85)'; g.fillText(t, x + 3, y + 3); g.fillStyle = colour; g.fillText(t, x, y);
    };
    const block = (letter, x, y, s) => { const e = Math.max(3, Math.round(s / 24)); g.fillStyle = GRADE[letter]; g.fillRect(x, y, s, s); g.fillStyle = 'rgba(255, 255, 255, .55)'; g.fillRect(x, y, s, e); g.fillRect(x, y, e, s); g.fillStyle = 'rgba(0, 0, 0, .3)'; g.fillRect(x, y + s - e, s, e); g.fillRect(x + s - e, y, e, s); g.font = `${s * 0.92}px ${PIXEL}`; g.textAlign = 'center'; g.fillStyle = '#10131b'; g.fillText(letter, x + s / 2, y + s * 0.77); };

    g.fillStyle = '#10131b'; g.fillRect(0, 0, W, H);
    if (back) { const k = Math.max(W / back.width, H / back.height); g.drawImage(back, (W - back.width * k) / 2, (H - back.height * k) / 2, back.width * k, back.height * k); }
    for (const [x0, y0, x1, y1, stops] of [[0, 0, W, 0, [[0, .88], [.62, .55], [1, .35]]], [0, H, 0, 0, [[0, .94], [.42, .72], [.75, 0]]]]) { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, a]) => f.addColorStop(at, `rgba(13, 17, 27, ${a})`)); g.fillStyle = f; g.fillRect(0, 0, W, H); }

    const right = card.grade ? 250 : 0;
    g.imageSmoothingEnabled = false; if (logo) g.drawImage(logo, 56, 56, 120, 120);
    text(card.name, 206, 112, 64, { font: PLAIN, weight: '700', max: W - 206 - 60 - right });
    text(card.rank, 206, 168, 46, { colour: '#d3dbe6', max: W - 206 - 60 - right });
    if (card.grade) { block(card.grade, W - 56 - 190, 56, 190); text(card.better, W - 56, 284, 32, { align: 'right' }); }
    card.facts.forEach(([label, value], i) => { const x = 56 + i * 215; text(label, x, 336, 30, { colour: '#d3dbe6' }); text(value, x, 390, 60, { max: 200 }); });
    // One tile for each split along the bottom.
    const n = card.splits.length, gap = 8, w = (W - 112 - gap * (n - 1)) / n;
    card.splits.forEach(([name, letter], i) => { const x = 56 + i * (w + gap); g.fillStyle = 'rgba(255, 255, 255, .14)'; g.fillRect(x, 416, w, 122); text(name, x + w / 2, 450, 27, { align: 'center', max: w - 10 }); if (letter) block(letter, x + w / 2 - 28, 468, 56); else text('–', x + w / 2, 508, 44, { align: 'center' }); });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (site) g.drawImage(site, 56, 552, (56 * site.width) / site.height, 56); else text(card.site, 56, 594, 40);
    text(card.season, W - 56, 594, 34, { align: 'right', colour: '#d3dbe6' });
  }

  function open(card, first) {
    const canvas = h('canvas', { width: W, height: H, role: 'img', 'aria-label': `Share card for ${card.name}: ${card.rank}${card.grade ? `, performance grade ${card.grade}` : ''}` }), note = h('p', { class: 'muted small', role: 'status' });
    const file = () => new Promise((ok, no) => { try { canvas.toBlob((b) => (b ? ok(b) : no(new Error('empty'))), 'image/png'); } catch (e) { no(e); } }), name = `${card.name}-betteratranked.png`;
    // Browsers don't let a page opened straight from a folder save pictures it has drawn.
    const failed = () => { note.textContent = location.protocol === 'file:' ? 'Your browser only allows this on a web address, not when the page is opened from a folder.' : 'That didn’t work in this browser. Try “Download”, or take a screenshot.'; };
    const act = (job, done) => async () => { try { await job(); note.textContent = done; } catch (e) { if (e.name !== 'AbortError') failed(); } };
    const save = act(async () => { const url = URL.createObjectURL(await file()); h('a', { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000); }, 'Saved to your downloads.');
    const copy = act(() => navigator.clipboard.write([new ClipboardItem({ 'image/png': file() })]), 'Copied. Paste it into Discord with Ctrl + V.');
    const send = act(async () => navigator.share({ files: [new File([await file()], name, { type: 'image/png' })] }), 'Shared.');
    const phone = navigator.canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [new File([''], name, { type: 'image/png' })] });
    const box = h('dialog', { class: 'share', 'aria-labelledby': 'share-title' }, h('div', { class: 'row-head' }, h('h2', { id: 'share-title' }, 'Share card'), h('button', { type: 'button', class: 'btn', onclick: () => box.close() }, 'Close')), canvas,
      h('div', { class: 'share-foot' }, select('Background', first, SCENES, (v) => paint(canvas, card, v)), phone && h('button', { type: 'button', class: 'btn go', onclick: send }, 'Share'), h('button', { type: 'button', class: `btn ${phone ? '' : 'go'}`, onclick: copy }, 'Copy picture'), h('button', { type: 'button', class: 'btn', onclick: save }, 'Download')), note);
    box.addEventListener('close', () => box.remove());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    document.body.append(box); box.showModal();
    return paint(canvas, card, first);
  }
  window.Share = { open, paint, SCENES };
})();
