/**
 * Throttled Dynamic Glass Sheen Controller
 * Batches --mx and --my updates inside requestAnimationFrame to prevent lag.
 */

export function initGlassSheen() {
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    return;
  }

  let pending = null;
  let rafId = null;

  document.addEventListener(
    'pointermove',
    (e) => {
      const card = e.target.closest('.glass-card');
      if (!card) return;
      pending = { card, clientX: e.clientX, clientY: e.clientY };
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        if (pending) {
          const rect = pending.card.getBoundingClientRect();
          const x = ((pending.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
          const y = ((pending.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
          pending.card.style.setProperty('--mx', `${x.toFixed(1)}%`);
          pending.card.style.setProperty('--my', `${y.toFixed(1)}%`);
          pending = null;
        }
        rafId = null;
      });
    },
    { passive: true }
  );
}
