// Scenes we built ourselves, block by block, for the seed pictures. tools/scenes.html renders them like any other place.
// Each build has a size, a camera, and make(p), which fills an empty box with blocks.
(function () {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (x, y, z = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), g = (l) => mix(mix(hash(i, j, l), hash(i + 1, j, l), a), mix(hash(i, j + 1, l), hash(i + 1, j + 1, l), a), b); return mix(g(k), g(k + 1), c); };
  const fbm = (x, y, z = 0) => noise(x, y, z) * 0.55 + noise(x * 2.1 + 7, y * 2.1 + 3, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 9, z * 4.3) * 0.15;
  const choose = (list, r) => list[Math.floor(r * list.length) % list.length];
  const BACK = { north: 'south', south: 'north', east: 'west', west: 'east' }, STEP = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };

  function tools(p) {
    const { w, h, d, cells, states } = p, ids = new Map([['air', 0]]);
    const id = (s) => { if (!ids.has(s)) { ids.set(s, states.length); states.push('minecraft:' + s); } return ids.get(s); };
    const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < w && y < h && z < d;
    const put = (x, y, z, s) => { if (inside(x, y, z)) cells[x + w * (z + d * y)] = id(s); };
    const get = (x, y, z) => (inside(x, y, z) ? states[cells[x + w * (z + d * y)]].replace('minecraft:', '') : 'air');
    const box = (x0, y0, z0, x1, y1, z1, s) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) put(x, y, z, typeof s === 'function' ? s(x, y, z) : s); };
    const stair = (m, facing, half = 'bottom') => `${m}_stairs[facing=${facing},half=${half},shape=straight]`;
    const top = (x, z) => { for (let y = h - 1; y >= 0; y--) if (cells[x + w * (z + d * y)]) return y; return 0; };
    // Fences, walls and panes join up with what is next to them.
    const JOINS = /_fence$|_wall$|glass_pane$|iron_bars$/, SOLID = /planks|bricks$|log$|stone$|wool$|concrete$|terracotta$|obsidian$|_block$|sandstone$|dirt$|sand$/;
    const join = () => { for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { const s = get(x, y, z), n = s.split('[')[0]; if (s === 'air' || !JOINS.test(n)) continue; const wall = /_wall$/.test(n), on = Object.entries(STEP).map(([k, [a, b]]) => { const o = get(x + a, y, z + b).split('[')[0], yes = JOINS.test(o) || SOLID.test(o); return `${k}=${wall ? (yes ? 'low' : 'none') : yes}`; }); put(x, y, z, `${n}[${[...on, wall ? 'up=true' : ''].filter(Boolean).join(',')}]`); } };
    const land = (H, skin) => { for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { const g = Math.round(H(x, z)); for (let y = Math.max(0, g - 14); y <= g; y++) put(x, y, z, skin(x, y, z, g - y)); } };
    const tree = (x, z, g, tall = 5, wood = 'oak', r = 3) => { for (let y = 1; y <= tall; y++) put(x, g + y, z, `${wood}_log[axis=y]`); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -2; c <= 3; c++) if (Math.hypot(a, b, c * 1.25) < r + 0.1 + hash(x + a, z + b, c) * 0.7 - 0.45) { const Y = g + tall + c; if (get(x + a, Y, z + b) === 'air') put(x + a, Y, z + b, `${wood}_leaves`); } };
    const grow = (x, z, g, r, thick) => { if (get(x, g + 1, z) !== 'air' || r > thick) return; if (r < thick * 0.22) { put(x, g + 1, z, 'tall_grass[half=lower]'); put(x, g + 2, z, 'tall_grass[half=upper]'); } else put(x, g + 1, z, 'grass'); };
    // A line of touching blocks, for ropes.
    const rope = (a, b, s) => { let [x, y, z] = a.map(Math.round); const e = b.map(Math.round), D = e.map((v, i) => Math.abs(v - [x, y, z][i])), n = D[0] + D[1] + D[2], at = [x, y, z], done = [0, 0, 0]; for (let i = 0; i <= n; i++) { if (get(...at) === 'air') put(...at, s); let k = 0, best = -1; for (let q = 0; q < 3; q++) { const left = D[q] ? 1 - done[q] / D[q] : -1; if (left > best) { best = left; k = q; } } at[k] += Math.sign(e[k] - at[k]); done[k]++; } };
    return { p, w, h, d, put, get, box, stair, top, join, land, tree, grow, rope };
  }

  // A timber house with a stone roof. The ridge runs along x or z. door: which side has the door, seen from above.
  function house(T, x0, z0, long, wide, g, { ridge = 'x', high = 4, base = 1, door = 'south', wood = 'oak', post = 'spruce', seed = 1, chimney = true } = {}) {
    const { put, stair } = T, X = ridge === 'x', at = (u, y, v, s) => put(X ? x0 + u : x0 + v, y, X ? z0 + v : z0 + u, s), plus = X ? 'south' : 'east', minus = BACK[plus], end = X ? 'east' : 'south';
    const y0 = g + 1, wallTop = y0 + base + high - 1, axis = (along) => (along === (X ? 'u' : 'v') ? 'x' : 'z');
    const roof = (u, y, v, f, half) => at(u, y, v, stair(hash(x0 + u, y + seed, z0 + v) < 0.22 ? 'cobblestone' : hash(x0 + u, y + 9, z0 + v) < 0.1 ? 'mossy_stone_brick' : 'stone_brick', f, half));
    for (let u = 0; u < long; u++) for (let v = 0; v < wide; v++) {
      const edgeU = u === 0 || u === long - 1, edgeV = v === 0 || v === wide - 1;
      for (let y = g - 2; y < y0 + base; y++) if (edgeU || edgeV) at(u, y, v, hash(u + x0, y, v + z0) < 0.3 ? 'cobblestone' : 'stone_bricks');
      if (!edgeU && !edgeV) { at(u, y0 + base - 1, v, `${wood}_planks`); continue; }
      const corner = edgeU && edgeV, mid = edgeV && u % 4 === 0;
      for (let y = y0 + base; y <= wallTop; y++) at(u, y, v, corner || mid ? `${post}_log[axis=y]` : `${wood}_planks`);
      if (!corner) at(u, wallTop, v, `stripped_${post}_log[axis=${axis(edgeV ? 'u' : 'v')}]`);
      const n = edgeV ? u % 4 : v, c = edgeV ? n === 2 : v === wide >> 1;
      if (c && !corner && high > 3) { at(u, y0 + base + 1, v, 'glass_pane'); at(u, y0 + base, v, `${post}_planks`); }
    }
    for (let i = 0; ; i++) {
      const lo = -1 + i, hi = wide - i, y = wallTop + i; if (lo > hi) break;
      for (let u = -1; u <= long; u++) {
        if (lo === hi) { at(u, y, lo, 'stone_bricks'); at(u, y + 1, lo, 'stone_brick_slab[type=bottom]'); continue; }
        roof(u, y, lo, plus, 'bottom'); roof(u, y, hi, minus, 'bottom');
        if (u === -1 || u === long) { if (lo + 1 < hi) { roof(u, y, lo + 1, minus, 'top'); roof(u, y, hi - 1, plus, 'top'); } }
        else if (u === 0 || u === long - 1) for (let v = lo + 1; v < hi; v++) at(u, y, v, v === wide >> 1 && i > 0 && i < 3 ? 'glass_pane' : hash(u, y, v + seed) < 0.85 ? `${wood}_planks` : `${post}_planks`);
        else for (let v = lo + 1; v < hi; v++) if (v === lo + 1 || v === hi - 1) at(u, y, v, `${post}_planks`);
      }
    }
    if (chimney) for (let y = wallTop + 1; y < wallTop + 3 + (wide >> 1); y++) at(long - 3, y, 1, y > wallTop + 1 + (wide >> 1) ? 'cobblestone_wall' : 'bricks');
    // The door, its steps, a lantern on each side and flower boxes under the windows.
    const cx = x0 + ((X ? long : wide) >> 1), cz = z0 + ((X ? wide : long) >> 1), W = X ? long : wide, D = X ? wide : long, [dx, dz] = STEP[door], px = dx ? (dx > 0 ? x0 + W - 1 : x0) : cx - (X && cx - x0 > 1 ? 1 : 0), pz = dz ? (dz > 0 ? z0 + D - 1 : z0) : cz - (!X && cz - z0 > 1 ? 1 : 0), y = y0 + base;
    for (const [k, half] of [[0, 'lower'], [1, 'upper']]) put(px, y + k, pz, `spruce_door[facing=${BACK[door]},half=${half},hinge=left,open=false]`);
    put(px, y - 1, pz, 'stone_bricks'); for (let i = 1; i <= base; i++) for (const s of [-1, 0, 1]) put(px + dx * i + dz * s, y - i, pz + dz * i + dx * s, stair('stone_brick', BACK[door]));
    for (const s of [-2, 2]) { const lx = px + dx + dz * s, lz = pz + dz + dx * s; if (T.get(lx, y - 1, lz) === 'air' || base) { put(lx, y0, lz, 'spruce_fence'); put(lx, y0 + 1, lz, 'lantern[hanging=false]'); } }
    for (const s of [-1, 0, 1]) put(px + dx + dz * s, y + 2, pz + dz + dx * s, `spruce_slab[type=bottom]`);
    void end;
  }

  const BUILDS = {};

  // ---------- village ----------
  BUILDS.seed_village = {
    size: [140, 74, 140],
    cam: (E) => ({ env: { ...E.GOLD, sun: [0.62, 0.5, 0.5], sunC: [5.4, 4, 2.6], exposure: 0.74, fog: 0.0012 }, eye: [81, 47, 118], look: [68, 21.5, 66], fov: 46 }),
    make(p) {
      const T = tools(p), { put, get, stair } = T, G = 20;
      const H = (x, z) => { const t = Math.max(0, 40 - z + (noise(x / 14, 3) - 0.5) * 10), side = Math.max(0, x - 112) * 0.35 + Math.max(0, 22 - x) * 0.4; return G + Math.floor((t * 0.72 + side) / 3) * 3 * (0.75 + noise(x / 9, z / 9) * 0.5) + (z > 40 ? 0 : fbm(x / 7, z / 7) * 2.4); };
      const paths = [[[66, 74], [66, 44]], [[66, 74], [36, 70]], [[70, 70], [100, 64]], [[66, 72], [84, 96]], [[84, 96], [92, 128]], [[46, 72], [40, 104]], [[66, 46], [90, 45]], [[66, 46], [44, 45]]];
      const onPath = (x, z) => paths.some(([[a, b], [c, e]]) => { const t = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)); return Math.hypot(x - a - (c - a) * t, z - b - (e - b) * t) < 1.9 + noise(x / 3, z / 3) * 1.5; }) || Math.hypot(x - 72, z - 68) < 9.5 + noise(x / 4, z / 4) * 2;
      T.land(H, (x, y, z, deep) => (deep === 0 ? (y > G + 1 && hash(x, z, 5) < 0.2 ? 'coarse_dirt' : y <= G + 1 && onPath(x, z) ? (hash(x, z, 2) < 0.1 ? 'coarse_dirt' : hash(x, z, 2) < 0.15 ? 'gravel' : 'grass_path') : 'grass_block[snowy=false]') : y > G ? choose(['terracotta', 'brown_terracotta', 'coarse_dirt', 'terracotta', 'orange_terracotta'], noise(x / 20, y / 2.2, z / 20) * 0.75 + hash(x, y, z) * 0.25) : 'dirt'));

      const dark = { post: 'dark_oak' };
      house(T, 49, 60, 13, 9, G, { ridge: 'z', door: 'east', seed: 2, base: 2, high: 5, ...dark });
      house(T, 47, 46, 11, 7, G, { ridge: 'x', door: 'south', seed: 3, base: 2, ...dark });
      house(T, 62, 39, 9, 9, G, { ridge: 'z', door: 'south', seed: 4, base: 2, high: 6, ...dark });
      house(T, 76, 44, 13, 9, G, { ridge: 'x', door: 'south', seed: 5, base: 2, ...dark });
      house(T, 85, 60, 11, 9, G, { ridge: 'z', door: 'west', seed: 6, base: 2, high: 5, ...dark });
      house(T, 87, 79, 13, 9, G, { ridge: 'z', door: 'west', seed: 7, base: 2, ...dark });
      house(T, 32, 62, 13, 7, G, { ridge: 'z', door: 'east', seed: 8, ...dark });
      house(T, 100, 46, 11, 7, G, { ridge: 'z', door: 'west', seed: 9, base: 2, ...dark });
      for (const [x, z] of [[82, 27], [56, 22]]) { const y = Math.round(H(x + 4, z + 6)); T.box(x - 2, y - 6, z - 2, x + 10, y, z + 9, (a, b, c) => (b === y ? 'grass_block[snowy=false]' : 'dirt')); T.box(x - 2, y + 1, z - 2, x + 10, y + 12, z + 9, 'air'); house(T, x, z, 9, 7, y, { ridge: 'x', door: 'south', seed: x, chimney: false }); }

      // The fountain, with a bell tower's worth of stone around it.
      const [fx, fz] = [72, 67];
      for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const r = Math.max(Math.abs(a), Math.abs(b), (Math.abs(a) + Math.abs(b)) * 0.72); if (r > 5) continue; put(fx + a, G, fz + b, 'stone_bricks'); if (r > 3.9) put(fx + a, G + 1, fz + b, hash(a, b) < 0.25 ? 'mossy_stone_bricks' : 'stone_bricks'); else { put(fx + a, G + 1, fz + b, 'water'); } }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { put(fx + a, G + 1, fz + b, 'stone_bricks'); if (a && b) put(fx + a, G + 2, fz + b, 'stone_brick_wall'); else put(fx + a, G + 2, fz + b, 'water'); }
      for (let y = 2; y < 6; y++) put(fx, G + y, fz, 'chiseled_stone_bricks'); for (const f of Object.keys(STEP)) { const [a, b] = STEP[f]; put(fx + a, G + 5, fz + b, stair('stone_brick', BACK[f], 'top')); put(fx + a, G + 4, fz + b, 'water'); put(fx + a, G + 3, fz + b, 'water'); } put(fx, G + 6, fz, 'lantern[hanging=false]');
      for (const [a, b] of [[-5, -2], [5, -2], [-5, 2], [5, 2], [-2, 5], [2, 5], [-2, -5], [2, -5]]) if ((a + b) & 1) put(fx + a, G + 2, fz + b, 'lantern[hanging=false]');

      // The farm: a raised bed with a log edge and a ditch down the middle.
      const [ax, az, aw, ad] = [54, 82, 19, 12]; for (let a = 0; a < aw; a++) for (let b = 0; b < ad; b++) { const edge = a === 0 || b === 0 || a === aw - 1 || b === ad - 1, x = ax + a, z = az + b; put(x, G + 1, z, edge ? `stripped_oak_log[axis=${b === 0 || b === ad - 1 ? 'x' : 'z'}]` : b === 5 || b === 6 ? 'water' : 'farmland[moisture=7]'); if (!edge && b !== 5 && b !== 6) put(x, G + 2, z, b < 3 ? 'wheat[age=7]' : b < 5 ? 'carrots[age=7]' : b < 9 ? 'potatoes[age=7]' : hash(x, z) < 0.8 ? 'wheat[age=7]' : 'wheat[age=5]'); }
      for (const [a, b] of [[0, 0], [aw - 1, 0], [0, ad - 1], [aw - 1, ad - 1]]) { put(ax + a, G + 2, az + b, 'spruce_fence'); put(ax + a, G + 3, az + b, 'lantern[hanging=false]'); } put(ax + 9, G + 2, az + ad - 1, 'composter[level=8]'); put(ax + 10, G + 2, az + ad - 1, 'barrel[facing=up,open=false]');

      // Two pens, a cart of hay and a market stall.
      const pen = (x, z, w2, d2) => { for (let a = 0; a <= w2; a++) for (let b = 0; b <= d2; b++) if (a === 0 || b === 0 || a === w2 || b === d2) put(x + a, G + 1, z + b, 'oak_fence'); };
      pen(54, 98, 15, 11); pen(86, 97, 12, 10); for (let i = 0; i < 30; i++) { const x = 55 + Math.floor(hash(i, 1) * 13), z = 99 + Math.floor(hash(i, 2) * 9); put(x, G + 1, z, choose(['pumpkin', 'melon', 'grass'], hash(i, 3))); }
      for (const [a, b, c] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [2, 0, 1]]) put(88 + a, G + 1 + c, 100 + b, 'hay_block[axis=x]');

      for (const [x, z, t, w2] of [[18, 50, 6, 'oak'], [48, 36, 6, 'oak'], [73, 31, 7, 'oak'],  [44, 80, 6, 'oak'], [98, 40, 6, 'oak'], [88, 20, 6, 'oak'], [114, 44, 7, 'oak'], [116, 66, 6, 'oak'], [20, 72, 6, 'oak'], [112, 92, 6, 'oak'], [28, 32, 5, 'oak'], [46, 14, 6, 'oak'], [106, 14, 6, 'oak'], [62, 12, 6, 'oak'], [20, 104, 6, 'oak'], [80, 8, 6, 'oak']]) T.tree(x, z, T.top(x, z), t, w2, 3);
      for (let i = 0; i < 90; i++) { const x = Math.floor(hash(i, 21) * 138), z = Math.floor(hash(i, 22) * 44), y = T.top(x, z); if (/grass_block|dirt|terracotta/.test(get(x, y, z)) && z < 36) { put(x, y + 1, z, 'oak_leaves'); if (hash(i, 9) < 0.6) put(x + 1, T.top(x + 1, z) + 1, z, 'oak_leaves'); } }
      for (let z = 0; z < p.d; z++) for (let x = 0; x < p.w; x++) { const y = T.top(x, z); if (!get(x, y, z).startsWith('grass_block')) continue; const r = hash(x, z, 77); if (r > 0.965) put(x, y + 1, z, choose(['poppy', 'dandelion', 'oxeye_daisy', 'cornflower', 'azure_bluet'], hash(x, z, 8))); else T.grow(x, z, y, r, z > 92 ? 0.2 : 0.13); }
      T.join();
    },
  };

  // ---------- shipwreck ----------
  BUILDS.seed_shipwreck = {
    size: [200, 112, 210],
    cam: (E) => ({ env: { ...E.GOLD, sat: 1.25, sun: [-0.86, 0.27, -0.5], sunC: [7.6, 4.9, 2.6], top: E.hex('#3a72cc'), low: E.hex('#ffd49a'), fogC: E.hex('#f0b978'), fog: 0.0011, rays: 0.07, amb: [0.16, 0.14, 0.13], exposure: 0.66, grass: '#bfb755', leaf: '#aea42a' }, eye: [116, 58, 194], look: [90, 43.5, 104], fov: 57 }),
    make(p) {
      const T = tools(p), { put, get } = T;
      const cliff = (x, z) => { const a = Math.hypot((x - 152) / 1.05, z - 100), n = fbm(x / 11, z / 11) * 16 - 8; return 58 * smooth(40, 8, a + n) + 16 * smooth(26, 12, Math.hypot(x - 128, z - 74) + n * 0.6); };
      const H = (x, z) => { const dune = 20 + fbm(x / 34, z / 26) * 9 + noise(x / 9, z / 13) * 1.4, far = 24 * smooth(66, 10, z + (noise(x / 26, 5) - 0.5) * 50) * noise(x / 22, 8), pool = 9 * smooth(17, 5, Math.hypot((x - 92) / 1.5, z - 134)); return dune + far + Math.floor(cliff(x, z) / 2) * 2 - pool; };
      T.land(H, (x, y, z, deep) => { const c = cliff(x, z); if (c > 5) return deep === 0 && hash(x, z) < 0.5 ? 'sand' : choose(['sandstone', 'sandstone', 'smooth_sandstone', 'cut_sandstone', 'white_terracotta', 'sandstone'], noise(x / 30, y / 2.6, z / 30) * 0.8 + hash(x, y, z) * 0.2); return deep > 3 ? 'sandstone' : 'sand'; });
      for (let z = 105; z < 160; z++) for (let x = 55; x < 130; x++) for (let y = 16; y <= 20; y++) if (get(x, y, z) === 'air' && H(x, z) < 20.4) put(x, y, z, 'water');

      // The ship is worked out in its own space (u to the bow, v up, s to the side) and then leaned over.
      const O = [92, 21, 108], yaw = 2.5, roll = -0.2, pitch = 0.09, cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const toWorld = ([u, v, s]) => { let a = u, b = v * cr - s * sr, c = v * sr + s * cr;[a, b] = [a * cp - b * sp, a * sp + b * cp]; return [O[0] + a * cy + c * sy, O[1] + b, O[2] - a * sy + c * cy]; };
      const toLocal = (x, y, z) => { x -= O[0]; y -= O[1]; z -= O[2]; const A = x * cy - z * sy, c = x * sy + z * cy, a = A * cp + y * sp, b = -A * sp + y * cp; return [a, b * cr + c * sr, -b * sr + c * cr]; };
      const L = 33, half = (u) => { const t = u / L; return t > 0 ? 9 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 0.62) : 9 * (1 - 0.3 * Math.pow(-t, 2.4)); };
      const keel = (u) => { const t = u / L; return t > 0.5 ? Math.pow((t - 0.5) / 0.5, 2) * 12 : t < -0.78 ? ((-t - 0.78) / 0.22) * 6 : 0; }, floor = (u) => (u < -25 ? 20 : u < -14 ? 16 : u > 19 ? 15.5 : 11.5) + (u / L) ** 2 * 1.5;
      const wide = (u, v) => half(u) * Math.pow(clamp((v - keel(u) + 0.9) / 10), 0.42) * (v > 11 ? 1 - 0.018 * (v - 11) : 1);
      const MASTS = [[-17, 43, 0.8], [2, 58, 1.05], [20, 45, 0.85]];
      const hull = (u, v, s) => {
        if (u < -L || u > L || v < keel(u) - 0.5) return null; const f = floor(u), rail = f + 2.6, w = wide(u, v), a = Math.abs(s); if (a > w || v > rail) return null;
        const skin = a > w - 1.35 || v < keel(u) + 0.9 || u < -L + 2.1, n = fbm(u / 5 + 20, v / 4, s > 0 ? 1 : 9);
        if (skin) {
          const rib = Math.abs(((u + 100) % 4) - 2) < 0.6, hole = s > 0 ? smooth(7.5, 3, Math.hypot((u - 9) / 1.5, v - 6.5) + (n - 0.5) * 6) : 0; if (hole > 0.5 && v < f - 0.6) return rib && a > w - 1.35 ? 'dark_oak_log[axis=y]' : null;
          if (v > f + 0.9 && n > 0.62) return null; if (v > rail - 1) return 'dark_oak_planks';
          if (u < -24 && ((v > 13.4 && v < 14.6) || (v > 17.4 && v < 18.6))) return 'stripped_oak_log[axis=x]';
          if (Math.abs(v - 9.6) < 0.9 && Math.abs(((u + 103) % 6) - 3) < 0.8 && u < 18 && u > -26) return 'black_concrete';
          if (Math.floor(v) === 12 || Math.floor(v) === 7) return 'dark_oak_planks'; return n < 0.33 ? 'stripped_spruce_log[axis=x]' : hash(Math.floor(u), Math.floor(v), 3) < 0.16 ? 'dark_oak_planks' : 'spruce_planks';
        }
        if (v >= f - 0.55 && v < f + 0.55) return n > 0.7 && Math.abs(u) < 14 ? null : hash(Math.floor(u / 3), Math.floor(s)) < 0.3 ? 'oak_planks' : 'spruce_planks';
        if ((Math.abs(u + 14) < 0.6 || Math.abs(u + 25) < 0.6 || Math.abs(u - 19) < 0.6) && v < f && v > 10) return 'spruce_planks'; return null;
      };
      const rig = (u, v, s) => {
        for (const [m, top, r] of MASTS) { const lean = (v - 10) * 0.02, d2 = Math.hypot(u - m + lean, s); if (v > 3 && v < top && d2 < r * mix(1.05, 0.62, v / top) + 0.12) return 'dark_oak_log[axis=y]'; if (m === 2 && v > 41 && v < 44 && d2 < 3 && (d2 > 2 || v < 42)) return 'dark_oak_planks'; }
        const sail = (m, y0, y1, reach, seed, thr) => { const k = (v - y0) / (y1 - y0), a = Math.abs(s) / reach; if (Math.abs(v - y1) < 0.62 && Math.abs(u - m - 0.9) < 0.62 && a < 1.12) return 'spruce_log[axis=x]'; if (k < 0 || k > 1 || a > 1 - (1 - k) * 0.06) return null; const bulge = 1.4 + 4.2 * Math.sin(Math.PI * (0.25 + 0.65 * (1 - k))) * (1 - a * a * 0.7); if (Math.abs(u - m - bulge) > 0.72) return null; const n = fbm(s / 3.6 + seed * 11, v / 5 + seed * 3); if (n > thr + k * 0.2 || (k < 0.3 && noise(s / 1.6, seed) > k * 2.4 + 0.18)) return null; return n < 0.36 ? 'light_gray_wool' : hash(Math.floor(s), Math.floor(v), seed) < 0.12 ? 'light_gray_wool' : Math.floor(v) % 6 === 0 ? 'white_terracotta' : 'white_wool'; };
        for (const q of [[2, 20, 34, 13, 1, 0.56], [2, 36, 49, 9.5, 2, 0.6], [20, 21, 32, 10.5, 3, 0.55], [20, 34, 42, 7, 4, 0.58], [-17, 24, 34, 9, 5, 0.57]]) { const b = sail(...q); if (b) return b; }
        const t = (u - L + 6) / 24, by = 17.5 + t * 9; if (t > 0 && t < 1 && Math.hypot(v - by, s) < 0.95 - t * 0.25) return 'dark_oak_log[axis=x]';
        if (Math.abs(s) < 0.62 && u > 22.5 && u < 48) { const lo = 20 + (u - 27) * 0.4, hi = 38 - (u - 22) * 0.62, n = fbm(u / 4, v / 4, 5); if (v > lo + 1 && v < hi && n < 0.56) return 'white_wool'; }
        if (Math.abs(s - Math.sin((u - 2) * 0.6) * 0.9) < 0.55 && u < 1.2 && u > -9 && v > 53.6 && v < 57.4 && !(u < -5 && Math.abs(v - 55.5) < (-5 - u) * 0.45)) return 'red_wool'; return null;
      };
      for (let y = 14; y < 106; y++) for (let z = 40; z < 180; z++) for (let x = 25; x < 160; x++) {
        const [u, v, s] = toLocal(x, y, z); if (u < -36 || u > 52 || v < -2 || v > 62 || Math.abs(s) > 16) continue; const b = hull(u, v, s) || rig(u, v, s); if (b) { const g = get(x, y, z); if (g === 'air' || g === 'water') put(x, y, z, b); }
        else if (v > keel(u) + 1 && v < floor(u) && Math.abs(s) < wide(u, v) - 1 && get(x, y, z) !== 'air' && Math.abs(u) < L - 1 && v > 4) put(x, y, z, 'air');
      }
      const line = (a, b) => T.rope(toWorld(a), toWorld(b), 'dark_oak_fence'); for (const [m, top] of MASTS) for (const s of [-1, 1]) for (const k of [-3, 1]) line([m, top * 0.8, s * 0.8], [m + k, floor(m + k) + 3, s * (half(m + k) - 0.8)]);
      line([2, 56, 0], [20, 44, 0]); line([-17, 42, 0], [2, 50, 0]); line([20, 44, 0], [48, 27, 0]); line([-17, 42, 0], [-32, 24, 0]);
      for (const q of [[-32, 24.5, 5], [-32, 24.5, -5], [-14, 19.5, 6], [20, 19, 4]]) { const [x, y, z] = toWorld(q).map(Math.round); put(x, y, z, 'dark_oak_planks'); put(x, y + 1, z, 'lantern[hanging=false]'); }

      // Around it: a camp by the water, bones of an older ship, cactus and dead bushes.
      const on = (x, z, s) => { const y = T.top(x, z); if (/sand/.test(get(x, y, z))) put(x, y + 1, z, s); return y + 1; };
      { const y = on(116, 150, 'campfire[facing=north,lit=true]'); void y; for (const [x, z, s] of [[113, 149, 'spruce_log[axis=z]'], [113, 150, 'spruce_log[axis=z]'], [119, 151, 'chest[facing=west]'], [119, 149, 'barrel[facing=up,open=false]'], [120, 150, 'barrel[facing=up,open=false]'], [116, 146, 'spruce_log[axis=x]'], [117, 146, 'spruce_log[axis=x]'], [122, 146, 'chest[facing=south]'], [108, 153, 'gold_block']]) on(x, z, s); }
      for (let i = 0; i < 6; i++) { const x = 60 + i * 4, z = 152 + i; for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const Z = Math.round(z + s * (5 - (k > 4 ? (k - 4) * 1.4 : 0))), y = 0 | H(x, Z); put(x, y + k, Z, k > 4 ? 'bone_block[axis=z]' : 'bone_block[axis=y]'); } }
      for (let i = 0; i < 130; i++) { const x = 6 + Math.floor(hash(i, 31) * 188), z = 20 + Math.floor(hash(i, 32) * 180), y = T.top(x, z); if (get(x, y, z) !== 'sand' || Math.hypot(x - 92, z - 112) < 26) continue; const r = hash(i, 33); if (r < 0.36) for (let k = 1; k <= 1 + Math.floor(hash(i, 34) * 4); k++) put(x, y + k, z, 'cactus[age=0]'); else put(x, y + 1, z, 'dead_bush'); }
      T.join();
    },
  };

  // ---------- ruined portal ----------
  BUILDS.seed_ruined_portal = {
    light: { nether_portal: 1.5 },
    size: [130, 66, 130],
    cam: (E) => ({ env: { ...E.GOLD, sun: [-0.62, 0.42, 0.62], sunC: [4.9, 3.7, 2.5], top: E.hex('#4d8fd8'), low: E.hex('#c9dcf0'), exposure: 0.8, fog: 0.0018 }, eye: [71, 30.5, 110], look: [64.5, 28.2, 62], fov: 44 }),
    make(p) {
      const T = tools(p), { put, get, stair } = T, G = 20, cx = 64, cz = 62;
      const pond = (x, z) => Math.hypot((x - 50) / 1.7, z - 87) + noise(x / 4, z / 4) * 2.4;
      const H = (x, z) => G + Math.floor(Math.max(0, 50 - z + (fbm(x / 13, 4) - 0.5) * 18) * 0.42) + fbm(x / 16, z / 16) * 1.6 - 0.8 + (z > 92 ? 0 : 0) - 3.4 * smooth(9, 6.4, pond(x, z));
      const burnt = (x, z) => Math.hypot(x - cx, (z - cz - 1) * 1.15) + noise(x / 2.6, z / 2.6) * 6;
      T.land(H, (x, y, z, deep) => { const b = burnt(x, z); if (deep === 0 && b < 9.5) return choose(['netherrack', 'netherrack', 'coarse_dirt', 'magma_block', 'netherrack', 'gravel'], hash(x, z)); if (pond(x, z) < 9.3) return deep === 0 ? choose(['gravel', 'sand', 'clay'], noise(x / 3, z / 3)) : 'dirt'; if (deep === 0) return b < 13 && hash(x, z, 3) < 0.5 ? 'coarse_dirt' : 'grass_block[snowy=false]'; return y > G + 2 && deep > 1 ? 'stone' : 'dirt'; });
      for (let z = 70; z < 104; z++) for (let x = 26; x < 74; x++) for (let y = G - 4; y < G; y++) if (get(x, y, z) === 'air' && pond(x, z) < 10) put(x, y, z, 'water');

      const brick = (x, y, z) => { const r = hash(x, y, z), wet = (y - G) / 20; return r < 0.26 - wet * 0.2 ? 'mossy_stone_bricks' : r < 0.42 ? 'cracked_stone_bricks' : r < 0.5 ? 'mossy_cobblestone' : r < 0.57 ? 'cobblestone' : 'stone_bricks'; };
      // The portal: 6 wide, 8 high, one corner gone.
      for (let a = -3; a <= 4; a++) for (let k = 0; k <= 9; k++) { const edge = a === -3 || a === 4 || k === 0 || k === 9; put(cx + a, G + k, cz, edge ? (hash(a, k, 4) < 0.3 ? 'crying_obsidian' : 'obsidian') : 'nether_portal[axis=x]'); }
      for (const [a, k] of [[4, 9], [4, 8], [3, 9]]) put(cx + a, G + k, cz, 'air');
      // A broken gatehouse around it.
      const tower = (x, high, seed) => { for (let a = 0; a < 5; a++) for (let b = -2; b <= 2; b++) { const t = high - Math.floor(noise((x + a) / 2.2 + seed, b / 2.2) * 6); for (let k = 0; k <= t; k++) { if ((a === 0 || a === 4) && Math.abs(b) === 2 && k > 1 && k < t - 1 && k % 5 !== 0) { put(x + a, G + k, cz + b, 'stone_brick_wall'); continue; } put(x + a, G + k, cz + b, brick(x + a, G + k, cz + b)); } if (hash(x + a, b) < 0.5) put(x + a, G + t + 1, cz + b, hash(a, b, seed) < 0.5 ? 'stone_brick_slab[type=bottom]' : stair('mossy_stone_brick', choose(['north', 'south', 'east', 'west'], hash(b, a)))); } };
      tower(cx - 10, 17, 1); tower(cx + 7, 13, 2);
      for (let a = -6; a <= 8; a++) { const t = (a - 0.5) / 7.5, y = G + 10 + Math.round(5 * Math.sqrt(Math.max(0, 1 - t * t))); if (a > 3 && a < 7) continue; for (let b = -2; b <= 2; b++) { for (let k = y; k <= G + 17 - (a > 1 ? 2 + (a & 1) : 0); k++) put(cx + a, k, cz + b, brick(cx + a, k, cz + b)); if (hash(a, b, 6) < 0.6) put(cx + a, y - 1, cz + b, stair('stone_brick', a < 0 ? 'west' : 'east', 'top')); } if (a < 2 && a % 2 === 0) for (const b of [-2, 2]) put(cx + a, G + 18, cz + b, brick(a, 1, b)); }
      const wall = (x0, x1, high, seed) => { for (let x = x0; x !== x1; x += Math.sign(x1 - x0)) { const far = Math.abs(x - x0) / Math.abs(x1 - x0), t = Math.round(high * (1 - far * 0.75) + (noise(x / 2.4, seed) - 0.5) * 6); for (let k = -2; k <= t; k++) for (const b of [0, 1]) if (!(k > 2 && k < 6 && (x - x0 + 60) % 6 < 2)) put(x, G + k, cz + b - 1, brick(x, G + k, cz + b)); if (t > 1 && hash(x, seed) < 0.6) put(x, G + t + 1, cz, stair('stone_brick', x1 > x0 ? 'west' : 'east')); } };
      wall(cx - 11, cx - 34, 12, 1); wall(cx + 12, cx + 33, 9, 2);
      // Rubble, steps and what's left of the treasure.
      for (let i = 0; i < 70; i++) { const a = Math.round((hash(i, 1) - 0.5) * 34), b = 3 + Math.floor(hash(i, 2) * 9), x = cx + a, z = cz + b, y = T.top(x, z); if (Math.abs(a) < 4 && b < 9) continue; const k = hash(i, 3); put(x, y + 1, z, k < 0.4 ? brick(i, y, 3) : k < 0.7 ? 'mossy_stone_brick_slab[type=bottom]' : stair('stone_brick', choose(['north', 'south', 'east', 'west'], hash(i, 7)))); if (k < 0.12) put(x, y + 2, z, 'mossy_cobblestone'); }
      for (let a = -3; a <= 4; a++) for (let s = 0; s < 2; s++) put(cx + a, G + 1 - s, cz + 1 + s, hash(a, s) < 0.75 ? stair('stone_brick', 'north') : 'coarse_dirt');
      for (let a = -2; a <= 3; a++) put(cx + a, G + 1, cz + 1, 'polished_blackstone_brick_slab[type=bottom]');
      const lay = (x, z, s) => { const y = T.top(x, z); put(x, y + 1, z, s); }; lay(cx + 7, cz + 5, 'chest[facing=south]'); lay(cx - 5, cz + 4, 'gold_block'); lay(cx + 9, cz + 4, 'gold_block'); lay(cx - 7, cz + 6, 'campfire[facing=north,lit=true]'); for (const x of [cx - 6, cx + 8]) { put(x, G + 5, cz + 3, 'lantern[hanging=true]'); put(x, G + 6, cz + 3, 'chain'); put(x, G + 7, cz + 3, 'stone_brick_slab[type=top]'); }

      for (const [x, z, t, r] of [[30, 36, 7, 4], [40, 30, 8, 4], [52, 26, 7, 4], [66, 30, 8, 4], [80, 28, 7, 4], [92, 34, 8, 4], [102, 40, 7, 4], [22, 46, 7, 4], [108, 52, 7, 4], [34, 50, 6, 3], [98, 58, 6, 3], [58, 40, 6, 3], [74, 42, 6, 3], [18, 62, 7, 4], [28, 20, 8, 4], [60, 12, 8, 4], [90, 14, 8, 4], [116, 30, 8, 4]]) T.tree(x, z, T.top(x, z), t, hash(x, z) < 0.25 ? 'birch' : 'oak', r);
      // Leaves creeping over the stone, and vines.
      for (let i = 0; i < 260; i++) { const x = cx - 33 + Math.floor(hash(i, 51) * 66), z = cz - 2 + Math.floor(hash(i, 52) * 5), y = T.top(x, z); if (/brick|cobble/.test(get(x, y, z)) && hash(i, 53) < 0.4) { put(x, y + 1, z, 'oak_leaves'); if (hash(i, 54) < 0.6) for (let k = 0; k < 3; k++) if (get(x, y - k, cz + 3) === 'air' && /brick|cobble/.test(get(x, y - k, cz + 2))) put(x, y - k, cz + 3, k < 1 ? 'oak_leaves' : 'vine[north=true,south=false,east=false,west=false,up=false]'); } else if (/brick|cobble/.test(get(x, y, z)) && hash(i, 55) < 0.35) put(x, y + 1, z, 'grass'); }
      for (let z = 0; z < p.d; z++) for (let x = 0; x < p.w; x++) { const y = T.top(x, z); if (get(x, y, z).startsWith('grass_block')) { const r = hash(x, z, 78), n = noise(x / 5, z / 5); if (r > 0.985) put(x, y + 1, z, choose(['poppy', 'azure_bluet', 'cornflower', 'dandelion'], hash(x, z, 8))); else T.grow(x, z, y, r + (z > 74 && r < 0.12 ? 0.12 : 0), z > 74 ? 0.1 + n * 0.4 : 0.12 + n * 0.5); } if (get(x, y, z) === 'water' && hash(x, z, 6) < 0.05 && pond(x, z) > 5) put(x, y + 1, z, 'lily_pad'); }
      T.join();
    },
  };

  // ---------- buried treasure ----------
  BUILDS.seed_buried_treasure = {
    size: [110, 60, 110],
    cam: (E) => ({ env: { ...E.GOLD, sun: [0.5, 0.62, 0.45], sunC: [4.6, 3.6, 2.5], exposure: 0.44, sat: 1.2, top: E.hex('#4a93dd'), low: E.hex('#cfe2f2'), fog: 0.0008 }, eye: [57.6, 48, 68], look: [55, 25.2, 52.9], fov: 46 }),
    make(p) {
      const T = tools(p), { put, get } = T, cx = 55, cz = 55, G = 30;
      const shore = (x, z) => z - 40 - (noise(x / 13, 2) - 0.5) * 9, H = (x, z) => { const s = shore(x, z); return s < 0 ? G - 2 + Math.max(-9, s * 0.42) : G - 1 + smooth(0, 9, s) * 1.4 + fbm(x / 12, z / 12) * 1.8 - 0.4; };
      T.land(H, (x, y, z, deep) => (y > G - 4 ? 'sand' : y > G - 7 ? choose(['sandstone', 'sandstone', 'smooth_sandstone'], hash(x, y, z)) : choose(['stone', 'stone', 'andesite', 'gravel', 'stone'], noise(x / 4, y / 3, z / 4))));
      for (let z = 0; z < p.d; z++) for (let x = 0; x < p.w; x++) for (let y = 12; y < G - 1; y++) if (get(x, y, z) === 'air') put(x, y, z, 'water');
      // An X on the sand, and the hole somebody dug through the middle of it.
      for (let i = -11; i <= 11; i++) for (const s of [-1, 1]) for (const k of [0, 1]) { const x = cx + i + k, z = cz + i * s, y = T.top(x, z); if (get(x, y, z) === 'sand' && hash(x, z, 3) < 0.9) put(x, y, z, hash(x, z) < 0.3 ? 'red_terracotta' : 'red_wool'); }
      const bottom = G - 7; for (let x = cx - 9; x <= cx + 9; x++) for (let z = cz - 9; z <= cz + 9; z++) { const r = Math.max(Math.abs(x - cx), Math.abs(z - cz)) * 0.6 + Math.hypot(x - cx, z - cz) * 0.4 + (noise(x / 2.1, z / 2.1) - 0.5) * 1.7; for (let y = bottom; y < G + 4; y++) if (r < 1.7 + (y - bottom) * 0.8) put(x, y, z, 'air'); }
      put(cx, bottom, cz, 'chest[facing=south]'); for (const [a, b, s] of [[-1, 0, 'gold_block'], [1, -1, 'emerald_block'], [1, 1, 'lantern[hanging=false]']]) if (get(cx + a, bottom, cz + b) === 'air') put(cx + a, bottom, cz + b, s);

      // The heap they threw out, a camp, and palms.
      for (let x = 64; x < 80; x++) for (let z = 58; z < 74; z++) { const n = 4.2 * smooth(7, 0, Math.hypot(x - 71, z - 66) + noise(x / 2, z / 2) * 2), y = T.top(x, z); for (let k = 1; k <= n; k++) put(x, y + k, z, hash(x, k, z) < 0.8 ? 'sand' : 'gravel'); }
      const lay = (x, z, s) => { const y = T.top(x, z); if (/sand/.test(get(x, y, z))) put(x, y + 1, z, s); }; lay(43, 50, 'campfire[facing=north,lit=true]'); lay(41, 49, 'stripped_oak_log[axis=z]'); lay(41, 50, 'stripped_oak_log[axis=z]'); lay(44, 47, 'barrel[facing=up,open=false]'); lay(45, 47, 'barrel[facing=up,open=false]'); lay(66, 48, 'lantern[hanging=false]'); lay(47, 64, 'lantern[hanging=false]');
      const palm = (x, z, tall, lean) => { let y = T.top(x, z), X = x; for (let k = 1; k <= tall; k++) { X = x + Math.round(((k / tall) ** 2) * lean); put(X, y + k, z, 'jungle_log[axis=y]'); } y += tall; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let k = 0; k < 6; k++) { const f = a && b ? 0.75 : 1; put(X + Math.round(a * k * f), y + 1 - Math.floor((k * k) / 9), z + Math.round(b * k * f), 'jungle_leaves'); } };
      palm(43, 45, 8, 3); palm(70, 48, 8, -2); palm(33, 58, 8, -2); palm(82, 56, 9, 3);
      for (let i = 0; i < 60; i++) { const x = Math.floor(hash(i, 61) * 108), z = 40 + Math.floor(hash(i, 62) * 66); if (Math.hypot(x - cx, z - cz) > 12 && hash(i, 63) < 0.5) lay(x, z, 'dead_bush'); }
      T.join();
    },
  };

  window.BUILDS = BUILDS;
})();
