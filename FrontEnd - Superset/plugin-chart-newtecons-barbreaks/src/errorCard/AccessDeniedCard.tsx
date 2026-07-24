/** Card "Giới hạn quyền" — thay alert đỏ mặc định cho error_type
 *  DASHBOARD_SECURITY_ACCESS_ERROR (embed per-user: chart ngoài allowlist,
 *  NewteconsSecurityManager chặn 403). Đăng ký qua setupErrorMessagesExtra.ts
 *  (patch_superset_src.py). Style theo reference user 2026-07-24: gradient
 *  hồng đỉnh card, icon tam giác đỏ bo góc đổ bóng, CTA xanh HUB. */
import React from 'react';

const ADMIN_MAIL =
  'mailto:claude.v1@newtecons.vn' +
  '?subject=Xin%20c%E1%BA%A5p%20quy%E1%BB%81n%20xem%20chart%20HUB';

export default function AccessDeniedCard() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 220,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 360,
          borderRadius: 16,
          background: 'linear-gradient(180deg, #FFECEF 0%, #FFFFFF 46%)',
          border: '1px solid #F1E3E6',
          boxShadow: '0 10px 30px rgba(14, 21, 38, 0.08)',
          padding: '28px 24px 24px',
          textAlign: 'center',
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        <svg
          width="54"
          height="54"
          viewBox="0 0 54 54"
          style={{
            display: 'block',
            margin: '0 auto 14px',
            filter: 'drop-shadow(0 6px 10px rgba(240, 67, 90, 0.35))',
          }}
        >
          <path
            d="M27 6c2.2 0 4.2 1.2 5.3 3.1l16.2 28c1.1 2 1.1 4.4 0 6.3
               a6.1 6.1 0 0 1-5.3 3.1H10.8a6.1 6.1 0 0 1-5.3-3.1
               c-1.1-1.9-1.1-4.3 0-6.3l16.2-28A6.1 6.1 0 0 1 27 6Z"
            fill="#F0435A"
          />
          <rect x="24.6" y="17" width="4.8" height="14" rx="2.4" fill="#fff" />
          <circle cx="27" cy="37.4" r="2.6" fill="#fff" />
        </svg>
        <div
          style={{
            fontSize: 17,
            fontWeight: 700,
            color: '#0E1526',
            marginBottom: 6,
          }}
        >
          Giới hạn quyền
        </div>
        <div
          style={{
            fontSize: 13,
            color: '#5A6478',
            lineHeight: 1.5,
            marginBottom: 18,
          }}
        >
          Vui lòng liên hệ Admin để cấp quyền xem chart này.
        </div>
        <a
          href={ADMIN_MAIL}
          style={{
            display: 'block',
            background: '#0B4FD9',
            color: '#fff',
            fontWeight: 600,
            fontSize: 14,
            borderRadius: 10,
            padding: '11px 16px',
            textDecoration: 'none',
          }}
        >
          Liên hệ Admin cấp quyền
        </a>
        <div style={{ marginTop: 14, fontSize: 11, color: '#98A2B3' }}>
          Quyền xem được cấp theo tài khoản đăng nhập HUB
        </div>
      </div>
    </div>
  );
}
