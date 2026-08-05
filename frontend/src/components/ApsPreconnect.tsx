"use client";
import ReactDOM from "react-dom";

/** Mạng công ty drop gói SYN tới developer.api.autodesk.com (Google Cloud LB):
 *  đo bằng curl — DNS 0,003s, tải 966 KB chỉ 0,5s, nhưng MỞ kết nối mất 15,1s
 *  hoặc trượt hẳn. Mỗi kết nối mới là một lần bốc thăm 15 giây.
 *
 *  Nên bắt đầu bốc thăm ở thời điểm SỚM NHẤT có thể — lúc parse HTML — thay vì
 *  đợi BimViewer mount rồi mới xin. Kết nối dựng sẵn ở đây được thẻ <script>
 *  của viewer dùng lại, và preload thì gộp luôn với lần tải thật (không tải 2 lần).
 *
 *  Next 16 không cho khai <link rel="preconnect"> qua Metadata API — phải dùng
 *  ReactDOM (node_modules/next/dist/docs/01-app/03-api-reference/04-functions/
 *  generate-metadata.md §Resource hints). */
const APS_ORIGIN = "https://developer.api.autodesk.com";
const VIEWER_JS = `${APS_ORIGIN}/modelderivative/v2/viewers/7.*/viewer3D.min.js`;
const VIEWER_CSS = `${APS_ORIGIN}/modelderivative/v2/viewers/7.*/style.min.css`;

export default function ApsPreconnect() {
  ReactDOM.prefetchDNS(APS_ORIGIN);
  ReactDOM.preconnect(APS_ORIGIN, { crossOrigin: "anonymous" });
  ReactDOM.preload(VIEWER_JS, { as: "script" });
  ReactDOM.preload(VIEWER_CSS, { as: "style" });
  return null;
}
