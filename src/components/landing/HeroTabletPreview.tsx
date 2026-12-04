"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Check,
  ChevronRight,
  Compass,
  FolderKanban,
  Home,
  Layers,
  Map,
  Search,
  Settings,
  Sparkles,
  Target,
} from "lucide-react";
import { CareerOSLogo } from "@/components/shared/CareerOSLogo";

const TABLET_NAV = [
  { id: "home", label: "Home", icon: Home, route: "/dashboard" },
  { id: "goal", label: "Career Goal", icon: Target, route: "/profile?tab=discovery" },
  { id: "skills", label: "Skills", icon: Layers, route: "/skills" },
  { id: "roadmap", label: "Roadmap", icon: Map, route: "/roadmap" },
  { id: "projects", label: "Projects", icon: FolderKanban, route: "/projects" },
  { id: "learning", label: "Learning", icon: BookOpen, route: "/learning" },
  { id: "opportunities", label: "Opportunities", icon: Sparkles, route: "/opportunities" },
];

const ROADMAP_NODES = [
  { label: "Foundation", done: true },
  { label: "Build", done: true },
  { label: "Practice", done: false },
  { label: "Apply", done: false },
];

export function HeroTabletPreview() {
  const [activeNav, setActiveNav] = useState("home");
  const currentTab = TABLET_NAV.find((t) => t.id === activeNav) ?? TABLET_NAV[0]!;

  return (
    <div className="relative mx-auto w-full max-w-[640px] py-4 sm:py-6">
      {/* Organic Sweeping Forest Green Botanical Backdrop Shape */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 sm:-right-4 top-2 bottom-2 left-4 sm:left-8 rounded-[48px] bg-gradient-to-br from-[#144330] via-[#1C553D] to-[#276B4E] opacity-95 shadow-[0_28px_60px_-24px_rgba(16,53,37,0.5)] lg:-rotate-2"
      />

      {/* Hand-drawn emerald motion accent ticks top-left of tablet */}
      <svg
        aria-hidden="true"
        viewBox="0 0 40 40"
        className="pointer-events-none absolute -top-1 left-4 z-20 h-9 w-9 text-[#1D5B41] hidden sm:block"
        fill="none"
      >
        <path
          d="M12 24L4 14M20 18L17 5M28 21L34 12"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>

      {/* Tilted Editorial Cream Tablet Viewport */}
      <motion.div
        initial={{ opacity: 0, y: 14, rotate: 0 }}
        animate={{ opacity: 1, y: 0, rotate: -1.4 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 overflow-hidden rounded-[22px] border border-[#DDDCD0] bg-[#FAF9F3] shadow-[0_28px_65px_-22px_rgba(15,43,31,0.34)]"
      >
        <div className="grid grid-cols-12 min-h-[340px] sm:min-h-[375px]">
          {/* Left Miniature Cream Sidebar */}
          <aside className="col-span-4 sm:col-span-3 border-r border-[#E6E5DC] bg-[#F5F4EC] p-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <CareerOSLogo size={22} />
                <span className="text-xs font-semibold tracking-tight text-[#12291E]">
                  CareerOS
                </span>
              </div>

              <nav aria-label="Preview navigation" className="space-y-0.5">
                {TABLET_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = item.id === activeNav;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveNav(item.id)}
                      className={`w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] transition-colors cursor-pointer ${
                        active
                          ? "bg-[#144330] text-[#FAF9F3] font-medium shadow-xs"
                          : "text-[#4F5D54] hover:bg-[#EAE9DF] hover:text-[#12291E]"
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <Link
              href="/profile"
              className="flex items-center gap-2 px-2 py-1.5 text-[11px] text-[#4F5D54] hover:text-[#12291E]"
            >
              <Settings className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Settings</span>
            </Link>
          </aside>

          {/* Main Dashboard Content Inside Tablet */}
          <div className="col-span-8 sm:col-span-9 p-4 sm:p-5 space-y-3.5 bg-[#FAF9F3]">
            {/* Tablet Top Utility Bar */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-editorial text-base sm:text-lg font-semibold text-[#12291E] leading-tight">
                  Welcome back, Student
                </p>
                <p className="text-[11px] text-[#4F5D54] mt-0.5">
                  Keep building. You&apos;re 60% closer to your goal.
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href="/opportunities"
                  aria-label="Explore opportunities"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E2E1D7] bg-white text-[#4F5D54] transition-colors hover:border-[#144330]/40 hover:text-[#144330]"
                >
                  <Search className="h-3 w-3" aria-hidden="true" />
                </Link>
                <Link
                  href="/roadmap"
                  aria-label="View roadmap reminders"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E2E1D7] bg-white text-[#4F5D54] transition-colors hover:border-[#144330]/40 hover:text-[#144330]"
                >
                  <Bell className="h-3 w-3" aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard"
                  aria-label="Open workspace"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#144330] text-[10px] font-semibold text-[#FAF9F3] transition-transform hover:scale-105"
                >
                  C
                </Link>
              </div>
            </div>

            {/* Deep Forest Career Goal Hero Card */}
            <div className="rounded-xl bg-gradient-to-r from-[#113B2A] to-[#1A523B] p-3.5 sm:p-4 text-[#FAF9F3] shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm sm:text-base font-semibold tracking-tight truncate">
                    {activeNav === "home" || activeNav === "goal"
                      ? "Full Stack Developer"
                      : `${currentTab.label} Workspace`}
                  </p>
                  <p className="text-[11px] text-[#C6D5CA]">
                    {activeNav === "home" || activeNav === "goal"
                      ? "Career Goal"
                      : "Connected Module View"}
                  </p>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[#C4DF8E]">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#B9DE7E]"
                    style={{ width: "60%" }}
                  />
                </div>
                <span className="font-mono text-[11px] font-medium text-[#EDF4E6] tabular-nums">
                  60%
                </span>
              </div>
            </div>

            {/* 3 Mini Metric Cards */}
            <div className="grid grid-cols-3 gap-2">
              <Link
                href="/skills"
                className="rounded-xl border border-[#E2E1D7] bg-white p-2.5 transition-colors hover:border-[#144330]/40"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EDF4E6] text-[#144330]">
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] text-[#4F5D54] truncate">Skills</p>
                    <p className="text-xs sm:text-sm font-semibold text-[#12291E] tabular-nums">
                      6 / 10
                    </p>
                  </div>
                </div>
              </Link>

              <Link
                href="/projects"
                className="rounded-xl border border-[#E2E1D7] bg-white p-2.5 transition-colors hover:border-[#144330]/40"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EDF4E6] text-[#144330]">
                    <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] text-[#4F5D54] truncate">Projects</p>
                    <p className="text-xs sm:text-sm font-semibold text-[#12291E] tabular-nums">
                      3 builds
                    </p>
                  </div>
                </div>
              </Link>

              <Link
                href="/learning"
                className="rounded-xl border border-[#E2E1D7] bg-white p-2.5 transition-colors hover:border-[#144330]/40"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EDF4E6] text-[#144330]">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] text-[#4F5D54] truncate">Learning</p>
                    <p className="text-xs sm:text-sm font-semibold text-[#12291E] truncate">
                      5 modules
                    </p>
                  </div>
                </div>
              </Link>
            </div>

            {/* 90-Day Roadmap Horizontal Progress Card */}
            <Link
              href={currentTab.route}
              className="block rounded-xl border border-[#E2E1D7] bg-white p-3 transition-colors hover:border-[#144330]/40"
            >
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-semibold text-[#12291E]">
                  90-Day Roadmap
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#4F5D54]">
                  Day 54 of 90
                  <ChevronRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>

              <div className="relative flex items-center justify-between px-1">
                <div
                  aria-hidden="true"
                  className="absolute left-3 right-3 top-2.5 h-[2px] bg-[#E2E1D7]"
                >
                  <div className="h-full w-[58%] bg-[#246B50]" />
                </div>

                {ROADMAP_NODES.map((node) => (
                  <div
                    key={node.label}
                    className="relative z-10 flex flex-col items-center gap-1"
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                        node.done
                          ? "border-[#246B50] bg-[#246B50] text-white"
                          : "border-[#246B50] bg-white text-[#246B50]"
                      }`}
                    >
                      {node.done ? (
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#246B50]" />
                      )}
                    </span>
                    <span className="text-[10px] font-medium text-[#4F5D54]">
                      {node.label}
                    </span>
                  </div>
                ))}
              </div>
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
