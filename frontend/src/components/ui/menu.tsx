"use client";
// UserProfileSidebar (nucleus-ui / 21st.dev) — adapt cho HUB: thêm "use client",
// collapsed (thu gọn icon-rail), activeHref (scroll-spy), onNavigate (smooth scroll),
// children slot (BỘ LỌC + status) và semantic tokens map trong globals.css @theme.
import * as React from "react";
import { motion } from "framer-motion";
import { ChevronRight, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SidebarNavItem {
  icon: React.ReactNode;
  label: string;
  href: string;
  isSeparator?: boolean;
}

export interface SidebarUserProfile {
  name: string;
  email: string;
  avatarUrl: string;
}

interface UserProfileSidebarProps {
  user: SidebarUserProfile;
  navItems: SidebarNavItem[];
  logoutItem: {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
  };
  /** href của section đang xem (scroll-spy) — item khớp sẽ sáng neon. */
  activeHref?: string;
  /** Thu gọn thành icon rail; label/children ẩn, tooltip qua title. */
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  /** Có thì click item gọi hàm này (smooth scroll) thay vì nhảy anchor. */
  onNavigate?: (href: string) => void;
  /** Nội dung thêm dưới nav (BỘ LỌC, LAST REFRESH…) — ẩn khi collapsed. */
  children?: React.ReactNode;
  className?: string;
}

const sidebarVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
} as const;

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { type: "spring", stiffness: 100, damping: 15 },
  },
} as const;

export const UserProfileSidebar = React.forwardRef<HTMLElement, UserProfileSidebarProps>(
  (
    {
      user,
      navItems,
      logoutItem,
      activeHref,
      collapsed = false,
      onToggleCollapse,
      onNavigate,
      children,
      className,
    },
    ref,
  ) => {
    return (
      <motion.aside
        ref={ref}
        className={cn(
          "relative flex h-full w-full flex-col rounded-xl border border-border bg-card text-card-foreground shadow-sm",
          collapsed ? "p-2" : "p-4",
          className,
        )}
        initial="hidden"
        animate="visible"
        variants={sidebarVariants}
        aria-label="User Profile Menu"
      >
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            className="absolute -right-3 top-7 z-10 grid h-6 w-6 cursor-pointer place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        {/* User Info Header */}
        <motion.div
          variants={itemVariants}
          className={cn("flex items-center", collapsed ? "justify-center p-1" : "space-x-3 p-2")}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- logo/avatar local, object-contain chống méo */}
          <img
            src={user.avatarUrl}
            alt={`${user.name} avatar`}
            className={cn(
              "rounded-full border border-border bg-white object-contain p-1",
              collapsed ? "h-9 w-9" : "h-11 w-11",
            )}
          />
          {!collapsed && (
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-head text-sm font-semibold">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">{user.email}</span>
            </div>
          )}
        </motion.div>

        <motion.div variants={itemVariants} className="my-3 border-t border-border" />

        {/* Navigation Links — item nổi 3D trên bề mặt (raised chip) theo reference */}
        <nav className="flex-1 space-y-1.5" role="navigation">
          {!collapsed && (
            <motion.p variants={itemVariants}
                      className="px-3 pb-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-muted-foreground">
              Điều hướng
            </motion.p>
          )}
          {navItems.map((item) => {
            const active = activeHref === item.href;
            return (
              <React.Fragment key={item.href}>
                {item.isSeparator && <motion.div variants={itemVariants} className="h-4" />}
                <motion.a
                  href={item.href}
                  variants={itemVariants}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "true" : undefined}
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate(item.href);
                    }
                  }}
                  className={cn(
                    "side-nav-link group text-sm rounded-xl border border-transparent transition-all duration-200",
                    "hover:-translate-y-[2px] hover:border-[var(--border-glass)] hover:bg-white/75",
                    "hover:shadow-[0_8px_18px_rgba(11,79,217,0.14),inset_0_1px_0_rgba(255,255,255,0.9)]",
                    active &&
                      "active -translate-y-[2px] border-[var(--border-glass)] bg-gradient-to-b from-white to-[#EAF1FE] shadow-[0_10px_22px_rgba(11,79,217,0.18),inset_0_1px_0_rgba(255,255,255,0.95)]",
                    collapsed && "justify-center",
                  )}
                >
                  <span className="side-nav-icon h-[15px] w-[15px] shrink-0">{item.icon}</span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {!collapsed && (
                    <ChevronRight
                      className={cn(
                        "ml-auto h-3.5 w-3.5 transition-opacity",
                        active ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                      )}
                    />
                  )}
                </motion.a>
              </React.Fragment>
            );
          })}
        </nav>

        {!collapsed && children ? (
          <motion.div variants={itemVariants}>{children}</motion.div>
        ) : null}

        {/* Logout Button */}
        <motion.div variants={itemVariants} className="mt-4">
          <button
            type="button"
            onClick={logoutItem.onClick}
            title={collapsed ? logoutItem.label : undefined}
            className={cn(
              "group flex w-full cursor-pointer items-center rounded-md px-3 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10",
              collapsed && "justify-center px-2",
            )}
          >
            <span className={cn("h-[15px] w-[15px] shrink-0", !collapsed && "mr-3")}>
              {logoutItem.icon}
            </span>
            {!collapsed && <span>{logoutItem.label}</span>}
          </button>
        </motion.div>
      </motion.aside>
    );
  },
);

UserProfileSidebar.displayName = "UserProfileSidebar";
