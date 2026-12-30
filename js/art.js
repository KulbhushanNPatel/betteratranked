// Original pixel art icons, and the page background, drawn in code.
(function () {
  function random(seed) {
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function draw(w, h, paint, seed = 7) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d'), rnd = random(seed);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const colour = paint(x, y, rnd());
      if (colour) { ctx.fillStyle = colour; ctx.fillRect(x, y, 1, 1); }
    }
    return canvas.toDataURL();
  }

  const pick = (list, r) => list[Math.floor(r * list.length)];
  const DIRT = ['#8a6042', '#79533a', '#966c4a', '#6b4931'];
  const GRASS = ['#6cab3f', '#5d9a36', '#7bbb4b'];
  const STONE = ['#7f7f7f', '#747474', '#8b8b8b'];

  const stagePainters = [
    // grass block
    (x, y, r) => (y < 4 || (y < 6 && (x * 7 + y * 3) % 5 < 2) ? pick(GRASS, r) : pick(DIRT, r)),
    // netherrack
    (x, y, r) => pick(['#7b2f2f', '#8d3a38', '#692626', '#a04a45'], r),
    // blackstone with gold
    (x, y, r) => ((x > 3 && x < 12 && y > 3 && y < 12) ? pick(['#f3cf3f', '#e3b52b', '#ffe36e'], r) : pick(['#2d2830', '#3a343d', '#241f27'], r)),
    // nether bricks
    (x, y, r) => (y % 4 === 3 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 7 ? '#1a0b0e' : pick(['#4a2229', '#54272f', '#401c23'], r)),
    // pearl
    (x, y, r) => {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 7) return null;
      if (d > 5.8) return '#0c3b36';
      return x < 7 && y < 7 && d > 2 && d < 4.5 ? '#9be8d5' : pick(['#1f7a6c', '#26907f', '#1a685c'], r);
    },
    // stronghold brick with an eye
    (x, y, r) => {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d < 1.6) return '#10241a';
      if (d < 4.2) return pick(['#7fd36a', '#98e07f'], r);
      return y % 8 === 7 || (x + (y > 7 ? 4 : 0)) % 8 === 7 ? '#4f4f4f' : pick(STONE, r);
    },
    // dragon egg on end stone
    (x, y, r) => {
      if (y > 12) return pick(['#dede9f', '#d1d18d', '#e8e8b4'], r);
      const half = [0, 2, 3, 4, 4, 5, 5, 6, 6, 6, 6, 5, 5][y];
      if (Math.abs(x - 7.5) > half) return null;
      return r > 0.86 ? '#a33fd0' : pick(['#17091d', '#220d2b', '#0f0613'], r);
    },
  ];

  // Icons for the menu, most of them drawn after items in the game.
  const far = (x, y, a = 7.5, b = 7.5) => Math.hypot(x - a, y - b);
  const blade = (x, y) => { const s = x + y - 15, t = x - y; return Math.abs(s) <= 1 && t > -4 ? (s ? '#2aa99a' : '#b5fff6') : t <= -4 && t > -8 && Math.abs(s) <= 3 ? '#17665d' : t <= -8 && Math.abs(s) <= 1 ? '#7a5230' : null; };
  const LETTER = ['01110', '10001', '10001', '11111', '10001', '10001', '10001'];
  const itemPainters = {
    star: (x, y) => { const a = Math.abs(x - 7.5), b = Math.abs(y - 7.5); return a * b < 4.3 && a + b < 9 ? (a + b < 3 ? '#ffe36e' : a * b > 2.2 ? '#c9cfae' : '#fffbe0') : null; },
    grade: (x, y) => (x < 1 || y < 1 || x > 14 || y > 14 ? '#3f8f3f' : x > 2 && x < 13 && LETTER[Math.floor((y - 1) / 2)][Math.floor((x - 3) / 2)] === '1' ? '#12331a' : '#86e586'),
    clock: (x, y) => { const d = far(x, y); return d > 7.6 ? null : d > 5.3 ? (x + y < 14 ? '#ffe36e' : '#c98f1b') : (x === 7 && y > 3 && y < 9) || (y === 8 && x > 6 && x < 11) ? '#fff' : y < 8 ? '#5b8fe8' : '#22336e'; },
    bars: (x, y) => (x % 4 === 3 ? null : y > [10, 7, 9, 2][Math.floor(x / 4)] ? (x % 4 === 0 ? '#c4ff8a' : '#6fd61c') : null),
    sword: blade,
    swords: (x, y) => blade(x, y) || blade(15 - x, y),
    bottle: (x, y, r) => { const d = far(x, y, 7.5, 9.8); return y < 2 && x > 5 && x < 10 ? '#8a6042' : y < 6 && x > 5 && x < 10 ? '#dfe9ee' : d > 5.7 ? null : d > 4.5 ? '#b9cbd3' : pick(['#9bf03c', '#c8ff6a', '#79d321'], r); },
    target: (x, y) => { const m = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return m < 1.6 ? '#e2443b' : m < 3.6 ? '#fbeeea' : m < 5.6 ? '#e2443b' : '#f3dfd8'; },
    torch: (x, y) => (x < 7 || x > 8 ? (far(x, y, 7.5, 3.5) < 3.4 ? '#ff6a5566' : null) : y < 2 ? null : y < 6 ? (y < 4 ? '#ffd0c8' : '#ff3b26') : x === 7 ? '#a07a4d' : '#76542f'),
    diamond: (x, y) => { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); return d > 7 ? null : d > 5.5 ? '#177d74' : x < 8 && y < 8 ? '#d3fffa' : '#4aedd9'; },
    chain: (x, y) => { const a = far(x, y, 5, 10), b = far(x, y, 10, 5); return (a > 1.9 && a < 4.2 && !(x > 7 && y < 8)) || (b > 1.9 && b < 4.2) ? ((x + y) % 3 ? '#8d97ad' : '#dbe2f0') : null; },
    book: (x, y) => (x < 2 || x > 13 || y < 1 || y > 14 ? null : y > 11 && y < 14 && x > 3 ? '#f1e8cc' : x < 4 ? '#5a2912' : x > 6 && x < 11 && y > 3 && y < 7 ? '#f3cf3f' : '#94481f'),
    lens: (x, y) => { const d = far(x, y, 6, 6); return d < 3.6 ? (x < 6 && y < 6 ? '#e6f7ff' : '#8fcdf5') : d < 5.6 ? '#e09a66' : x > 8 && y > 8 && Math.abs(x - y) < 2 ? '#a8703f' : null; },
    shelf: (x, y, r) => (y % 8 === 0 || y % 8 === 7 || x === 0 || x === 15 ? pick(['#a8834f', '#b7925c'], r) : ['#8c2f2f', '#2f6d3c', '#31508f', '#b58a2a', '#6b3a86', '#8c2f2f', '#4a7f86'][Math.floor((x - 1) / 2)]),
  };
  const items = Object.fromEntries(Object.entries(itemPainters).map(([k, p], i) => [k, draw(16, 16, p, 31 + i)]));

  const stages = stagePainters.map((p, i) => draw(16, 16, p, 11 + i));
  const wall = draw(32, 32, (x, y, r) => pick(['#2e2620', '#29221c', '#342b24', '#251e19'], r), 3);
  // One link of a chain that repeats sideways, and one that repeats downwards.
  const metal = (n, r) => (n ? pick(['#7d879c', '#8d97ad'], r) : '#dbe2f0');
  const across = (x, y, r) => (x < 9 ? ((x === 0 || x === 8) && y > 0 && y < 7 ? metal(x, r) : (y === 0 || y === 7) && x > 0 && x < 8 ? metal(y, r) : (x === 1 || x === 7 || y === 1 || y === 6) && x > 0 && x < 8 && y > 0 && y < 7 ? '#4a5263' : null) : y === 3 || y === 4 ? metal(y - 3, r) : null);
  const chain = [draw(14, 8, across, 51), draw(8, 14, (x, y, r) => across(y, x, r), 51)];
  window.Art = { stages, items, chain, wall };
})();
