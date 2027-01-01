/**
 * Renders all ECharts visualizations for GitHub Wrapped 2026
 */

import { baseAxisLabel, baseSplitLine, baseTooltip, CHART_COLORS, createChart } from './chart-theme.js';
import { fmtCompact, fmtNum } from '../utils/formatters.js';

export function renderAllCharts(data) {
  const instances = [];
  const register = (chart) => {
    if (chart) instances.push(chart);
    return chart;
  };

  // 1. Monthly Contributions & Active Days combo
  const monthlyChart = register(createChart('chart-monthly'));
  if (monthlyChart) {
    monthlyChart.setOption({
      animationDuration: 650,
      tooltip: {
        ...baseTooltip(),
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,255,255,0.03)' } },
      },
      legend: {
        top: 0,
        left: 'center',
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: CHART_COLORS.textSecondary, fontSize: 11 },
      },
      grid: { top: 52, left: 42, right: 42, bottom: 26 },
      xAxis: {
        type: 'category',
        data: data.monthly.map((m) => m.label),
        axisLine: { lineStyle: { color: CHART_COLORS.axisLine } },
        axisTick: { show: false },
        axisLabel: baseAxisLabel(),
      },
      yAxis: [
        {
          type: 'value',
          name: 'Contrib',
          nameGap: 12,
          nameTextStyle: { color: CHART_COLORS.textTertiary, fontSize: 10 },
          splitLine: baseSplitLine(),
          axisLabel: { ...baseAxisLabel(), formatter: (v) => fmtCompact(v) },
        },
        {
          type: 'value',
          name: 'Days',
          nameGap: 12,
          max: 31,
          nameTextStyle: { color: CHART_COLORS.textTertiary, fontSize: 10 },
          splitLine: { show: false },
          axisLabel: baseAxisLabel(),
        },
      ],
      series: [
        {
          name: 'Contributions',
          type: 'bar',
          barMaxWidth: 26,
          data: data.monthly.map((m) => m.contributions),
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: new window.echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(76, 199, 100, 0.88)' },
              { offset: 1, color: 'rgba(28, 118, 56, 0.36)' },
            ]),
          },
        },
        {
          name: 'Active Days',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.35,
          symbol: 'circle',
          symbolSize: 6,
          data: data.monthly.map((m) => m.activeDays),
          lineStyle: { color: CHART_COLORS.blue, width: 2 },
          itemStyle: { color: CHART_COLORS.blue, borderColor: '#0e0b08', borderWidth: 1.5 },
        },
      ],
    });
  }

  // 2. Cumulative Contribution Curve
  const cumChart = register(createChart('chart-cumulative'));
  if (cumChart) {
    let running = 0;
    const cumPoints = data.daily.map((d) => {
      running += d.count;
      return running;
    });
    const labels = data.daily.map((d) => d.date);

    cumChart.setOption({
      animationDuration: 700,
      tooltip: {
        ...baseTooltip(),
        trigger: 'axis',
        formatter: (params) => {
          const p = params[0];
          const day = data.daily[p.dataIndex];
          return `${p.name}<br/>Total YTD: <strong>${fmtNum(p.value)}</strong><br/>That day: ${day ? day.count : 0}`;
        },
      },
      grid: { top: 24, left: 48, right: 16, bottom: 26 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
        axisLine: { lineStyle: { color: CHART_COLORS.axisLine } },
        axisTick: { show: false },
        axisLabel: {
          ...baseAxisLabel(),
          interval: 59,
          formatter: (val) => val.slice(5),
        },
      },
      yAxis: {
        type: 'value',
        splitLine: baseSplitLine(),
        axisLabel: { ...baseAxisLabel(), formatter: (v) => fmtCompact(v) },
      },
      series: [
        {
          name: 'YTD Contributions',
          type: 'line',
          showSymbol: false,
          smooth: 0.2,
          data: cumPoints,
          lineStyle: { color: CHART_COLORS.cyan, width: 2 },
          areaStyle: {
            color: new window.echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(57, 197, 207, 0.30)' },
              { offset: 1, color: 'rgba(88, 166, 255, 0.01)' },
            ]),
          },
        },
      ],
    });
  }

  // 3. 24-Hour Coding Clock
  const hourlyChart = register(createChart('chart-hourly'));
  if (hourlyChart) {
    const peakHour = data.extremes.peakHour.hour;
    hourlyChart.setOption({
      animationDuration: 600,
      tooltip: {
        ...baseTooltip(),
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,255,255,0.03)' } },
        formatter: (params) => {
          const p = params[0];
          const item = data.timeOfDay.hourly[p.dataIndex];
          return `${item.label} IST<br/>Commits: <strong>${fmtNum(item.commits)}</strong><br/>+${fmtNum(item.additions)} / -${fmtNum(item.deletions)}`;
        },
      },
      grid: { top: 20, left: 40, right: 14, bottom: 26 },
      xAxis: {
        type: 'category',
        data: data.timeOfDay.hourly.map((h) => String(h.hour).padStart(2, '0')),
        axisLine: { lineStyle: { color: CHART_COLORS.axisLine } },
        axisTick: { show: false },
        axisLabel: { ...baseAxisLabel(), interval: 1 },
      },
      yAxis: {
        type: 'value',
        splitLine: baseSplitLine(),
        axisLabel: baseAxisLabel(),
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          data: data.timeOfDay.hourly.map((h) => ({
            value: h.commits,
            itemStyle: {
              borderRadius: [3, 3, 0, 0],
              color:
                h.hour === peakHour
                  ? CHART_COLORS.emerald
                  : h.hour >= 22 || h.hour < 4
                    ? 'rgba(155, 140, 232, 0.78)'
                    : 'rgba(88, 166, 255, 0.64)',
            },
          })),
        },
      ],
    });
  }

  // 4. Weekday Output
  const weekdayChart = register(createChart('chart-weekdays'));
  if (weekdayChart) {
    weekdayChart.setOption({
      animationDuration: 600,
      tooltip: {
        ...baseTooltip(),
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,255,255,0.03)' } },
        formatter: (params) => {
          const w = data.timeOfDay.weekdays[params[0].dataIndex];
          return `${w.label}<br/>Total: <strong>${fmtNum(w.contributions)}</strong><br/>Avg/day: ${w.avgContributions}<br/>Active: ${w.activeDays}/${w.totalDays}`;
        },
      },
      grid: { top: 20, left: 42, right: 14, bottom: 26 },
      xAxis: {
        type: 'category',
        data: data.timeOfDay.weekdays.map((w) => w.short),
        axisLine: { lineStyle: { color: CHART_COLORS.axisLine } },
        axisTick: { show: false },
        axisLabel: baseAxisLabel(),
      },
      yAxis: {
        type: 'value',
        splitLine: baseSplitLine(),
        axisLabel: baseAxisLabel(),
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 32,
          data: data.timeOfDay.weekdays.map((w) => ({
            value: w.contributions,
            itemStyle: {
              borderRadius: [4, 4, 0, 0],
              color: w.index === 0 || w.index === 6 ? 'rgba(226, 168, 86, 0.82)' : 'rgba(88, 166, 255, 0.72)',
            },
          })),
        },
      ],
    });
  }

  // 5. Weekday x Hour Punchcard
  const punchChart = register(createChart('chart-punchcard'));
  if (punchChart) {
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
    const points = [];
    let maxCount = 1;
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 24; h++) {
        const val = data.timeOfDay.punchcard[d]?.[h] || 0;
        if (val > maxCount) maxCount = val;
        if (val > 0) points.push([h, d, val]);
      }
    }

    punchChart.setOption({
      animationDuration: 650,
      tooltip: {
        ...baseTooltip(),
        formatter: (params) => {
          const [h, d, val] = params.value;
          return `${dayLabels[d]} at ${String(h).padStart(2, '0')}:00 IST<br/><strong>${fmtNum(val)}</strong> commits`;
        },
      },
      grid: { top: 20, left: 44, right: 20, bottom: 30 },
      xAxis: {
        type: 'category',
        data: hours,
        splitLine: { show: true, lineStyle: { color: 'rgba(255,255,255,0.035)' } },
        axisLine: { lineStyle: { color: CHART_COLORS.axisLine } },
        axisTick: { show: false },
        axisLabel: baseAxisLabel(),
      },
      yAxis: {
        type: 'category',
        data: dayLabels,
        splitLine: { show: true, lineStyle: { color: 'rgba(255,255,255,0.04)' } },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: baseAxisLabel(),
      },
      series: [
        {
          type: 'scatter',
          data: points,
          symbolSize: (val) => {
            const count = val[2];
            const ratio = Math.sqrt(count / maxCount);
            return Math.max(6, Math.min(30, ratio * 28));
          },
          itemStyle: {
            color: (params) => {
              const ratio = params.value[2] / maxCount;
              if (ratio > 0.7) return 'rgba(226, 168, 86, 0.94)';
              if (ratio > 0.4) return 'rgba(76, 199, 100, 0.84)';
              if (ratio > 0.2) return 'rgba(57, 197, 207, 0.74)';
              return 'rgba(88, 166, 255, 0.52)';
            },
            borderColor: 'rgba(255,255,255,0.12)',
            borderWidth: 1,
          },
        },
      ],
    });
  }

  // 6. Quarterly LOC Added vs Deleted (diverging)
  const locChart = register(createChart('chart-loc'));
  if (locChart) {
    locChart.setOption({
      animationDuration: 650,
      tooltip: {
        ...baseTooltip(),
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
          const q = data.quarterly[params[0].dataIndex];
          const net = q.additions - q.deletions;
          return `${q.label} 2026<br/>Added: <span style="color:#57cc70">+${fmtNum(q.additions)}</span><br/>Deleted: <span style="color:#e47c85">-${fmtNum(q.deletions)}</span><br/>Net: ${net >= 0 ? '+' : ''}${fmtNum(net)}`;
        },
      },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: CHART_COLORS.textSecondary, fontSize: 11 },
      },
      grid: { top: 38, left: 56, right: 16, bottom: 26 },
      xAxis: {
        type: 'category',
        data: data.quarterly.map((q) => q.label),
        axisLine: { lineStyle: { color: CHART_COLORS.axisLine } },
        axisTick: { show: false },
        axisLabel: baseAxisLabel(),
      },
      yAxis: {
        type: 'value',
        splitLine: baseSplitLine(),
        axisLabel: { ...baseAxisLabel(), formatter: (v) => fmtCompact(v) },
      },
      series: [
        {
          name: 'Additions',
          type: 'bar',
          stack: 'loc',
          barMaxWidth: 44,
          data: data.quarterly.map((q) => q.additions),
          itemStyle: { color: 'rgba(76, 199, 100, 0.84)', borderRadius: [4, 4, 0, 0] },
        },
        {
          name: 'Deletions',
          type: 'bar',
          stack: 'loc',
          barMaxWidth: 44,
          data: data.quarterly.map((q) => -q.deletions),
          itemStyle: { color: 'rgba(224, 108, 117, 0.80)', borderRadius: [0, 0, 4, 4] },
        },
      ],
    });
  }

  // 7. Commit Size Distribution
  const sizeChart = register(createChart('chart-sizes'));
  if (sizeChart) {
    const b = data.loc.sizeBuckets;
    const rows = [
      { label: 'Massive (>1k)', value: b.massive, color: 'rgba(224, 108, 117, 0.84)' },
      { label: 'Large (201-1k)', value: b.large, color: 'rgba(226, 168, 86, 0.86)' },
      { label: 'Medium (51-200)', value: b.medium, color: 'rgba(155, 140, 232, 0.82)' },
      { label: 'Small (11-50)', value: b.small, color: 'rgba(88, 166, 255, 0.82)' },
      { label: 'Tiny (<=10)', value: b.tiny, color: 'rgba(76, 199, 100, 0.84)' },
    ];
    sizeChart.setOption({
      animationDuration: 600,
      tooltip: {
        ...baseTooltip(),
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => `${params[0].name}: <strong>${fmtNum(params[0].value)}</strong> commits`,
      },
      grid: { top: 18, left: 108, right: 28, bottom: 24 },
      xAxis: {
        type: 'value',
        splitLine: baseSplitLine(),
        axisLabel: baseAxisLabel(),
      },
      yAxis: {
        type: 'category',
        data: rows.map((r) => r.label),
        axisLine: { lineStyle: { color: CHART_COLORS.axisLine } },
        axisTick: { show: false },
        axisLabel: baseAxisLabel(),
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 20,
          data: rows.map((r) => ({
            value: r.value,
            itemStyle: { color: r.color, borderRadius: [0, 4, 4, 0] },
          })),
        },
      ],
    });
  }

  let resizeTimer = null;
  window.addEventListener(
    'resize',
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        for (const chart of instances) chart.resize();
      }, 120);
    },
    { passive: true }
  );

  return instances;
}
