/**
 * Shared ECharts theme tuned for transparent galaxy glass cards
 */

export const CHART_COLORS = {
  emerald: '#4cc764',
  emeraldDim: 'rgba(76, 199, 100, 0.25)',
  blue: '#58a6ff',
  blueDim: 'rgba(88, 166, 255, 0.20)',
  iris: '#9b8ce8',
  amber: '#d29922',
  rose: '#d96b7c',
  slate: '#8492a6',
  textPrimary: '#eef3f9',
  textSecondary: '#98a4b5',
  textTertiary: '#667387',
  gridLine: 'rgba(255, 255, 255, 0.06)',
  axisLine: 'rgba(255, 255, 255, 0.12)',
};

export function baseTooltip() {
  return {
    backgroundColor: 'rgba(7, 10, 18, 0.92)',
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    padding: [10, 13],
    textStyle: {
      color: CHART_COLORS.textPrimary,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      fontSize: 12,
    },
    extraCssText: 'backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-radius: 8px; box-shadow: 0 10px 28px rgba(0,0,0,0.55);',
  };
}

export function baseAxisLabel() {
  return {
    color: CHART_COLORS.textTertiary,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontSize: 11,
  };
}

export function baseSplitLine() {
  return {
    lineStyle: {
      color: CHART_COLORS.gridLine,
      type: 'dashed',
    },
  };
}

export function createChart(elId) {
  const el = document.getElementById(elId);
  if (!el || typeof window.echarts === 'undefined') return null;
  const chart = window.echarts.init(el, null, { renderer: 'canvas' });
  return chart;
}
