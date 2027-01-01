/**
 * Dynamic Dune Dust & Spice Atmosphere Controller
 * Pairs with the photorealistic UHD Dune horizon backdrop:
 * - GPU-composited mouse + scroll parallax on #dune-parallax
 * - Volumetric drifting dust ribbons sweeping along the horizon arc
 * - Layered spice motes & sparse high-altitude stars
 */

export function initGalaxy() {
  const canvas = document.getElementById('galaxy-canvas');
  const duneLayer = document.getElementById('dune-parallax');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let wisps = [];
  let mouse = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 };
  let scrollProgress = 0;
  let rafId = null;

  const DUST_PALETTE = [
    '246, 236, 218', // pale ivory star/mote
    '228, 186, 128', // warm sandstone
    '216, 154, 86',  // Arrakis spice gold
    '194, 160, 124', // muted ochre dust
  ];

  function createScene() {
    const area = width * height;
    const count = Math.min(180, Math.max(85, Math.floor(area / 9500)));

    particles = Array.from({ length: count }, (_, idx) => {
      const layer = idx % 3; // 0 = high starlight, 1 = mid wind dust, 2 = foreground spice motes
      const speedFactor = layer === 0 ? 0.05 : layer === 1 ? 0.28 : 0.56;
      const color = DUST_PALETTE[Math.floor(Math.random() * DUST_PALETTE.length)];
      const isHorizonMote = layer >= 1 && Math.random() < 0.55;
      return {
        x: Math.random() * width,
        y: isHorizonMote ? height * (0.48 + Math.random() * 0.52) : Math.random() * height,
        vx: layer === 0 ? speedFactor * 0.35 : speedFactor * (0.72 + Math.random() * 0.55),
        vy: layer === 0 ? -0.01 : -speedFactor * (0.08 + Math.random() * 0.2),
        radius: layer === 0 ? 0.55 + Math.random() * 0.6 : layer === 1 ? 0.9 + Math.random() * 0.9 : 1.3 + Math.random() * 1.4,
        alpha: layer === 0 ? 0.16 + Math.random() * 0.2 : layer === 1 ? 0.22 + Math.random() * 0.22 : 0.28 + Math.random() * 0.3,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.008 + Math.random() * 0.016,
        layer,
        color,
      };
    });

    // Soft volumetric dust wisps drifting slowly across the curved horizon
    wisps = Array.from({ length: 7 }, (_, i) => ({
      x: (width / 6) * i - 140,
      y: height * (0.62 + Math.random() * 0.28),
      rx: 260 + Math.random() * 240,
      ry: 55 + Math.random() * 55,
      vx: 0.14 + Math.random() * 0.22,
      alpha: 0.028 + Math.random() * 0.032,
      hue: i % 2 === 0 ? '220, 162, 92' : '176, 118, 62',
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createScene();
    if (prefersReduced) drawFrame(true);
  }

  function updateScroll() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }

  function drawFrame(staticOnly = false) {
    ctx.clearRect(0, 0, width, height);

    mouse.x += (mouse.targetX - mouse.x) * 0.045;
    mouse.y += (mouse.targetY - mouse.y) * 0.045;

    const px = (mouse.x - 0.5) * 28;
    const py = (mouse.y - 0.5) * 18;
    const scrollShift = scrollProgress * 26;

    // Apply smooth GPU parallax to the UHD Dune backdrop image
    if (duneLayer) {
      duneLayer.style.transform = `translate3d(${(-px * 0.55).toFixed(2)}px, ${(-py * 0.45 - scrollShift * 0.65).toFixed(2)}px, 0) scale(${(1.06 + scrollProgress * 0.035).toFixed(4)})`;
    }

    // 1. Drifting volumetric desert dust ribbons
    for (const w of wisps) {
      if (!staticOnly) {
        w.x += w.vx;
        if (w.x - w.rx > width + 80) w.x = -w.rx - 80;
      }
      const grad = ctx.createRadialGradient(w.x, w.y - scrollShift * 0.3, 8, w.x, w.y - scrollShift * 0.3, w.rx);
      grad.addColorStop(0, `rgba(${w.hue}, ${w.alpha.toFixed(4)})`);
      grad.addColorStop(0.55, `rgba(${w.hue}, ${(w.alpha * 0.35).toFixed(4)})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.save();
      ctx.translate(w.x, w.y - scrollShift * 0.3);
      ctx.scale(1, w.ry / w.rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, w.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Layered stars & wind-blown spice motes
    for (const p of particles) {
      if (!staticOnly) {
        p.x += p.vx;
        p.y += p.vy;
        p.twinklePhase += p.twinkleSpeed;

        if (p.x > width + 24) p.x = -24;
        if (p.x < -24) p.x = width + 24;
        if (p.y < -24) p.y = height + 16;
        if (p.y > height + 24) p.y = -16;
      }

      const depth = p.layer === 0 ? 0.25 : p.layer === 1 ? 0.65 : 1.15;
      const sx = p.x - px * depth;
      const sy = p.y - py * depth;
      const twinkle = 0.68 + Math.sin(p.twinklePhase) * 0.32;
      const alpha = p.alpha * twinkle;

      ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
      ctx.fill();

      // Soft atmospheric halo on nearest spice motes
      if (p.layer === 2 && p.radius > 1.9) {
        ctx.fillStyle = `rgba(${p.color}, ${(alpha * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, p.radius * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(() => drawFrame(false));
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener(
    'pointermove',
    (e) => {
      mouse.targetX = e.clientX / Math.max(width, 1);
      mouse.targetY = e.clientY / Math.max(height, 1);
    },
    { passive: true }
  );

  updateScroll();
  resize();
  if (!prefersReduced) {
    rafId = requestAnimationFrame(() => drawFrame(false));
  }

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
  };
}
