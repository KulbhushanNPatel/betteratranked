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

  const stages = stagePainters.map((p, i) => draw(16, 16, p, 11 + i));
  const wall = draw(32, 32, (x, y, r) => pick(['#2e2620', '#29221c', '#342b24', '#251e19'], r), 3);
  window.Art = { stages, wall };
})();
