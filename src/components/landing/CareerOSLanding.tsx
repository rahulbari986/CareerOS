"use client";

import React, { useContext, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { SessionContext, signOut } from "next-auth/react";
import { MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderKanban,
  GraduationCap,
  Layers,
  Map as MapIcon,
  Menu,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  X,
} from "lucide-react";
import { CareerOSLogo } from "@/components/shared/CareerOSLogo";
import { HeroTabletPreview } from "./HeroTabletPreview";
import {
  LenisSmoothScroll,
  ScrollProgressBeam,
  SpotlightCard,
} from "./ReactBitsFX";

const HERO_BENEFITS = [
  "Track Progress",
  "Build Projects",
  "AI Guidance",
  "Stay Focused",
];

const HERO_PILLARS = [
  {
    title: "Set a Career Goal",
    description: "Choose your target role and get a clear direction.",
    href: "/profile?tab=discovery",
    icon: Target,
  },
  {
    title: "Follow a Roadmap",
    description: "A structured 90-day plan to build real skills.",
    href: "/roadmap",
    icon: MapIcon,
  },
  {
    title: "Build & Showcase",
    description: "Work on real projects and create a portfolio.",
    href: "/projects",
    icon: Layers,
  },
  {
    title: "Track Your Growth",
    description: "Measure progress and stay on the right path.",
    href: "/skills",
    icon: BarChart3,
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    name: "Discover",
    summary: "Map skills & goals.",
    detail: "Set your education, strengths, and target career direction.",
    route: "/profile?tab=discovery",
    icon: Compass,
  },
  {
    step: "02",
    name: "Analyse",
    summary: "Spot 1–5 skill gaps.",
    detail: "Benchmark current proficiency against real role targets.",
    route: "/skills",
    icon: BarChart3,
  },
  {
    step: "03",
    name: "Plan",
    summary: "90-day weekly sprints.",
    detail: "Turn skill gaps into weekly tasks across three monthly phases.",
    route: "/roadmap",
    icon: MapIcon,
  },
  {
    step: "04",
    name: "Learn",
    summary: "Study & practise.",
    detail: "Log learning minutes, record notes, and run practice drills.",
    route: "/learning",
    icon: GraduationCap,
  },
  {
    step: "05",
    name: "Build",
    summary: "Ship portfolio proof.",
    detail: "Build milestone-tracked projects aligned to target skills.",
    route: "/projects",
    icon: FolderKanban,
  },
  {
    step: "06",
    name: "Apply",
    summary: "Track role readiness.",
    detail: "Check fit honestly, refine resumes, and track follow-ups.",
    route: "/opportunities",
    icon: Briefcase,
  },
];

interface ShowcaseItem {
  id: string;
  code: string;
  label: string;
  title: string;
  caption: string;
  image: string;
  route: string;
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: "skills",
    code: "01",
    label: "Skill Gap Analysis",
    title: "Benchmark skills on a 1–5 readiness scale",
    caption: "Live radar and bar charts recalculate readiness as ratings update.",
    image: "/screenshots/skills.png",
    route: "/skills",
  },
  {
    id: "roadmap",
    code: "02",
    label: "Career Roadmap",
    title: "90-day plan matched to weekly hours",
    caption: "Track weekly sprints, adjust overdue work, and sync learning.",
    image: "/screenshots/roadmap.png",
    route: "/roadmap",
  },
  {
    id: "learning",
    code: "03",
    label: "Learning Hub",
    title: "Targeted resources & Practice Studio",
    caption: "Log study time, save notes, and test mastery with AI feedback.",
    image: "/screenshots/learning.png",
    route: "/learning",
  },
  {
    id: "projects",
    code: "04",
    label: "Project Builder",
    title: "Scoped portfolio builds with milestones",
    caption: "Convert target stacks into showcase-ready proof of work.",
    image: "/screenshots/projects.png",
    route: "/projects",
  },
  {
    id: "opportunities",
    code: "05",
    label: "Opportunities",
    title: "Role fit scoring & application tracking",
    caption: "Manage target roles, applications, and deadline reminders.",
    image: "/screenshots/opportunities.png",
    route: "/opportunities",
  },
  {
    id: "agent",
    code: "06",
    label: "AI Career Agent",
    title: "Context-aware coaching across your record",
    caption: "Suggests next actions, weekly plans, resume edits, and mock prep.",
    image: "/screenshots/agent.png",
    route: "/agent",
  },
];

const AGENT_CAPABILITIES = [
  {
    icon: Sparkles,
    title: "Next Best Action",
    description: "Reads skills, tasks, and builds to prioritize your next move.",
  },
  {
    icon: Layers,
    title: "Weekly Planner",
    description: "Generates 3–5 focused actions matched to weekly study hours.",
  },
  {
    icon: Bot,
    title: "Resume & Mock Prep",
    description: "Sharpens bullets honestly and evaluates timed mock answers.",
  },
  {
    icon: ShieldCheck,
    title: "User-Confirmed Edits",
    description: "Proposed roadmap or status updates always wait for approval.",
  },
];

const JOURNEY_STEPS = [
  "Discover strengths",
  "Choose a career goal",
  "Identify missing skills",
  "Generate a learning roadmap",
  "Build portfolio projects",
  "Prepare for opportunities",
];

const FADE_UP = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
};

export function CareerOSLanding() {
  const sessionCtx = useContext(SessionContext);
  const authenticatedEmail =
    sessionCtx?.status === "authenticated"
      ? sessionCtx.data?.user?.email
      : null;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState<number>(0);
  const [activeShowcaseId, setActiveShowcaseId] = useState<string>("skills");

  const activeWorkflow =
    WORKFLOW_STEPS[activeWorkflowIdx] ?? WORKFLOW_STEPS[0]!;
  const activeShowcase =
    SHOWCASE_ITEMS.find((item) => item.id === activeShowcaseId) ??
    SHOWCASE_ITEMS[0]!;

  return (
    <MotionConfig reducedMotion="user">
      <LenisSmoothScroll />
      <section className="relative min-h-screen overflow-x-clip bg-[#FAF9F3] text-[#12291E] selection:bg-[#144330] selection:text-[#FAF9F3]">
        {/* Subtle Botanical Dot Canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 landing-grid-bg opacity-60"
        />

        {/* Subtle Top-Left & Bottom-Right Botanical Leaf Accents */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none fixed top-0 left-0 z-0 h-28 w-28 text-[#3E7855]/35 hidden lg:block"
          fill="currentColor"
        >
          <path d="M0,0 C28,8 48,26 52,52 C28,48 8,28 0,0 Z" />
          <path d="M18,0 C42,6 64,22 72,44 C48,40 28,22 18,0 Z" opacity="0.65" />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none fixed right-0 bottom-0 z-0 h-28 w-28 rotate-180 text-[#3E7855]/35 hidden lg:block"
          fill="currentColor"
        >
          <path d="M0,0 C28,8 48,26 52,52 C28,48 8,28 0,0 Z" />
          <path d="M18,0 C42,6 64,22 72,44 C48,40 28,22 18,0 Z" opacity="0.65" />
        </svg>

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#144330] focus:px-3.5 focus:py-2 focus:text-xs focus:font-medium focus:text-[#FAF9F3] focus:shadow-md"
        >
          Skip to main content
        </a>

        {/* 1. Editorial Light Topbar */}
        <header className="sticky top-0 z-40 border-b border-[#E6E5DC] bg-[#FAF9F3]/90 backdrop-blur-md">
          <nav
            aria-label="Primary site header"
            className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8"
          >
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <CareerOSLogo size={32} />
              <span className="text-base font-semibold tracking-tight text-[#12291E]">
                CareerOS
              </span>
              <span className="hidden sm:inline-flex items-center rounded-md border border-[#E2E1D7] bg-[#F2F1E8] px-2 py-0.5 font-mono text-[10px] tracking-wide text-[#4F5D54]">
                OS · v2
              </span>
            </Link>

            <ul className="hidden md:flex items-center gap-8 text-sm font-medium text-[#4F5D54]">
              <li>
                <a href="#product" className="transition-colors hover:text-[#12291E]">
                  Product
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition-colors hover:text-[#12291E]">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-[#12291E]">
                  Features
                </a>
              </li>
              <li>
                <a href="#about" className="transition-colors hover:text-[#12291E]">
                  About
                </a>
              </li>
            </ul>

            <span className="hidden md:flex items-center gap-2.5 shrink-0">
              {authenticatedEmail ? (
                <>
                  <Link
                    href="/dashboard"
                    className="group candy-btn candy-btn-primary candy-btn-sweep inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium hover:-translate-y-0.5 active:scale-[0.97]"
                  >
                    Open Workspace
                    <ArrowRight className="candy-icon-arrow h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => void signOut({ callbackUrl: "/" })}
                    className="group candy-btn candy-btn-outline inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#12291E] hover:-translate-y-0.5 active:scale-[0.97] cursor-pointer"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="group candy-btn candy-btn-outline inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#12291E] hover:-translate-y-0.5 active:scale-[0.97]"
                  >
                    Login
                  </Link>
                  <Link
                    href="/login?mode=signup"
                    className="group candy-btn candy-btn-primary candy-btn-sweep inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium hover:-translate-y-0.5 active:scale-[0.97]"
                  >
                    Sign Up with Google
                    <ArrowRight className="candy-icon-arrow h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </>
              )}
            </span>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={
                mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8D7CD] bg-white text-[#12291E] md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </nav>

          <ScrollProgressBeam />

          {mobileMenuOpen && (
            <section className="border-t border-[#E6E5DC] bg-[#FAF9F3] px-5 py-4 space-y-3 md:hidden">
              <nav
                aria-label="Mobile site navigation"
                className="flex flex-col gap-2 text-sm text-[#4F5D54]"
              >
                <a
                  href="#product"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 hover:text-[#12291E]"
                >
                  Product
                </a>
                <a
                  href="#how-it-works"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 hover:text-[#12291E]"
                >
                  How It Works
                </a>
                <a
                  href="#features"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 hover:text-[#12291E]"
                >
                  Features
                </a>
                <a
                  href="#about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 hover:text-[#12291E]"
                >
                  About
                </a>
              </nav>
              {authenticatedEmail ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="group candy-btn candy-btn-primary candy-btn-sweep inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium"
                >
                  Open Workspace
                  <ArrowRight className="candy-icon-arrow h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="group candy-btn candy-btn-outline inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium"
                  >
                    Login
                  </Link>
                  <Link
                    href="/login?mode=signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="group candy-btn candy-btn-primary candy-btn-sweep inline-flex h-10 items-center justify-center gap-1 rounded-full px-4 text-sm font-medium"
                  >
                    Sign Up
                    <ArrowRight className="candy-icon-arrow h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>
          )}
        </header>

        <main id="main-content" tabIndex={-1} className="relative z-10">
          {/* 2. Exact Screenshot Botanical Editorial Split Hero + 4-Card Strip */}
          <section className="mx-auto max-w-7xl px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-16 space-y-10">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
              {/* Left Hero Copy Column */}
              <article className="lg:col-span-5 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE7CF] bg-[#EDF4E6] px-3.5 py-1.5 text-xs font-medium text-[#144330]">
                  <Star className="h-3.5 w-3.5 fill-[#144330] text-[#144330]" aria-hidden="true" />
                  <span>Student Career Operating System</span>
                </div>

                <h1 className="font-editorial text-4xl font-bold tracking-[-0.025em] leading-[1.06] text-[#0E241A] sm:text-5xl lg:text-[3.5rem]">
                  Plan, Learn, Build
                  <span className="block relative w-fit mt-1">
                    Your Career.
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 260 18"
                      className="mt-1 h-3 w-full text-[#9BD66E]"
                      fill="none"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M3 13C72 4 176 4 257 10"
                        stroke="currentColor"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>

                <p className="max-w-md text-base leading-relaxed text-[#4F5D54] sm:text-[17px]">
                  A focused workspace to benchmark your skills, follow a 90-day
                  roadmap, build real projects, and move closer to your dream
                  role.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={authenticatedEmail ? "/dashboard" : "/login?mode=signup"}
                    className="group candy-btn candy-btn-primary candy-btn-sweep inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-medium hover:-translate-y-0.5 active:scale-[0.97]"
                  >
                    {authenticatedEmail ? "Open Workspace" : "Get Started with Google"}
                    <ArrowRight className="candy-icon-arrow h-4 w-4" aria-hidden="true" />
                  </Link>

                  <a
                    href="#how-it-works"
                    className="group candy-btn candy-btn-outline inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium hover:-translate-y-0.5 active:scale-[0.97]"
                  >
                    <Play className="h-3.5 w-3.5 fill-none text-[#144330] transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
                    See How It Works
                  </a>
                </div>

                {/* 4 Benefit Micro-Checkpoints */}
                <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-[#4F5D54]">
                  {HERO_BENEFITS.map((item) => (
                    <li key={item} className="inline-flex items-center gap-1.5">
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-[#3B8B5C]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>

              {/* Right Hero Live Interactive Tablet Mockup */}
              <aside className="lg:col-span-7">
                <HeroTabletPreview />
              </aside>
            </div>

            {/* Bottom Hero 4-Card Strip (Exact Screenshot Pattern) */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-2">
              {HERO_PILLARS.map((card) => {
                const Icon = card.icon;
                return (
                  <Link key={card.title} href={card.href} className="block h-full">
                    <SpotlightCard className="h-full p-5">
                      <div className="flex items-start gap-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE7CF] bg-[#EDF4E6] text-[#144330]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="space-y-1">
                          <h2 className="text-sm font-semibold text-[#12291E]">
                            {card.title}
                          </h2>
                          <p className="text-xs leading-relaxed text-[#4F5D54]">
                            {card.description}
                          </p>
                        </div>
                      </div>
                    </SpotlightCard>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* 3. How It Works — 6-Stage Light Workflow Architecture */}
          <section
            id="how-it-works"
            className="border-t border-[#E6E5DC] bg-[#F5F4EC]"
          >
            <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 space-y-8">
              <motion.header
                {...FADE_UP}
                className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
              >
                <div className="space-y-1.5">
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#144330]">
                    01 · How It Works
                  </p>
                  <h2 className="font-editorial text-3xl font-semibold tracking-tight text-[#12291E] sm:text-4xl">
                    One connected journey. Clear next steps.
                  </h2>
                </div>
                <p className="max-w-md text-sm text-[#4F5D54]">
                  Every workspace shares one saved student profile so skills,
                  sprints, and projects stay aligned.
                </p>
              </motion.header>

              <motion.section {...FADE_UP} className="space-y-4">
                <nav
                  aria-label="CareerOS workflow stages"
                  className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
                >
                  {WORKFLOW_STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const active = idx === activeWorkflowIdx;
                    return (
                      <button
                        key={step.step}
                        type="button"
                        onClick={() => setActiveWorkflowIdx(idx)}
                        className={`flex h-full flex-col justify-between gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                          active
                            ? "border-[#144330] bg-[#144330] text-[#FAF9F3] shadow-sm"
                            : "border-[#E2E1D7] bg-white text-[#4F5D54] hover:border-[#144330]/40 hover:text-[#12291E]"
                        }`}
                      >
                        <span className="flex w-full items-center justify-between">
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                              active
                                ? "border-white/15 bg-white/10 text-[#C4DF8E]"
                                : "border-[#DCE7CF] bg-[#EDF4E6] text-[#144330]"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span
                            className={`font-mono text-[11px] ${
                              active ? "text-[#C6D5CA]" : "text-[#6D7A72]"
                            }`}
                          >
                            {step.step}
                          </span>
                        </span>
                        <div className="space-y-1">
                          <p
                            className={`text-sm font-semibold ${
                              active ? "text-[#FAF9F3]" : "text-[#12291E]"
                            }`}
                          >
                            {step.name}
                          </p>
                          <p
                            className={`text-xs leading-snug ${
                              active ? "text-[#DDE8DF]" : "text-[#4F5D54]"
                            }`}
                          >
                            {step.summary}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </nav>

                <div className="rounded-2xl border border-[#E2E1D7] bg-white p-5 sm:px-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between shadow-2xs">
                  <div className="space-y-1 max-w-2xl">
                    <p className="font-mono text-xs uppercase tracking-wider text-[#144330]">
                      Stage {activeWorkflow.step} · {activeWorkflow.name}
                    </p>
                    <p className="text-sm text-[#12291E]">
                      {activeWorkflow.detail}
                    </p>
                  </div>
                  <Link
                    href={activeWorkflow.route}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#EDF4E6] border border-[#DCE7CF] px-4 text-xs font-semibold text-[#144330] transition-colors hover:bg-[#E1EED4]"
                  >
                    Open {activeWorkflow.name}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.section>
            </div>
          </section>

          {/* 4. Product Showcase — Interactive 4-Col Rail / 8-Col Light Frame */}
          <section
            id="product"
            className="border-t border-[#E6E5DC] bg-[#FAF9F3]"
          >
            <div
              id="features"
              className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 space-y-8"
            >
              <motion.header
                {...FADE_UP}
                className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
              >
                <div className="space-y-1.5">
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#144330]">
                    02 · Interactive Modules
                  </p>
                  <h2 className="font-editorial text-3xl font-semibold tracking-tight text-[#12291E] sm:text-4xl">
                    Everything organized in one clear workspace.
                  </h2>
                </div>
                <p className="max-w-md text-sm text-[#4F5D54]">
                  Preview each CareerOS workspace or open the{" "}
                  <Link
                    href="/dashboard"
                    className="font-medium text-[#144330] underline underline-offset-4"
                  >
                    Dashboard overview
                  </Link>
                  .
                </p>
              </motion.header>

              <div className="grid gap-6 lg:grid-cols-12 items-stretch">
                <nav
                  className="lg:col-span-4 flex flex-col justify-between gap-2"
                  role="tablist"
                  aria-label="Product showcase views"
                >
                  {SHOWCASE_ITEMS.map((item) => {
                    const active = item.id === activeShowcase.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveShowcaseId(item.id)}
                        className={`flex items-start gap-3.5 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                          active
                            ? "border-[#144330] bg-[#EDF4E6] text-[#12291E] shadow-2xs"
                            : "border-[#E2E1D7] bg-white text-[#4F5D54] hover:border-[#144330]/35 hover:text-[#12291E]"
                        }`}
                      >
                        <span
                          className={`mt-0.5 font-mono text-[11px] font-semibold shrink-0 ${
                            active ? "text-[#144330]" : "text-[#7A877F]"
                          }`}
                        >
                          {item.code}
                        </span>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="text-sm font-semibold text-[#12291E]">
                            {item.label}
                          </p>
                          <p className="text-xs leading-snug text-[#4F5D54] line-clamp-2">
                            {item.title}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </nav>

                <figure className="lg:col-span-8 flex flex-col justify-between rounded-2xl border border-[#E2E1D7] bg-white p-4 sm:p-5 space-y-4 shadow-[0_18px_45px_-26px_rgba(18,41,30,0.22)]">
                  <figcaption className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E5DC] pb-3.5">
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-semibold text-[#12291E] truncate">
                        {activeShowcase.title}
                      </h3>
                      <p className="text-xs text-[#4F5D54] truncate">
                        {activeShowcase.caption}
                      </p>
                    </div>

                    <span className="flex items-center gap-2 shrink-0">
                      <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E1D7] bg-[#FAF9F3] px-3 py-1.5 text-xs font-medium text-[#4F5D54] hover:text-[#12291E]"
                      >
                        Dashboard
                      </Link>
                      <Link
                        href={activeShowcase.route}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#144330] px-3 py-1.5 text-xs font-medium text-[#FAF9F3] hover:bg-[#0E3424]"
                      >
                        Open {activeShowcase.label}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </span>
                  </figcaption>

                  <span className="relative block overflow-hidden rounded-xl border border-[#E6E5DC] bg-[#FAF9F3]">
                    <Image
                      src={activeShowcase.image}
                      alt={`CareerOS ${activeShowcase.label} screen showing ${activeShowcase.title}`}
                      width={1440}
                      height={900}
                      sizes="(max-width: 1280px) 100vw, 860px"
                      loading="lazy"
                      className="h-auto w-full object-cover"
                    />
                  </span>
                </figure>
              </div>
            </div>
          </section>

          {/* 5. Personal AI Career Agent Matrix */}
          <section className="border-t border-[#E6E5DC] bg-[#F5F4EC]">
            <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
              <motion.section
                {...FADE_UP}
                className="grid gap-10 lg:grid-cols-12 lg:items-center"
              >
                <article className="lg:col-span-6 space-y-6">
                  <div className="space-y-2">
                    <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#144330]">
                      03 · AI Career Companion
                    </p>
                    <h2 className="font-editorial text-3xl font-semibold tracking-tight text-[#12291E] sm:text-4xl">
                      Guidance anchored to real progress.
                    </h2>
                    <p className="text-sm leading-relaxed text-[#4F5D54]">
                      Plan realistic weeks, refine resume bullets, and practise
                      mock interviews backed by your live CareerOS record.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {AGENT_CAPABILITIES.map((cap) => {
                      const CapIcon = cap.icon;
                      return (
                        <SpotlightCard key={cap.title} className="p-4 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EDF4E6] text-[#144330]">
                              <CapIcon className="h-3.5 w-3.5" />
                            </span>
                            <h3 className="text-sm font-semibold text-[#12291E]">
                              {cap.title}
                            </h3>
                          </div>
                          <p className="text-xs leading-relaxed text-[#4F5D54]">
                            {cap.description}
                          </p>
                        </SpotlightCard>
                      );
                    })}
                  </div>

                  <div className="pt-1">
                    <Link
                      href="/agent"
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#144330] px-5 text-sm font-medium text-[#FAF9F3] transition-colors hover:bg-[#0E3424]"
                    >
                      <Bot className="h-4 w-4" />
                      Open AI Career Agent
                    </Link>
                  </div>
                </article>

                <figure className="lg:col-span-6 overflow-hidden rounded-2xl border border-[#E2E1D7] bg-white p-3.5 shadow-[0_18px_45px_-26px_rgba(18,41,30,0.22)]">
                  <span className="block overflow-hidden rounded-xl border border-[#E6E5DC] bg-[#FAF9F3]">
                    <Image
                      src="/screenshots/agent.png"
                      alt="CareerOS Personal AI Career Agent conversation and Next Best Action interface"
                      width={1440}
                      height={900}
                      sizes="(max-width: 1024px) 100vw, 640px"
                      loading="lazy"
                      className="h-auto w-full object-cover"
                    />
                  </span>
                </figure>
              </motion.section>
            </div>
          </section>

          {/* 6. Confusion to Clarity Structured Transformation Band */}
          <section
            id="about"
            className="border-t border-[#E6E5DC] bg-[#FAF9F3]"
          >
            <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 space-y-8">
              <motion.header {...FADE_UP} className="max-w-2xl space-y-2">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#B8522E]">
                  04 · Student Transformation
                </p>
                <h2 className="font-editorial text-3xl font-semibold tracking-tight text-[#12291E] sm:text-4xl">
                  From uncertainty to daily execution.
                </h2>
                <p className="text-sm text-[#4F5D54]">
                  Clear daily steps tied directly to measurable career readiness.
                </p>
              </motion.header>

              <motion.section
                {...FADE_UP}
                className="grid gap-4 lg:grid-cols-12 items-stretch"
              >
                <SpotlightCard className="lg:col-span-4 p-6 flex flex-col justify-between space-y-4">
                  <p className="font-mono text-xs uppercase tracking-wider text-[#B8522E]">
                    Starting Point
                  </p>
                  <p className="font-editorial text-xl font-medium leading-snug text-[#12291E]">
                    &ldquo;I don&apos;t know which career to choose or what to
                    learn next.&rdquo;
                  </p>
                  <p className="text-xs leading-relaxed text-[#4F5D54]">
                    Scattered resources, unclear skill targets, and half-built
                    projects.
                  </p>
                </SpotlightCard>

                <SpotlightCard className="lg:col-span-5 p-6 space-y-4">
                  <p className="font-mono text-xs uppercase tracking-wider text-[#144330]">
                    Inside CareerOS
                  </p>
                  <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#12291E]">
                    {JOURNEY_STEPS.map((step, i) => (
                      <li
                        key={step}
                        className="flex items-center gap-2.5 rounded-lg border border-[#E2E1D7] bg-[#FAF9F3] px-3 py-2.5 font-medium"
                      >
                        <span className="font-mono text-[#144330]">
                          0{i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </SpotlightCard>

                <div className="lg:col-span-3 rounded-2xl border border-[#144330] bg-gradient-to-br from-[#144330] to-[#1D553D] p-6 flex flex-col justify-between space-y-4 text-[#FAF9F3]">
                  <p className="font-mono text-xs uppercase tracking-wider text-[#C4DF8E]">
                    Verified Outcome
                  </p>
                  <p className="font-editorial text-xl font-medium leading-snug">
                    A clearer, measurable execution system.
                  </p>
                  <Link
                    href="/profile?tab=discovery"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C4DF8E] hover:underline"
                  >
                    Start discovery
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.section>
            </div>
          </section>

          {/* 7. Final Light Editorial Call to Action */}
          <section className="border-t border-[#E6E5DC] bg-[#EDF4E6]/55">
            <div className="mx-auto max-w-4xl px-5 py-20 text-center sm:px-8 sm:py-24 space-y-5">
              <motion.article {...FADE_UP} className="space-y-4">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#144330]">
                  Get Started
                </p>
                <h2 className="font-editorial text-3xl font-semibold tracking-tight text-[#12291E] sm:text-5xl">
                  Your next step starts here.
                </h2>
                <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#4F5D54] sm:text-base">
                  Sign in with Google to save your skill benchmarks, 90-day
                  roadmap, portfolio builds, and applications privately.
                </p>
                <p className="pt-2">
                  <Link
                    href={authenticatedEmail ? "/dashboard" : "/login?mode=signup"}
                    className="group candy-btn candy-btn-primary candy-btn-sweep inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-medium hover:-translate-y-0.5 active:scale-[0.97]"
                  >
                    {authenticatedEmail ? "Open Your Workspace" : "Continue with Google"}
                    <ArrowRight className="candy-icon-arrow h-4 w-4" aria-hidden="true" />
                  </Link>
                </p>
              </motion.article>
            </div>
          </section>
        </main>

        {/* 8. Light Botanical Footer */}
        <footer className="border-t border-[#E6E5DC] bg-[#F2F1E8]">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 space-y-8">
            <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
              <article className="space-y-2.5 max-w-sm">
                <p className="flex items-center gap-2">
                  <CareerOSLogo size={28} />
                  <span className="text-sm font-semibold text-[#12291E]">
                    CareerOS AI
                  </span>
                </p>
                <p className="text-xs leading-relaxed text-[#4F5D54]">
                  From Career Confusion to Career Clarity. Local-first student
                  career companion with optional Gemini AI.
                </p>
              </article>

              <nav
                aria-label="Footer navigation"
                className="grid grid-cols-2 gap-8 text-xs text-[#4F5D54] sm:grid-cols-3"
              >
                <section className="space-y-2">
                  <p className="font-semibold text-[#12291E]">Product</p>
                  <ul className="space-y-1.5">
                    <li>
                      <Link href="/dashboard" className="hover:text-[#12291E]">
                        Dashboard
                      </Link>
                    </li>
                    <li>
                      <Link href="/profile" className="hover:text-[#12291E]">
                        Profile &amp; Discovery
                      </Link>
                    </li>
                    <li>
                      <Link href="/skills" className="hover:text-[#12291E]">
                        Skill Gap Analysis
                      </Link>
                    </li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <p className="font-semibold text-[#12291E]">Workflow</p>
                  <ul className="space-y-1.5">
                    <li>
                      <Link href="/roadmap" className="hover:text-[#12291E]">
                        90-Day Roadmap
                      </Link>
                    </li>
                    <li>
                      <Link href="/learning" className="hover:text-[#12291E]">
                        Learning Hub
                      </Link>
                    </li>
                    <li>
                      <Link href="/projects" className="hover:text-[#12291E]">
                        Project Builder
                      </Link>
                    </li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <p className="font-semibold text-[#12291E]">Companion</p>
                  <ul className="space-y-1.5">
                    <li>
                      <Link href="/agent" className="hover:text-[#12291E]">
                        AI Career Agent
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/opportunities"
                        className="hover:text-[#12291E]"
                      >
                        Opportunities
                      </Link>
                    </li>
                  </ul>
                </section>
              </nav>
            </div>

            <div className="border-t border-[#E2E1D7] pt-6 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#5B675E]">
              <p>© 2026 CareerOS AI. All rights reserved.</p>
              <p>Local-first career workspace · Built with Next.js &amp; Gemini</p>
            </div>
          </div>
        </footer>
      </section>
    </MotionConfig>
  );
}
