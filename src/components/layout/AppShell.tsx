"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Flame,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./navItems";
import { CareerOSLogo } from "@/components/shared/CareerOSLogo";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ProfileReminderBanner } from "@/components/shared/ProfileRequiredBanner";
import { Button } from "@/components/ui/button";
import { useCareerOS } from "@/hooks/useCareerOS";

const emptySubscribe = () => () => {};

const NAV_SECTIONS = [
  { heading: "Command", items: NAV_ITEMS.slice(0, 2) },
  { heading: "Discover & Plan", items: NAV_ITEMS.slice(2, 5) },
  { heading: "Execute & Apply", items: NAV_ITEMS.slice(5) },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    metrics,
    isProfileSet,
    userEmail,
    userImage,
    resetDemoData,
  } = useCareerOS();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  // Public landing and auth routes render without workspace chrome
  if (pathname === "/" || pathname.startsWith("/login")) {
    return <>{children}</>;
  }

  if (!mounted) {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        suppressHydrationWarning
        aria-live="polite"
        className="min-h-screen flex items-center justify-center bg-[var(--background)] text-[var(--foreground)]"
      >
        <p className="text-sm text-[var(--muted-foreground)]">
          Initializing CareerOS…
        </p>
      </main>
    );
  }

  async function handleReset() {
    setResetting(true);
    try {
      await resetDemoData();
      setConfirmResetOpen(false);
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-screen flex overflow-x-clip bg-[var(--background)] text-[var(--foreground)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#246B50] focus:px-3.5 focus:py-2 focus:text-xs focus:font-medium focus:text-[#F7F6F2] focus:shadow-md"
      >
        Skip to main content
      </a>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md transition-all duration-200 sticky top-0 h-screen overflow-hidden z-20",
          collapsed ? "w-[76px]" : "w-[264px]"
        )}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--border)]">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <CareerOSLogo size={36} />
            {!collapsed && (
              <div className="truncate">
                <p className="font-editorial text-lg font-semibold leading-none tracking-tight">
                  CareerOS
                </p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)] mt-1">
                  Student Career OS
                </p>
              </div>
            )}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="h-8 w-8 shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>

        <nav className="flex-1 p-3 space-y-4 overflow-y-auto" aria-label="Primary">
          {NAV_SECTIONS.map((section) => (
            <div key={section.heading} className="space-y-1">
              {!collapsed && (
                <p className="px-3 pb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                  {section.heading}
                </p>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group candy-btn flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm",
                      active
                        ? "candy-btn-primary border-[#113C2A] font-medium"
                        : "border-transparent text-[var(--muted-foreground)] hover:border-[var(--border)] hover:bg-[#EEF4E7] hover:text-[#144330]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Selective Dark Emerald Readiness Summary */}
        <div className="p-3 border-t border-[var(--border)]">
          {!collapsed ? (
            <div className="surface-graphite relative overflow-hidden rounded-2xl p-4 space-y-2.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 240 80"
                className="pointer-events-none absolute bottom-0 left-0 right-0 w-full h-14 opacity-45"
                preserveAspectRatio="none"
              >
                <path
                  d="M0 44 C 55 18, 125 68, 240 28 L 240 80 L 0 80 Z"
                  fill="#2C8C64"
                />
                <path
                  d="M0 58 C 70 40, 150 75, 240 46 L 240 80 L 0 80 Z"
                  fill="#1C6848"
                />
              </svg>
              <div className="relative z-10 flex items-center justify-between text-xs">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--graphite-muted)]">
                  Target Goal
                </span>
                <span className="inline-flex items-center rounded-full bg-[#C8D98A]/22 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#D6E79B] tabular-nums">
                  {metrics.overallReadiness}% ready
                </span>
              </div>
              <p className="relative z-10 text-sm font-semibold leading-snug text-[#FAF9F3] truncate">
                {isProfileSet && state.profile.careerGoal
                  ? state.profile.careerGoal
                  : "Fill your details first"}
              </p>
              <div className="relative z-10 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#58C293] to-[#C8D98A] transition-all duration-300"
                  style={{ width: `${metrics.overallReadiness}%` }}
                />
              </div>
              <div className="relative z-10 flex items-center justify-between pt-1 text-[11px] text-[#DCE8DF] gap-2">
                <span className="truncate">
                  {state.profile.name || userEmail || "New Account"}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#FAF9F3]">
                  <Flame className="h-3.5 w-3.5 text-[#F4A64B]" aria-hidden="true" />
                  {state.streakDays}d
                </span>
              </div>
            </div>
          ) : (
            <div
              className="surface-graphite rounded-xl p-2 text-center text-xs font-semibold text-[#C8D98A] tabular-nums"
              title={`${state.profile.careerGoal} (${metrics.overallReadiness}% ready)`}
            >
              {metrics.overallReadiness}%
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
        >
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-[#252923]/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[var(--background)] border-r border-[var(--border)] flex flex-col h-full">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--border)]">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <CareerOSLogo size={32} />
                <span className="font-editorial text-lg font-semibold">
                  CareerOS
                </span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                      active
                        ? "bg-[#246B50] text-[#F7F6F2] font-medium"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <div>
                      <div>{item.label}</div>
                      <div
                        className={cn(
                          "text-[11px]",
                          active
                            ? "text-[#F7F6F2]/80"
                            : "text-[var(--muted-foreground)]"
                        )}
                      >
                        {item.description}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              variant="icon"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Link
              href="/profile"
              className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-white pl-1.5 pr-3.5 py-1 text-xs font-medium text-[#12291E] shadow-2xs shrink-0 transition-colors hover:border-[#144330]/40 hover:bg-[#F5F8F0]"
              title={userEmail || "View Profile"}
            >
              {userImage ? (
                <Image
                  src={userImage}
                  alt=""
                  width={22}
                  height={22}
                  className="h-5.5 w-5.5 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#EDF4E6] text-[#144330]">
                  <User className="h-3 w-3" aria-hidden="true" />
                </span>
              )}
              <span className="max-w-[140px] truncate">
                {state.profile.name || userEmail || "Set Up Profile"}
              </span>
            </Link>
            <Link
              href={isProfileSet ? "/skills" : "/profile"}
              className="hidden md:inline-flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-white pl-3.5 pr-1.5 py-1 text-xs text-[#4C5C53] truncate shadow-2xs transition-colors hover:border-[#144330]/40 hover:bg-[#F5F8F0]"
            >
              <span className="truncate font-medium text-[#2A3B32]">
                {state.profile.careerGoal || "Target goal not set"}
              </span>
              <span className="inline-flex items-center rounded-full bg-[#E5F2DA] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#195E40] tabular-nums">
                {metrics.overallReadiness}% ready
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              pill
              effect="reset"
              loading={resetting}
              onClick={() => setConfirmResetOpen(true)}
              title="Clear workspace data for this account"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {resetting ? "Resetting..." : "Reset"}
              </span>
            </Button>
            <Button
              size="sm"
              variant="ai"
              pill
              asChild
              className="hidden md:inline-flex"
            >
              <Link href="/agent">
                <Sparkles className="h-3.5 w-3.5 text-[#144330]" aria-hidden="true" />
                AI Career Agent
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              pill
              onClick={() => void signOut({ callbackUrl: "/" })}
              title={userEmail ? `Sign out (${userEmail})` : "Sign out"}
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Sign Out</span>
            </Button>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto focus:outline-none"
        >
          <ProfileReminderBanner />
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Clear workspace data?"
        description="This permanently clears your saved profile, skills, roadmap, learning items, projects, opportunities, and chat history for this Google account back to a blank slate."
        confirmLabel={resetting ? "Resetting..." : "Clear Workspace"}
        busy={resetting}
        onConfirm={handleReset}
      />
    </div>
  );
}
