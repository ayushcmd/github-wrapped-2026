/**
 * Dynamic Glass Sheen Controller
 * Updates --mx and --my CSS custom properties on hovered .glass-card elements
 * so the glass surface catches light subtly as the cursor moves.
 */

export function initGlassSheen() {
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    return;
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      const card = e.target.closest('.glass-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
      const y = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
      card.style.setProperty('--mx', `${x.toFixed(1)}%`);
      card.style.setProperty('--my', `${y.toFixed(1)}%`);
    },
    { passive: true }
  );
}
