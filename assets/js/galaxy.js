/**
 * Optimized 60 FPS Dune Dust & Spice Atmosphere Controller
 * - Capped DPR (1x) for smooth laptop GPU performance
 * - Pre-rendered offscreen dust puff sprite (zero per-frame gradient allocation)
 * - GPU-only transform parallax on #dune-parallax
 * - Automatically pauses when the tab is hidden
 */

export function initGalaxy() {
  const canvas = document.getElementById('galaxy-canvas');
  const duneLayer = document.getElementById('dune-parallax');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let particles = [];
  let wisps = [];
  let mouse = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 };
  let scrollProgress = 0;
  let scrollDirty = false;
  let rafId = null;
  let hidden = document.hidden;

  const DUST_PALETTE = [
    '246, 236, 218',
    '228, 186, 128',
    '216, 154, 86',
    '194, 160, 124',
  ];

  // Pre-render one soft radial puff sprite once (reused for all volumetric wisps)
  const wispSprite = document.createElement('canvas');
  wispSprite.width = 128;
  wispSprite.height = 128;
  const wCtx = wispSprite.getContext('2d');
  if (wCtx) {
    const g = wCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(222, 164, 94, 1)');
    g.addColorStop(0.5, 'rgba(182, 122, 64, 0.35)');
    g.addColorStop(1, 'rgba(182, 122, 64, 0)');
    wCtx.fillStyle = g;
    wCtx.fillRect(0, 0, 128, 128);
  }

  function createScene() {
    const count = Math.min(92, Math.max(48, Math.floor((width * height) / 17000)));
    particles = Array.from({ length: count }, (_, idx) => {
      const layer = idx % 3;
      const speedFactor = layer === 0 ? 0.05 : layer === 1 ? 0.24 : 0.46;
      const color = DUST_PALETTE[idx % DUST_PALETTE.length];
      const isHorizonMote = layer >= 1 && Math.random() < 0.55;
      return {
        x: Math.random() * width,
        y: isHorizonMote ? height * (0.48 + Math.random() * 0.52) : Math.random() * height,
        vx: layer === 0 ? speedFactor * 0.35 : speedFactor * (0.75 + Math.random() * 0.5),
        vy: layer === 0 ? -0.01 : -speedFactor * (0.08 + Math.random() * 0.16),
        radius: layer === 0 ? 0.7 : layer === 1 ? 1.1 + Math.random() * 0.7 : 1.5 + Math.random() * 1.1,
        alpha: layer === 0 ? 0.18 + Math.random() * 0.16 : layer === 1 ? 0.22 + Math.random() * 0.18 : 0.28 + Math.random() * 0.24,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.008 + Math.random() * 0.014,
        layer,
        color,
      };
    });

    wisps = Array.from({ length: 3 }, (_, i) => ({
      x: (width / 2.6) * i - 160,
      y: height * (0.64 + i * 0.07),
      w: 560 + i * 110,
      h: 130 + i * 24,
      vx: 0.16 + i * 0.06,
      alpha: 0.032 + i * 0.008,
    }));
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    createScene();
    if (prefersReduced) drawFrame(true);
  }

  function readScroll() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    scrollDirty = false;
  }

  function drawFrame(staticOnly = false) {
    if (hidden && !staticOnly) {
      rafId = null;
      return;
    }

    if (scrollDirty) readScroll();

    ctx.clearRect(0, 0, width, height);

    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;

    const px = (mouse.x - 0.5) * 24;
    const py = (mouse.y - 0.5) * 16;
    const scrollShift = scrollProgress * 22;

    if (duneLayer) {
      duneLayer.style.transform = `translate3d(${(-px * 0.5).toFixed(1)}px, ${(-py * 0.4 - scrollShift * 0.6).toFixed(1)}px, 0) scale(${(1.06 + scrollProgress * 0.03).toFixed(3)})`;
    }

    // Blit pre-rendered volumetric dust wisps
    for (const w of wisps) {
      if (!staticOnly) {
        w.x += w.vx;
        if (w.x - w.w * 0.5 > width + 80) w.x = -w.w * 0.5 - 80;
      }
      ctx.globalAlpha = w.alpha;
      ctx.drawImage(wispSprite, w.x - w.w * 0.5, w.y - w.h * 0.5 - scrollShift * 0.25, w.w, w.h);
    }

    // Draw drifting spice motes & sparse stars
    for (const p of particles) {
      if (!staticOnly) {
        p.x += p.vx;
        p.y += p.vy;
        p.twinklePhase += p.twinkleSpeed;

        if (p.x > width + 18) p.x = -18;
        if (p.x < -18) p.x = width + 18;
        if (p.y < -18) p.y = height + 12;
        if (p.y > height + 18) p.y = -12;
      }

      const depth = p.layer === 0 ? 0.22 : p.layer === 1 ? 0.6 : 1.05;
      const sx = p.x - px * depth;
      const sy = p.y - py * depth;
      ctx.globalAlpha = p.alpha * (0.72 + Math.sin(p.twinklePhase) * 0.28);
      ctx.fillStyle = `rgb(${p.color})`;
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    if (!prefersReduced) {
      rafId = requestAnimationFrame(() => drawFrame(false));
    }
  }

  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (!hidden && !prefersReduced && !rafId) {
      rafId = requestAnimationFrame(() => drawFrame(false));
    }
  });

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener(
    'scroll',
    () => {
      scrollDirty = true;
    },
    { passive: true }
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      mouse.targetX = e.clientX / Math.max(width, 1);
      mouse.targetY = e.clientY / Math.max(height, 1);
    },
    { passive: true }
  );

  readScroll();
  resize();
  if (!prefersReduced) {
    rafId = requestAnimationFrame(() => drawFrame(false));
  }

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
  };
}
