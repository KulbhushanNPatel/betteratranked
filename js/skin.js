// A player's Minecraft head in 3D, built from their own skin: a cube for the head and a slightly bigger one for the hat layer.
// The skin comes from /api/skin/<player id>, which asks Mojang for it. If it can't be loaded, the rank logo is shown instead.
(function () {
  const { h } = UI;
  // Where each side of the head is on a skin, counted in blocks of 8 pixels. The hat layer is 4 blocks further right.
  const SIDES = { front: [1, 1], back: [3, 1], right: [0, 1], left: [2, 1], top: [1, 0], bottom: [2, 0] };
  const cube = (layer, shift) => h('span', { class: `cube ${layer}` }, Object.entries(SIDES).map(([side, [x, y]]) => h('span', { class: `side ${side}`, style: { '--x': x + shift, '--y': y } })));
  const missing = new Set();

  // instead: what to show when there is no skin.
  function head(uuid, name, instead, size = 75) {
    if (!uuid || missing.has(uuid)) return instead;
    const box = h('span', { class: 'mc-head', role: 'img', 'aria-label': `${name}’s Minecraft skin`, style: { '--size': size + 'px' } }, h('span', { class: 'turn' }, cube('skin', 0), cube('hat', 4)));
    const src = `api/skin/${uuid}`, image = new Image();
    image.onload = () => {
      // Skins are 64 wide, and some are drawn in higher detail. A solid hat layer is an old way to say "no hat".
      box.style.setProperty('--skin', `url("${new URL(src, document.baseURI).href}")`); box.classList.add('ready');
      try { const c = document.createElement('canvas'), k = image.width / 64; c.width = 32; c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(image, 32 * k, 0, 32 * k, 16 * k, 0, 0, 32, 16); const d = g.getImageData(0, 0, 32, 16).data; let solid = 0; for (let y = 8; y < 16; y++) for (let x = 0; x < 32; x++) if (d[(y * 32 + x) * 4 + 3] > 0) solid++; if (solid === 256 && image.height === image.width / 2) box.classList.add('bare'); } catch { /* keep the hat */ }
    };
    image.onerror = () => { missing.add(uuid); if (box.isConnected) box.replaceWith(instead || ''); };
    image.src = src;
    return box;
  }
  // Just the face, flat and still, for the header.
  function face(uuid, size = 32) {
    if (missing.has(uuid)) return null;
    const box = h('span', { class: 'mc-face', 'aria-hidden': 'true', style: { '--size': size + 'px' } }, h('span', {}), h('span', {})), src = new URL(`api/skin/${uuid}`, document.baseURI).href, image = new Image();
    image.onload = () => { box.style.setProperty('--skin', `url("${src}")`); box.classList.add('ready'); };
    image.onerror = () => { missing.add(uuid); box.remove(); };
    image.src = src;
    return box;
  }
  // Heads turn a little towards the mouse, like the character in the game's inventory.
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    let wait = false;
    addEventListener('pointermove', (e) => {
      if (wait) return; wait = true;
      requestAnimationFrame(() => { wait = false; for (const box of document.querySelectorAll('.mc-head.ready')) { const b = box.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue; const dx = e.clientX - b.left - b.width / 2, dy = e.clientY - b.top - b.height / 2; box.style.setProperty('--yaw', `${(Math.atan(dx / 260) * 38).toFixed(1)}deg`); box.style.setProperty('--pitch', `${(Math.atan(-dy / 260) * 24).toFixed(1)}deg`); } });
    }, { passive: true });
  }
  window.Skin = { head, face };
})();
