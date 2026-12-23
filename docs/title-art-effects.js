import { artStyles, titleArt, renderTitleArt } from './title-art.js?v=chip2';

const symbols = '.:+#░▒▓█▞▚';
const channels = [...'. . : + # : . ░'].map(glyph => symbols.indexOf(glyph));
const noise = symbols.indexOf('░');
const pitch = 16;

// Rasterize the alphabet once per font / scale, not once per cell and frame.
function glyphSheet(color, dpr) {
  const sheet = document.createElement('canvas');
  const size = pitch * dpr;
  sheet.width = size * symbols.length;
  sheet.height = size;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = color;
  ctx.font = '12px "JetBrains Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.scale(dpr, dpr);
  for (let i = 0; i < symbols.length; i++) ctx.fillText(symbols[i], pitch * i + 8, 8);
  return sheet;
}

// One instance per open card; no animation work survives its disposal.
export function mountTitleArt(button) {
  if (!button) return () => {};
  const canvas = button.querySelector('canvas');
  const layer = button.querySelector('.terminal-art-layer');
  const context = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motion.matches;
  const prefix = button.dataset.artPrefix;
  const title = button.dataset.artTitle;
  let styleIndex = artStyles.indexOf(button.dataset.artStyle);
  let frame = 0, disposed = false, visible = true, width = 0, height = 0;
  let elapsed = 0, last = 0, dpr, sheet, shuffleState;
  let point, strength = 0;

  function paint(seconds) {
    if (!context || !width || !height || !sheet) return;
    context.clearRect(0, 0, width, height);
    const size = pitch * dpr;
    for (let x = 2; x < width; x += 14) {
      const column = 2 + Math.sin(x * .024 + seconds * .7);
      for (let y = 2; y < height; y += 18) {
        const wave = (column + Math.cos(y * .06 - x * .012 - seconds * .5)) / 4;
        const distance = strength ? (x - point.x) ** 2 + (y - point.y) ** 2 : Infinity;
        const near = distance < 14400 ? (1 - Math.sqrt(distance) / 120) * strength : 0;
        const energy = Math.min(1, wave * .7 + near * .65);
        const glyph = near > .55 ? 3 : channels[Math.floor(energy * (channels.length - 1))];
        if (glyph < 0) continue;
        context.globalAlpha = .045 + wave * .08 + near * .3;
        context.drawImage(sheet, glyph * size, 0, size, size, x - 4, y, pitch, pitch);
      }
    }
    context.globalAlpha = 1;
  }

  // During the brief scramble, reuse the background canvas. The SVG grid
  // stays intact until the new style replaces it in a single update.
  function scramble(now) {
    const { grid, start } = shuffleState;
    const phase = (now - start) / 170;
    if (phase >= 1) { finishShuffle(); return; }
    const cell = Math.min(width / grid.columns, (height - 14) / grid.rows * .6);
    const rowHeight = cell / .6;
    const top = (height - grid.rows * rowHeight) / 2;
    const step = Math.floor(phase * 8);
    for (let y = 0; y < grid.rows; y++) {
      const row = grid.lines[y];
      for (let x = 0; x < row.length; x++) {
        if (row[x] === ' ') continue;
        const glyph = noise + (x * 7 + y * 11 + step * 5) % (symbols.length - noise);
        context.drawImage(sheet, (glyph * pitch + 4) * dpr, 2 * dpr, 8 * dpr, 13 * dpr,
          x * cell, top + y * rowHeight, cell, rowHeight);
      }
    }
  }

  function stop() { cancelAnimationFrame(frame); frame = 0; last = 0; }
  function canRun() { return Boolean(context) && !disposed && visible && !document.hidden && !reduced; }
  function loop(now) {
    frame = 0;
    if (!canRun()) { button.dataset.artMotion = 'paused'; return; }
    // Follow the display refresh while interacting. Idle waves need fewer paints.
    if (!last || point || strength || shuffleState || now - last >= 32) {
      const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60;
      elapsed += dt;
      last = now;
      if (point) {
        strength += ((point.active ? 1 : 0) - strength) * (1 - Math.exp(-dt * 28));
        if (!point.active && strength < .01) { strength = 0; point = null; }
      }
      paint(elapsed);
      if (shuffleState) scramble(now);
    }
    frame = requestAnimationFrame(loop);
  }
  function sync() {
    stop();
    const running = canRun();
    button.dataset.artMotion = running ? 'running' : 'paused';
    if (running) frame = requestAnimationFrame(loop);
    else {
      point = null;
      strength = 0;
      if (shuffleState) finishShuffle();
      if (visible && !document.hidden && !disposed) paint(1.7);
    }
  }
  function resize() {
    if (disposed || !context) return;
    const nextWidth = button.clientWidth, nextHeight = button.clientHeight;
    const scale = Math.min(2, devicePixelRatio || 1);
    if (nextWidth === width && nextHeight === height && dpr === scale) return;
    if (scale !== dpr) sheet = glyphSheet(getComputedStyle(button).color, scale);
    dpr = scale;
    width = nextWidth; height = nextHeight;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(reduced ? 1.7 : elapsed);
  }
  function move(event) {
    if (reduced) return;
    point = { x: event.offsetX, y: event.offsetY, active: true };
  }
  function leave() { if (point) point.active = false; }
  function finishShuffle() {
    shuffleState = null;
    layer.innerHTML = renderTitleArt(title, artStyles[styleIndex], prefix);
    button.dataset.artStyle = artStyles[styleIndex];
    button.dataset.artPhase = 'idle';
  }
  function shuffle() {
    if (shuffleState || disposed) return;
    styleIndex = (styleIndex + 1) % artStyles.length;
    if (!canRun()) { finishShuffle(); return; }
    shuffleState = { start: performance.now(), grid: titleArt(title, button.dataset.artStyle) };
    button.dataset.artPhase = 'glitch';
    paint(elapsed);
    scramble(shuffleState.start);
  }
  function motionChange() { reduced = motion.matches; sync(); }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(button);
  // Stop the ambient field when the sticky chip selector covers the title.
  const intersectionObserver = new IntersectionObserver(entries => {
    visible = entries.at(-1).intersectionRatio >= .65;
    sync();
  }, { rootMargin: '-72px 0px 0px', threshold: .65 });
  intersectionObserver.observe(button);
  button.addEventListener('click', shuffle);
  button.addEventListener('pointermove', move, { passive: true });
  button.addEventListener('pointerdown', move, { passive: true });
  button.addEventListener('pointerleave', leave);
  motion.addEventListener('change', motionChange);
  document.addEventListener('visibilitychange', sync);
  resize(); sync();
  if (document.fonts.status === 'loading') document.fonts.ready.then(() => {
    if (disposed || !context) return;
    sheet = glyphSheet(getComputedStyle(button).color, dpr);
    paint(reduced ? 1.7 : elapsed);
  });
  return () => {
    disposed = true; stop();
    resizeObserver.disconnect(); intersectionObserver.disconnect();
    button.removeEventListener('click', shuffle);
    button.removeEventListener('pointermove', move);
    button.removeEventListener('pointerdown', move);
    button.removeEventListener('pointerleave', leave);
    motion.removeEventListener('change', motionChange);
    document.removeEventListener('visibilitychange', sync);
    button.dataset.artMotion = 'disposed';
  };
}
