"use client";
import { type ComponentType } from "react";

/** Thanh điều hướng đáy màn hình cho MOBILE (<lg — sidebar desktop ẩn ở cỡ này
 *  mà trước đây không có gì thay thế). Dùng chung NAV_ITEMS + scroll-spy state
 *  của page; safe-area inset cho iPhone tai thỏ. */
interface MobileNavProps {
  items: readonly {
    id: string;
    label: string;
    Icon: ComponentType<{ className?: string }>;
  }[];
  activeId: string;
  onNavigate: (id: string) => void;
}

export default function MobileNav({ items, activeId, onNavigate }: MobileNavProps) {
  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-[80] border-t border-[var(--border-glass)]
                 bg-[var(--bg-raised)]/92 backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Điều hướng"
    >
      <div className="flex items-stretch justify-around">
        {items.map(({ id, label, Icon }) => {
          const active = id === activeId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 px-2 py-2 min-w-0 flex-1
                          text-[10px] leading-tight transition-colors
                          ${active
                            ? "text-[var(--primary,#0B4FD9)] font-bold"
                            : "text-[var(--text-muted)]"}`}
            >
              <Icon className={`h-5 w-5 ${active ? "" : "opacity-70"}`} />
              <span className="truncate w-full text-center">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
