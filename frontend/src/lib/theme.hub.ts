/** ECharts theme "hub" v3 — light background, chữ đen (skill superset-echarts-components B3). */
export const HUB_SERIES = [
  "#0B4FD9", "#0E9FD8", "#E09C00", "#0EAA6E",
  "#5C6795", "#08428C", "#D9538C", "#8A93A6",
];

export const HUB_SEQUENTIAL = ["#E3ECFA", "#8FB3E8", "#0B4FD9", "#08306B"];

export const hubTheme = {
  color: HUB_SERIES,
  backgroundColor: "transparent",
  textStyle: { color: "#5A6478", fontFamily: "Inter, system-ui, sans-serif" },
  title: { textStyle: { color: "#0E1526" } },
  categoryAxis: {
    axisLine: { lineStyle: { color: "rgba(14,21,38,0.2)" } },
    axisLabel: { color: "#5A6478" },
    splitLine: { show: false },
  },
  valueAxis: {
    axisLabel: { color: "#5A6478" },
    splitLine: { lineStyle: { color: "rgba(14,21,38,0.08)" } },
  },
  legend: { textStyle: { color: "#5A6478" } },
  tooltip: {
    backgroundColor: "rgba(255,255,255,0.97)",
    borderColor: "rgba(14,21,38,0.15)",
    textStyle: { color: "#0E1526" },
  },
};
