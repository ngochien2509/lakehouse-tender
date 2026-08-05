/** Mapping đầu mục đơn giá (group_l1 · group_l2 — KPI④/p_agg_proj_wg)
 *  → bộ mã NTC trên cấu kiện Revit (shared param NTC_BoMon/NTC_CauKien).
 *
 *  Từ điển mã theo chuẩn đặt tên Newtecons:
 *  T1 Bộ môn : ST Kết cấu · SS Kết cấu thép · AR Hoàn thiện · FF Nội thất
 *  T4 Cấu kiện: PIL Cọc · FND Móng · RET Tường hầm · PIT Bể/Hố · COL Cột/Vách
 *              · SLB Dầm/Sàn · DEK Sàn liên hợp · STR Cầu thang · RMP Ramp
 *              · SFR Khung thép · MAS Tường xây · CWL Vách dựng · CLG Trần
 *              · FLR Sàn hoàn thiện · DOR/WIN Cửa · LVR Lam · ROF Mái */
import type { BimFilter } from "./bimBus";

const T1_BY_GROUP: Record<string, string[]> = {
  "Kết cấu": ["ST"],
  "Kết cấu thép": ["SS", "ST"], // model gộp: khung thép có thể gắn T1=ST + T4=SFR
  "Hoàn thiện": ["AR"],
  "Nội thất": ["FF"],
};

const T4_BY_ITEM: Record<string, string[]> = {
  "Móng": ["PIL", "FND", "PIT", "RET"],
  "Dầm sàn": ["SLB", "DEK"],
  "Cột vách": ["COL"],
  "(thép)": ["SFR"],
  "Tường": ["MAS", "CWL"],
  "Nền": ["FLR"],
  "Trần": ["CLG"],
};

/** Các T4 đã có đầu mục riêng của từng nhóm — "Khác" = phần còn lại. */
const T4_KNOWN: Record<string, string[]> = {
  "Kết cấu": [...T4_BY_ITEM["Móng"], ...T4_BY_ITEM["Dầm sàn"], ...T4_BY_ITEM["Cột vách"]],
  "Hoàn thiện": [...T4_BY_ITEM["Tường"], ...T4_BY_ITEM["Nền"], ...T4_BY_ITEM["Trần"]],
};

/** "Kết cấu" + "Móng" → {t1:[ST], t4:[PIL,FND,PIT,RET]}; không map được → null. */
export function wgToNtc(groupL1: string, groupL2: string): BimFilter | null {
  const l1 = groupL1.trim();
  const l2 = groupL2.trim();
  const t1 = T1_BY_GROUP[l1];
  if (!t1) return null;
  const label = `${l1} · ${l2}`;
  if (l2 === "Khác") {
    const known = T4_KNOWN[l1];
    return known ? { label, l1, l2, t1, t4Exclude: known } : { label, l1, l2, t1 };
  }
  const t4 = T4_BY_ITEM[l2];
  return t4 ? { label, l1, l2, t1, t4 } : { label, l1, l2, t1 };
}

/** Chiều ngược: mã NTC trên cấu kiện → đầu mục đơn giá (group_l1 · group_l2)
 *  — click element trong model là tra được đơn giá tính toán của đầu mục. */
export function ntcToWg(
  t1?: string,
  t4?: string,
): { l1: string; l2: string } | null {
  if (!t1) return null;
  const l1 = Object.keys(T1_BY_GROUP).find((g) => T1_BY_GROUP[g][0] === t1)
    ?? (t1 === "ST" ? "Kết cấu" : undefined);
  if (!l1) return null;
  if (t4) {
    const l2 = Object.keys(T4_BY_ITEM).find((k) => T4_BY_ITEM[k].includes(t4));
    if (l2) return { l1: l2 === "(thép)" ? "Kết cấu thép" : l1, l2 };
  }
  return { l1, l2: "Khác" };
}

/** Nhận diện đầu mục trong dataMask Superset (payload filter là JSON tự do —
 *  quét theo nhãn group_l2 xuất hiện trong giá trị filter). */
export const SUPERSET_LABELS: { needle: string; l1: string; l2: string }[] = [
  { needle: "Móng", l1: "Kết cấu", l2: "Móng" },
  { needle: "Dầm sàn", l1: "Kết cấu", l2: "Dầm sàn" },
  { needle: "Cột vách", l1: "Kết cấu", l2: "Cột vách" },
  { needle: "Kết cấu thép", l1: "Kết cấu thép", l2: "(thép)" },
  { needle: "Tường", l1: "Hoàn thiện", l2: "Tường" },
  { needle: "Nền", l1: "Hoàn thiện", l2: "Nền" },
  { needle: "Trần", l1: "Hoàn thiện", l2: "Trần" },
];
