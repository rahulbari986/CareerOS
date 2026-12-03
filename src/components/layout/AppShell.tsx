"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./navItems";
import { ThemeToggle } from "./ThemeToggle";
import { ModeBadge } from "@/components/shared/StatusStates";
import { CareerOSLogo } from "@/components/shared/CareerOSLogo";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { useCareerOS } from "@/hooks/useCareerOS";

const emptySubscribe = () => () => {};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, metrics, aiMode, resetDemoData } = useCareerOS();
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

  // Public landing page uses its own dark layout and full SSR HTML without workspace chrome
  if (pathname === "/") {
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
    <div className="min-h-screen flex overflow-x-hidden bg-[var(--background)] text-[var(--foreground)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#246B50] focus:px-3.5 focus:py-2 focus:text-xs focus:font-medium focus:text-[#F7F6F2] focus:shadow-md"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-[var(--border)] bg-[var(--surface-subtle)]/80 transition-all duration-200 sticky top-0 h-screen",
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
                <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                  Career Clarity OS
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

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Primary">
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
                title={collapsed ? item.label : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-[#246B50] text-[#F7F6F2] font-medium shadow-xs"
                    : "text-[var(--muted-foreground)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Selective Dark Graphite Readiness Summary */}
        <div className="p-3 border-t border-[var(--border)]">
          {!collapsed ? (
            <div className="surface-graphite rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--graphite-muted)]">Target Goal</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#C8D98A]/20 px-2 py-0.5 text-[11px] font-medium text-[#C8D98A]">
                  {metrics.overallReadiness}% ready
                </span>
              </div>
              <p className="text-sm font-medium leading-snug text-[#F7F6F2]">
                {state.profile.careerGoal}
              </p>
              <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--graphite-muted)]">
                <span>{state.profile.name}</span>
                <span>{state.streakDays}d streak</span>
              </div>
              <p className="text-[10px] text-[var(--graphite-muted)]/85 border-t border-white/10 pt-2">
                Saved locally on this device.
              </p>
            </div>
          ) : (
            <div
              className="surface-graphite rounded-lg p-2 text-center text-xs font-semibold text-[#C8D98A]"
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
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--muted-foreground)] truncate">
              <span className="font-medium text-[var(--foreground)]">
                {state.profile.name}
              </span>
              <span>/</span>
              <span className="truncate">{state.profile.careerGoal}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ModeBadge mode={aiMode} />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmResetOpen(true)}
              disabled={resetting}
              title="Reset saved data back to the preloaded demo student"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {resetting ? "Resetting..." : "Reset Demo"}
              </span>
            </Button>
            <Link href="/agent">
              <Button size="sm" variant="secondary" className="hidden md:inline-flex">
                <Sparkles className="h-3.5 w-3.5 text-[#246B50]" />
                AI Career Agent
              </Button>
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto focus:outline-none"
        >
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Reset workspace to demo data?"
        description="This restores the preloaded Aarav Mehta profile, skill gaps, roadmap, learning resources, projects, opportunities, and chat history stored locally on this device."
        confirmLabel={resetting ? "Resetting..." : "Reset Demo"}
        busy={resetting}
        onConfirm={handleReset}
      />
    </div>
  );
}
