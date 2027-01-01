/**
 * Subtle Galaxy Particle Background (HTML5 Canvas)
 * Deep-space starfield with faint parallax drift and delicate local constellation links.
 * Restrained by design — supports readability behind transparent glass surfaces.
 */

export function initGalaxy() {
  const canvas = document.getElementById('galaxy-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let mouse = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 };
  let rafId = null;

  const STAR_PALETTE = [
    '242, 232, 214', // warm ivory dust
    '224, 186, 134', // desert sandstone
    '216, 154, 86',  // Arrakis spice amber
    '192, 166, 138', // muted dune taupe
  ];

  function createParticles() {
    const area = width * height;
    const count = Math.min(165, Math.max(72, Math.floor(area / 10500)));
    particles = Array.from({ length: count }, (_, idx) => {
      const layer = idx % 3; // 0 = far haze, 1 = mid dust, 2 = near spice motes
      const speedFactor = layer === 0 ? 0.14 : layer === 1 ? 0.28 : 0.44;
      const color = STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)];
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: speedFactor * (0.75 + Math.random() * 0.45), // gentle desert wind drift left->right
        vy: -speedFactor * (0.12 + Math.random() * 0.24),
        radius: layer === 0 ? 0.7 + Math.random() * 0.6 : layer === 1 ? 1.0 + Math.random() * 0.9 : 1.3 + Math.random() * 1.2,
        alpha: layer === 0 ? 0.18 + Math.random() * 0.18 : layer === 1 ? 0.28 + Math.random() * 0.24 : 0.38 + Math.random() * 0.30,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.008 + Math.random() * 0.015,
        layer,
        color,
      };
    });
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
    createParticles();
    if (prefersReduced) drawFrame(true);
  }

  function drawFrame(staticOnly = false) {
    ctx.clearRect(0, 0, width, height);

    // Smooth mouse parallax interpolation
    mouse.x += (mouse.targetX - mouse.x) * 0.04;
    mouse.y += (mouse.targetY - mouse.y) * 0.04;

    const parallaxX = (mouse.x - 0.5) * 32;
    const parallaxY = (mouse.y - 0.5) * 24;

    // Subtle drifting Arrakis dust haze clouds
    const g1 = ctx.createRadialGradient(
      width * 0.22 - parallaxX * 0.6,
      height * 0.20 - parallaxY * 0.6,
      10,
      width * 0.22 - parallaxX * 0.6,
      height * 0.20 - parallaxY * 0.6,
      Math.max(width, height) * 0.48
    );
    g1.addColorStop(0, 'rgba(196, 132, 62, 0.095)');
    g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const g2 = ctx.createRadialGradient(
      width * 0.80 + parallaxX * 0.4,
      height * 0.72 + parallaxY * 0.4,
      10,
      width * 0.80 + parallaxX * 0.4,
      height * 0.72 + parallaxY * 0.4,
      Math.max(width, height) * 0.44
    );
    g2.addColorStop(0, 'rgba(154, 96, 48, 0.075)');
    g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);

    // Compute screen positions
    const points = particles.map((p) => {
      if (!staticOnly) {
        p.x += p.vx;
        p.y += p.vy;
        p.twinklePhase += p.twinkleSpeed;

        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;
      }

      const depth = p.layer === 0 ? 0.35 : p.layer === 1 ? 0.7 : 1.15;
      return {
        p,
        sx: p.x - parallaxX * depth,
        sy: p.y - parallaxY * depth,
      };
    });

    // Very delicate constellation lines between near-layer particles
    const maxDist = 112;
    ctx.lineWidth = 0.6;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      if (a.p.layer === 0) continue;
      for (let j = i + 1; j < points.length; j++) {
        const b = points[j];
        if (b.p.layer === 0) continue;
        const dx = a.sx - b.sx;
        const dy = a.sy - b.sy;
        const dist = Math.hypot(dx, dy);
        if (dist < maxDist) {
          const lineAlpha = (1 - dist / maxDist) * 0.065;
          ctx.strokeStyle = `rgba(222, 186, 134, ${lineAlpha.toFixed(4)})`;
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
      }
    }

    // Draw stars
    for (const { p, sx, sy } of points) {
      const twinkle = 0.72 + Math.sin(p.twinklePhase) * 0.28;
      const alpha = p.alpha * twinkle;
      ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
      ctx.fill();

      if (p.layer === 2 && p.radius > 1.9) {
        ctx.fillStyle = `rgba(${p.color}, ${(alpha * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, p.radius * 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(() => drawFrame(false));
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener(
    'pointermove',
    (e) => {
      mouse.targetX = e.clientX / Math.max(width, 1);
      mouse.targetY = e.clientY / Math.max(height, 1);
    },
    { passive: true }
  );

  resize();
  if (!prefersReduced) {
    rafId = requestAnimationFrame(() => drawFrame(false));
  }

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
  };
}
