/**
 * Shared ECharts theme tuned for transparent galaxy glass cards
 */

export const CHART_COLORS = {
  emerald: '#d89a56',            /* Dune spice amber */
  emeraldDim: 'rgba(216, 154, 86, 0.25)',
  blue: '#c8b08a',               /* Warm sandstone */
  blueDim: 'rgba(200, 176, 138, 0.20)',
  iris: '#a6825c',
  amber: '#e2b166',
  rose: '#c96f5b',               /* Terracotta rust */
  slate: '#9c8f7e',
  textPrimary: '#f2ece1',
  textSecondary: '#a89d8e',
  textTertiary: '#746a5d',
  gridLine: 'rgba(242, 224, 196, 0.065)',
  axisLine: 'rgba(242, 224, 196, 0.14)',
};

export function baseTooltip() {
  return {
    backgroundColor: 'rgba(14, 11, 8, 0.94)',
    borderColor: 'rgba(242, 224, 196, 0.18)',
    borderWidth: 1,
    padding: [10, 13],
    textStyle: {
      color: CHART_COLORS.textPrimary,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      fontSize: 12,
    },
    extraCssText: 'backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-radius: 8px; box-shadow: 0 10px 28px rgba(0,0,0,0.58);',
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
