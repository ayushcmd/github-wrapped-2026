/**
 * Formatting helpers (strictly clean text, zero emojis)
 */

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function fmtNum(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '--';
  return Number(n).toLocaleString('en-US');
}

export function fmtCompact(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(v / 1_000).toFixed(1)}k`;
  return String(v);
}

export function fmtDateShort(isoDate) {
  if (!isoDate) return '--';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${MONTH_SHORT[m - 1]} ${d}`;
}

export function fmtDateFull(isoDate) {
  if (!isoDate) return '--';
  const dt = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  const wd = WEEKDAY_LONG[dt.getUTCDay()];
  const m = MONTH_SHORT[dt.getUTCMonth()];
  return `${wd}, ${m} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
}

export function fmtHour(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
