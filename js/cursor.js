import { CURSOR } from './config.js';

const PALETTE = ['#f7c6dc', '#cfc2f7', '#bdf0cf', '#ffffff', '#c2e1f4'];

function isTouch() {
  return window.matchMedia('(hover: none) and (pointer: coarse)').matches;
}

function drawArrow(ctx, size) {
  ctx.clearRect(0, 0, size, size);
  const px = size / 16;
  const drawShape = (points, color) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x * px, y * px);
      else ctx.lineTo(x * px, y * px);
    });
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  // A single closed silhouette keeps the arrowhead and handle connected.
  drawShape([[0, 0], [0, 12], [3, 9], [7, 16], [10, 14], [6, 8], [12, 8]], '#13375e');
  drawShape([[1, 2], [1, 10], [3, 8], [7, 14], [8, 13], [4, 7], [10, 7]], '#fff2f2');
  ctx.fillStyle = '#f7c6dc';
  ctx.fillRect(2 * px, 3 * px, px, px);
  ctx.fillRect(3 * px, 4 * px, px, px);
}

/**
 * Pixel cursor + delayed pastel trail. Never captures pointer events.
 */
export function mountCursor() {
  if (isTouch()) return { destroy() {} };

  const root = document.createElement('div');
  root.className = 'px-cursor';
  root.setAttribute('aria-hidden', 'true');
  // Top-layer element: modal <dialog>s render in the top layer too, so a plain
  // z-index can never win. A manual popover lets the cursor sit above them.
  const canPopover = typeof root.showPopover === 'function';
  if (canPopover) root.setAttribute('popover', 'manual');

  const canvas = document.createElement('canvas');
  canvas.className = 'px-cursor__arrow';
  canvas.width = 128;
  canvas.height = 128;
  canvas.style.width = `${CURSOR.size}px`;
  canvas.style.height = `${CURSOR.size}px`;
  drawArrow(canvas.getContext('2d'), 128);

  const ring = document.createElement('span');
  ring.className = 'px-cursor__ring';
  const spark = document.createElement('span');
  spark.className = 'px-cursor__spark';

  const dots = [];
  for (let i = 0; i < CURSOR.trailLength; i += 1) {
    const d = document.createElement('span');
    d.className = 'px-cursor__dot';
    d.style.background = PALETTE[i % PALETTE.length];
    d.style.width = `${4 - Math.min(2, i >> 1)}px`;
    d.style.height = d.style.width;
    root.appendChild(d);
    dots.push({ el: d, x: 0, y: 0 });
  }

  root.append(canvas, ring, spark);
  document.body.appendChild(root);
  document.body.classList.add('has-custom-cursor');
  document.documentElement.style.cursor = 'none';
  document.body.style.cursor = 'none';

  const style = document.createElement('style');
  style.textContent = `
    .has-custom-cursor, .has-custom-cursor * { cursor: none !important; }
    .px-cursor[popover] {
      position: fixed; inset: 0; width: 100vw; height: 100vh;
      margin: 0; padding: 0; border: 0; background: transparent;
      overflow: visible; pointer-events: none; color: inherit;
    }`;
  document.head.appendChild(style);

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let cx = mx;
  let cy = my;
  let raf = 0;
  let running = true;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const onMove = (e) => {
    mx = e.clientX;
    my = e.clientY;
  };
  const onDown = () => root.classList.add('is-pressed');
  const onUp = () => root.classList.remove('is-pressed');
  const onOver = (e) => {
    const target = e.target instanceof Element ? e.target : null;
    const interactive = target?.closest([
      'a[href]', 'a[onclick]', 'area[href]',
      'button:not(:disabled)', 'input:not(:disabled):not([type="hidden"])',
      'select:not(:disabled)', 'textarea:not(:disabled)', 'summary', 'label[for]',
      '[role="button"]', '[role="link"]', '[role="checkbox"]', '[role="radio"]',
      '[role="switch"]', '[role="tab"]', '[role="option"]', '[role="menuitem"]',
      '[role="menuitemcheckbox"]', '[role="menuitemradio"]', '[role="combobox"]',
      '[tabindex]:not([tabindex="-1"])', '[contenteditable="true"]', '[onclick]',
      '[data-action]', '[data-page]', '[data-answer]', '[data-shark]', '[data-where-shark]',
      '[data-folio-action]', '[data-folio-profile]', '[data-cursor="hover"]',
    ].join(','));
    root.classList.toggle('is-hover', Boolean(interactive && !interactive.matches(':disabled')));
  };
  const onBurst = () => {
    root.classList.add('is-bursting');
    window.setTimeout(() => root.classList.remove('is-bursting'), 280);
  };

  const tick = () => {
    if (!running) return;
    const k = reduced ? 1 : CURSOR.follow;
    cx += (mx - cx) * k;
    cy += (my - cy) * k;
    canvas.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    ring.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    spark.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;

    let tx = cx;
    let ty = cy;
    dots.forEach((d, i) => {
      const f = reduced ? 1 : CURSOR.trailFollow * (0.55 + i * 0.08);
      d.x += (tx - 4 - i * 2 - d.x) * f;
      d.y += (ty + 6 + i * 2 - d.y) * f;
      d.el.style.transform = `translate3d(${d.x}px, ${d.y}px, 0)`;
      tx = d.x;
      ty = d.y;
    });
    raf = requestAnimationFrame(tick);
  };

  const raise = () => {
    if (!canPopover) return;
    try {
      if (root.matches(':popover-open')) root.hidePopover();
      root.showPopover();
    } catch (_) { /* popover unsupported or detached */ }
  };
  raise();

  // The most recently opened top-layer element draws on top, so re-show the
  // cursor right after any <dialog> opens.
  const dialogWatcher = new MutationObserver((records) => {
    if (records.some((r) => r.target instanceof HTMLDialogElement && r.target.open)) raise();
  });
  dialogWatcher.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  document.addEventListener('pointerover', onOver);
  document.addEventListener('bubble-burst', onBurst);
  raf = requestAnimationFrame(tick);

  return {
    destroy() {
      running = false;
      dialogWatcher.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('bubble-burst', onBurst);
      root.remove();
      style.remove();
      document.body.classList.remove('has-custom-cursor');
      document.documentElement.style.cursor = '';
      document.body.style.cursor = '';
    },
  };
}
