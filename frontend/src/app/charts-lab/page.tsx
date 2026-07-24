"use client";
import BentoCard from "@/components/BentoCard";
import BarBreaks from "@/components/charts/BarBreaks";

/** Charts Lab — DoD §5 skill superset-echarts-components: preview 2 bộ giá trị
 *  tùy biến khác nhau chứng minh component customizable (không nối data thật). */

// Cấu hình 1 — nguyên mẫu demo bar-breaks-simple (4 series, breaks tường minh)
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DEMO_DATA = WEEK.map((d, i) => ({
  day: d,
  "Data A": [1500, 2032, 2001, 3154, 2190, 4330, 2410][i],
  "Data B": [1200, 1320, 1010, 1340, 900, 2300, 2100][i],
  "Data C": [103200, 100320, 103010, 102340, 103900, 103300, 103200][i],
  "Data D": [3106212, 3102118, 3102643, 3104631, 3106679, 3100130, 3107022][i],
}));
const DEMO_BREAKS = [
  { start: 5000, end: 100000, gap: "1.5%" },
  { start: 105000, end: 3100000, gap: "1.5%" },
];

// Cấu hình 2 — dạng KPI② (band × loại hình), palette custom màu screenshot cũ
const BAND_DATA = [
  { band: "<5 tr/m²", "Công nghiệp": 0, "Nhà ở cao tầng": 1 },
  { band: "5–6 tr/m²", "Công nghiệp": 1, "Nhà ở cao tầng": 0 },
  { band: "6–7 tr/m²", "Công nghiệp": 2, "Nhà ở cao tầng": 0 },
  { band: "≥7 tr/m²", "Công nghiệp": 0, "Nhà ở cao tầng": 1 },
];

export default function ChartsLab() {
  return (
    <main className="hero-gradient min-h-screen p-6 grid grid-cols-12 gap-4">
      <BentoCard
        tag="LAB 1"
        title="bar-breaks-simple — nguyên mẫu demo, theme hub"
        insight="Click vùng zigzag để mở khe gãy · nút Thu gọn trục hiện khi đã mở."
        accent="cyan"
        className="col-span-12"
      >
        <BarBreaks
          data={DEMO_DATA}
          xKey="day"
          yKeys={["Data A", "Data B", "Data C", "Data D"]}
          breaks={DEMO_BREAKS}
          height={420}
          showValueLabels={false}
          barMaxWidth={22}
        />
      </BentoCard>

      <BentoCard
        tag="LAB 2"
        title="Dạng KPI② — palette custom + extra deep-merge"
        insight="Cùng component, đổi palette/labels/extra — không sửa code chart."
        accent="cyan"
        className="col-span-12 lg:col-span-6"
      >
        <BarBreaks
          data={BAND_DATA}
          xKey="band"
          yKeys={["Công nghiệp", "Nhà ở cao tầng"]}
          palette={["#0E9FD8", "#5C6795"]}
          integerAxis
          yName="dự án"
          height={320}
          extra={{ grid: { top: 48 } }}
        />
      </BentoCard>
    </main>
  );
}
