"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Briefcase,
  Compass,
  FolderKanban,
  GraduationCap,
  Map as MapIcon,
  Menu,
  X,
} from "lucide-react";
import { CareerOSLogo } from "@/components/shared/CareerOSLogo";

const HeroConstellation = dynamic(
  () => import("./HeroConstellation").then((m) => m.HeroConstellation),
  {
    ssr: false,
    loading: () => (
      <figure className="space-y-4">
        <span className="flex h-[320px] sm:h-[440px] lg:h-[510px] w-full items-center justify-center rounded-2xl border border-[#F7F6F2]/10 bg-[#121611]">
          <span className="text-xs tracking-wide text-[#9EA397]">
            Loading CareerOS Constellation…
          </span>
        </span>
        <span className="block h-7" />
      </figure>
    ),
  }
);

const WORKFLOW_STEPS = [
  {
    step: "01",
    name: "Discover",
    summary: "Understand your current skills and interests.",
    detail:
      "Capture your education, subjects, interests, and current skills to evaluate realistic career directions.",
    route: "/profile?tab=discovery",
    icon: Compass,
  },
  {
    step: "02",
    name: "Analyse",
    summary: "Identify the gap between your skills and target career.",
    detail:
      "Compare 1–5 proficiency ratings against role expectations across both technical and soft skills.",
    route: "/skills",
    icon: BarChart3,
  },
  {
    step: "03",
    name: "Plan",
    summary: "Build a personalised career roadmap.",
    detail:
      "Turn open skill gaps and weekly capacity into three adaptive monthly phases of concrete tasks.",
    route: "/roadmap",
    icon: MapIcon,
  },
  {
    step: "04",
    name: "Learn",
    summary: "Follow relevant learning resources.",
    detail:
      "Study curated or self-added resources, log study minutes and notes, and complete practical checks.",
    route: "/learning",
    icon: GraduationCap,
  },
  {
    step: "05",
    name: "Build",
    summary: "Create projects that demonstrate your abilities.",
    detail:
      "Scope practical builds aligned to missing skills, track milestones, and publish completed proof of work.",
    route: "/projects",
    icon: FolderKanban,
  },
  {
    step: "06",
    name: "Apply",
    summary: "Prepare for opportunities with better career readiness.",
    detail:
      "Check eligibility and skill fit, review resume bullets honestly, practise interviews, and track follow-ups.",
    route: "/opportunities",
    icon: Briefcase,
  },
];

interface ShowcaseItem {
  id: string;
  label: string;
  title: string;
  caption: string;
  image: string;
  route: string;
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: "skills",
    label: "Skill Gap Analysis",
    title: "Benchmark strengths and skill gaps on a 1–5 readiness scale",
    caption:
      "Interactive radar and comparison bars recalculate readiness live as you update skill proficiency ratings.",
    image: "/screenshots/skills.png",
    route: "/skills",
  },
  {
    id: "roadmap",
    label: "Career Roadmap",
    title: "Three structured monthly phases matched to weekly hours",
    caption:
      "Track daily execution tasks across 13 weeks, reschedule overdue work, and sync completed Learning Hub items.",
    image: "/screenshots/roadmap.png",
    route: "/roadmap",
  },
  {
    id: "learning",
    label: "Learning Hub",
    title: "Guided study, duration logging, and Practice Studio feedback",
    caption:
      "Close priority gaps with curated resources or search topics, take notes, and test understanding safely.",
    image: "/screenshots/learning.png",
    route: "/learning",
  },
  {
    id: "projects",
    label: "Project Builder",
    title: "Convert target stacks into milestone-tracked portfolio evidence",
    caption:
      "Generate scoped project architectures linked to roadmap tasks and showcase finished builds.",
    image: "/screenshots/projects.png",
    route: "/projects",
  },
  {
    id: "opportunities",
    label: "Opportunities",
    title: "Evaluate role fit and manage application follow-ups",
    caption:
      "Track user-provided opportunities alongside labelled sample listings with AI fit analysis.",
    image: "/screenshots/opportunities.png",
    route: "/opportunities",
  },
  {
    id: "agent",
    label: "AI Career Agent",
    title: "One context-aware companion across your entire career record",
    caption:
      "Surfaces your Next Best Action, proposes confirmation-gated updates, builds weekly plans, reviews resumes, and runs mock interviews.",
    image: "/screenshots/agent.png",
    route: "/agent",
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
      <section className="min-h-screen bg-[#0B0E0B] text-[#F4F3EE] selection:bg-[#246B50] selection:text-[#F4F3EE]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#246B50] focus:px-3.5 focus:py-2 focus:text-xs focus:font-medium focus:text-[#F7F6F2] focus:shadow-md"
        >
          Skip to main content
        </a>
        {/* 1. Minimal Professional Navigation */}
        <header className="sticky top-0 z-40 border-b border-[#F7F6F2]/8 bg-[#0B0E0B]/88 backdrop-blur-md">
          <nav
            aria-label="Primary site header"
            className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8"
          >
            <Link href="/" className="flex items-center gap-2.5">
              <CareerOSLogo size={32} />
              <span className="text-sm font-semibold tracking-tight text-[#F4F3EE]">
                CareerOS
              </span>
            </Link>

            <ul className="hidden md:flex items-center gap-8 text-sm text-[#9EA397]">
              <li>
                <a
                  href="#product"
                  className="transition-colors hover:text-[#F4F3EE]"
                >
                  Product
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  className="transition-colors hover:text-[#F4F3EE]"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  className="transition-colors hover:text-[#F4F3EE]"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  className="transition-colors hover:text-[#F4F3EE]"
                >
                  About
                </a>
              </li>
            </ul>

            <span className="hidden md:flex items-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#246B50] px-4 text-xs font-medium text-[#F4F3EE] transition-colors hover:bg-[#2C8060]"
              >
                Open CareerOS
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </span>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={
                mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#F7F6F2]/12 text-[#F4F3EE] md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </nav>

          {mobileMenuOpen && (
            <section className="border-t border-[#F7F6F2]/10 bg-[#0E120E] px-5 py-4 space-y-3 md:hidden">
              <nav
                aria-label="Mobile site navigation"
                className="flex flex-col gap-2.5 text-sm text-[#B6B9B0]"
              >
                <a
                  href="#product"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 hover:text-[#F4F3EE]"
                >
                  Product
                </a>
                <a
                  href="#how-it-works"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 hover:text-[#F4F3EE]"
                >
                  How It Works
                </a>
                <a
                  href="#features"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 hover:text-[#F4F3EE]"
                >
                  Features
                </a>
                <a
                  href="#about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 hover:text-[#F4F3EE]"
                >
                  About
                </a>
              </nav>
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#246B50] px-4 text-sm font-medium text-[#F4F3EE]"
              >
                Open CareerOS
                <ArrowRight className="h-4 w-4" />
              </Link>
            </section>
          )}
        </header>

        <main id="main-content" tabIndex={-1}>
          {/* 2. Hero Section */}
          <section className="mx-auto max-w-7xl px-5 pt-12 pb-16 sm:px-8 sm:pt-20 sm:pb-24">
            <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <article className="lg:col-span-6 space-y-6">
                <p className="inline-flex items-center gap-2 rounded-full border border-[#F7F6F2]/12 bg-[#141813] px-3.5 py-1.5 text-xs text-[#C8D98A]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C8D98A]" />
                  CareerOS · Student Career Operating System
                </p>

                <h1 className="text-4xl font-light tracking-[-0.03em] leading-[1.06] text-[#F4F3EE] sm:text-5xl lg:text-[4rem]">
                  Stop guessing your future.{" "}
                  <span className="text-[#C8D98A]">Start building it.</span>
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[#A6ABA0] sm:text-lg">
                  A clearer path from where you are to where you want to be.
                  Discover your strengths, close skill gaps, build real projects
                  and prepare for your next opportunity — with one AI career
                  companion.
                </p>

                <p className="flex flex-wrap items-center gap-3.5 pt-1">
                  <Link
                    href="/dashboard"
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#246B50] px-6 text-sm font-medium text-[#F4F3EE] transition-colors hover:bg-[#2C8060]"
                  >
                    Explore CareerOS
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <a
                    href="#how-it-works"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#F7F6F2]/15 bg-transparent px-6 text-sm font-medium text-[#F4F3EE] transition-colors hover:border-[#F7F6F2]/35 hover:bg-[#151914]"
                  >
                    See how it works
                  </a>
                </p>

                <p className="text-xs text-[#7D8277]">
                  Works out of the box in Demo Mode with optional Live Google
                  Gemini AI intelligence.
                </p>
              </article>

              <aside className="lg:col-span-6">
                <HeroConstellation />
              </aside>
            </section>
          </section>

          {/* 3. Product Workflow Section (Connected Progression) */}
          <section
            id="how-it-works"
            className="border-t border-[#F7F6F2]/8 bg-[#0E120E]"
          >
            <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 space-y-10">
              <motion.header {...FADE_UP} className="max-w-2xl space-y-3">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C8D98A]">
                  Product Workflow
                </p>
                <h2 className="text-3xl font-light tracking-[-0.025em] sm:text-4xl">
                  One connected journey. A clearer career path.
                </h2>
                <p className="text-sm leading-relaxed text-[#9EA397]">
                  Every CareerOS workspace reads and updates the same saved
                  student profile—eliminating disconnected checklists.
                </p>
              </motion.header>

              {/* Connected 6-Step Strip */}
              <motion.section {...FADE_UP} className="space-y-5">
                <nav
                  aria-label="CareerOS workflow stages"
                  className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
                >
                  {WORKFLOW_STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const active = idx === activeWorkflowIdx;
                    return (
                      <button
                        key={step.step}
                        type="button"
                        onClick={() => setActiveWorkflowIdx(idx)}
                        className={`flex flex-col items-start gap-2.5 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                          active
                            ? "border-[#C8D98A]/60 bg-[#246B50]/25 text-[#F4F3EE]"
                            : "border-[#F7F6F2]/10 bg-[#131712] text-[#9EA397] hover:border-[#F7F6F2]/25 hover:text-[#F4F3EE]"
                        }`}
                      >
                        <span className="flex w-full items-center justify-between">
                          <Icon
                            className={`h-4 w-4 ${active ? "text-[#C8D98A]" : "text-[#2E8563]"}`}
                          />
                          <span className="font-mono text-[11px] text-[#7D8277]">
                            {step.step}
                          </span>
                        </span>
                        <span className="text-sm font-medium text-[#F4F3EE]">
                          {step.name}
                        </span>
                        <span className="text-xs leading-snug text-[#9EA397]">
                          {step.summary}
                        </span>
                      </button>
                    );
                  })}
                </nav>

                {/* Active Stage Detail Bar */}
                <article className="flex flex-col gap-4 rounded-xl border border-[#F7F6F2]/12 bg-[#141813] p-5 sm:flex-row sm:items-center sm:justify-between">
                  <section className="space-y-1 max-w-2xl">
                    <p className="text-xs font-medium text-[#C8D98A]">
                      Step {activeWorkflow.step} · {activeWorkflow.name}
                    </p>
                    <p className="text-sm text-[#F4F3EE]">
                      {activeWorkflow.detail}
                    </p>
                  </section>
                  <Link
                    href={activeWorkflow.route}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#F7F6F2]/15 px-4 text-xs font-medium text-[#C8D98A] transition-colors hover:border-[#C8D98A]/60"
                  >
                    Open {activeWorkflow.name}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </article>
              </motion.section>
            </section>
          </section>

          {/* 4. Product Showcase (Real Application Screenshots) */}
          <section
            id="product"
            className="border-t border-[#F7F6F2]/8 bg-[#0B0E0B]"
          >
            <section
              id="features"
              className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 space-y-10"
            >
              <motion.header
                {...FADE_UP}
                className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
              >
                <article className="max-w-2xl space-y-3">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C8D98A]">
                    Product Showcase
                  </p>
                  <h2 className="text-3xl font-light tracking-[-0.025em] sm:text-4xl">
                    Everything you need to move forward.
                  </h2>
                  <p className="text-sm leading-relaxed text-[#9EA397]">
                    Inspect real screens from the CareerOS application. Explore
                    any module below or jump straight into the live{" "}
                    <Link
                      href="/dashboard"
                      className="text-[#C8D98A] underline-offset-4 hover:underline"
                    >
                      Dashboard overview
                    </Link>
                    .
                  </p>
                </article>

                <nav
                  className="flex flex-wrap gap-2"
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
                        className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? "border-[#2E8563] bg-[#246B50] text-[#F4F3EE]"
                            : "border-[#F7F6F2]/12 bg-[#141813] text-[#9EA397] hover:text-[#F4F3EE]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </motion.header>

              <figure className="rounded-2xl border border-[#F7F6F2]/12 bg-[#141813] p-3 sm:p-5 space-y-4">
                <figcaption className="flex flex-wrap items-center justify-between gap-3 px-1">
                  <article className="space-y-1">
                    <h3 className="text-base font-medium text-[#F4F3EE]">
                      {activeShowcase.title}
                    </h3>
                    <p className="text-xs text-[#9EA397]">
                      {activeShowcase.caption}
                    </p>
                  </article>
                  <span className="flex items-center gap-2">
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#F7F6F2]/12 px-3 py-1.5 text-xs text-[#9EA397] transition-colors hover:text-[#F4F3EE]"
                    >
                      Dashboard
                    </Link>
                    <Link
                      href={activeShowcase.route}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#F7F6F2]/15 px-3 py-1.5 text-xs font-medium text-[#C8D98A] transition-colors hover:border-[#C8D98A]/50"
                    >
                      Open {activeShowcase.label}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </span>
                </figcaption>

                <span className="relative block overflow-hidden rounded-xl border border-[#F7F6F2]/10 bg-[#F7F6F2]">
                  <Image
                    src={activeShowcase.image}
                    alt={`CareerOS ${activeShowcase.label} screen showing ${activeShowcase.title}`}
                    width={1440}
                    height={900}
                    sizes="(max-width: 1280px) 100vw, 1200px"
                    loading="lazy"
                    className="h-auto w-full object-cover"
                  />
                </span>
              </figure>
            </section>
          </section>

          {/* 5. Personal AI Career Agent Section */}
          <section className="border-t border-[#F7F6F2]/8 bg-[#0E120E]">
            <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
              <motion.section
                {...FADE_UP}
                className="grid gap-10 lg:grid-cols-12 lg:items-center"
              >
                <article className="lg:col-span-5 space-y-5">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C8D98A]">
                    Personal AI Career Agent
                  </p>
                  <h2 className="text-3xl font-light tracking-[-0.025em] sm:text-4xl">
                    Your career journey, with an AI companion.
                  </h2>
                  <p className="text-sm leading-relaxed text-[#9EA397]">
                    Get personalised guidance, plan your week, improve your
                    resume and practise interviews — all with context from your
                    career journey.
                  </p>

                  <ul className="space-y-2.5 text-sm text-[#D7D8D1]">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#C8D98A] shrink-0" />
                      <span>
                        <strong>Career guidance &amp; Next Best Action:</strong>{" "}
                        reads live skills, roadmap progress, learning time, and
                        saved projects.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#2E8563] shrink-0" />
                      <span>
                        <strong>Weekly planning:</strong> generates 3–5 actions
                        sized to your study budget before adding to your roadmap.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#D77B58] shrink-0" />
                      <span>
                        <strong>Resume review &amp; mock interviews:</strong>{" "}
                        rewrites bullets honestly without inventing metrics, plus
                        timed practice scoring.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#9EA397] shrink-0" />
                      <span>
                        <strong>Confirmation-based actions:</strong> proposed
                        edits require approval; supports both Demo Mode and Live
                        Gemini AI.
                      </span>
                    </li>
                  </ul>

                  <p className="pt-2">
                    <Link
                      href="/agent"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#246B50] px-5 text-sm font-medium text-[#F4F3EE] transition-colors hover:bg-[#2C8060]"
                    >
                      <Bot className="h-4 w-4" />
                      Open AI Career Agent
                    </Link>
                  </p>
                </article>

                <figure className="lg:col-span-7 overflow-hidden rounded-2xl border border-[#F7F6F2]/12 bg-[#141813] p-3">
                  <span className="block overflow-hidden rounded-xl border border-[#F7F6F2]/10 bg-[#F7F6F2]">
                    <Image
                      src="/screenshots/agent.png"
                      alt="CareerOS Personal AI Career Agent conversation and Next Best Action interface"
                      width={1440}
                      height={900}
                      sizes="(max-width: 1024px) 100vw, 720px"
                      loading="lazy"
                      className="h-auto w-full object-cover"
                    />
                  </span>
                </figure>
              </motion.section>
            </section>
          </section>

          {/* 6. Student Journey (From Confusion to Clarity) */}
          <section
            id="about"
            className="border-t border-[#F7F6F2]/8 bg-[#0B0E0B]"
          >
            <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 space-y-10">
              <motion.header {...FADE_UP} className="max-w-2xl space-y-3">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#D77B58]">
                  Student Journey
                </p>
                <h2 className="text-3xl font-light tracking-[-0.025em] sm:text-4xl">
                  From uncertainty to daily execution.
                </h2>
                <p className="text-sm leading-relaxed text-[#9EA397]">
                  CareerOS structures preparation step by step without unrealistic
                  guarantees—helping you see what matters next and track real work.
                </p>
              </motion.header>

              <motion.section
                {...FADE_UP}
                className="grid gap-4 lg:grid-cols-12 items-stretch"
              >
                <article className="lg:col-span-4 rounded-xl border border-[#F7F6F2]/10 bg-[#121611] p-6 flex flex-col justify-between space-y-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#D77B58]">
                    Starting Point
                  </p>
                  <p className="text-xl font-light leading-snug text-[#F4F3EE]">
                    &ldquo;I don&apos;t know which career to choose or what to learn next.&rdquo;
                  </p>
                  <p className="text-xs text-[#9EA397]">
                    Scattered tutorials, unclear skill benchmarks, and half-built projects.
                  </p>
                </article>

                <article className="lg:col-span-5 rounded-xl border border-[#F7F6F2]/10 bg-[#141813] p-6 space-y-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#C8D98A]">
                    Inside CareerOS
                  </p>
                  <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#E4E3DD]">
                    {JOURNEY_STEPS.map((step, i) => (
                      <li
                        key={step}
                        className="flex items-center gap-2 rounded-lg border border-[#F7F6F2]/8 bg-[#0E120E] px-3 py-2.5"
                      >
                        <span className="font-mono text-[#C8D98A]">
                          0{i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </article>

                <article className="lg:col-span-3 rounded-xl border border-[#2E8563]/45 bg-[#121C16] p-6 flex flex-col justify-between space-y-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#C8D98A]">
                    Outcome
                  </p>
                  <p className="text-xl font-light leading-snug text-[#F4F3EE]">
                    A clearer, actionable career plan.
                  </p>
                  <Link
                    href="/profile?tab=discovery"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#C8D98A] hover:underline"
                  >
                    Start discovery
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </article>
              </motion.section>
            </section>
          </section>

          {/* 7. Final Call to Action */}
          <section className="border-t border-[#F7F6F2]/8 bg-[#0E120E]">
            <section className="mx-auto max-w-4xl px-5 py-24 text-center sm:px-8 sm:py-28 space-y-6">
              <motion.article {...FADE_UP} className="space-y-5">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C8D98A]">
                  Get Started
                </p>
                <h2 className="text-3xl font-light tracking-[-0.03em] sm:text-5xl">
                  Your next step starts here.
                </h2>
                <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#9EA397] sm:text-base">
                  Build clarity around your career. Turn your goals into a plan
                  and your plan into progress.
                </p>
                <p className="pt-2">
                  <Link
                    href="/dashboard"
                    className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#246B50] px-7 text-sm font-medium text-[#F4F3EE] transition-colors hover:bg-[#2C8060]"
                  >
                    Start with CareerOS
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </p>
              </motion.article>
            </section>
          </section>
        </main>

        {/* 8. Footer */}
        <footer className="border-t border-[#F7F6F2]/10 bg-[#080A08]">
          <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 space-y-8">
            <section className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
              <article className="space-y-2.5 max-w-sm">
                <p className="flex items-center gap-2">
                  <CareerOSLogo size={28} />
                  <span className="text-sm font-semibold text-[#F4F3EE]">
                    CareerOS AI
                  </span>
                </p>
                <p className="text-xs leading-relaxed text-[#7D8277]">
                  From Career Confusion to Career Clarity. Personalised student
                  career companion with local-first storage and optional Gemini
                  AI integration.
                </p>
              </article>

              <nav
                aria-label="Footer navigation"
                className="grid grid-cols-2 gap-8 text-xs text-[#9EA397] sm:grid-cols-3"
              >
                <section className="space-y-2">
                  <p className="font-semibold text-[#F4F3EE]">Product</p>
                  <ul className="space-y-1.5">
                    <li>
                      <Link href="/dashboard" className="hover:text-[#F4F3EE]">
                        Dashboard
                      </Link>
                    </li>
                    <li>
                      <Link href="/profile" className="hover:text-[#F4F3EE]">
                        Profile &amp; Discovery
                      </Link>
                    </li>
                    <li>
                      <Link href="/skills" className="hover:text-[#F4F3EE]">
                        Skill Gap Analysis
                      </Link>
                    </li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <p className="font-semibold text-[#F4F3EE]">Workflow</p>
                  <ul className="space-y-1.5">
                    <li>
                      <Link href="/roadmap" className="hover:text-[#F4F3EE]">
                        90-Day Roadmap
                      </Link>
                    </li>
                    <li>
                      <Link href="/learning" className="hover:text-[#F4F3EE]">
                        Learning Hub
                      </Link>
                    </li>
                    <li>
                      <Link href="/projects" className="hover:text-[#F4F3EE]">
                        Project Builder
                      </Link>
                    </li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <p className="font-semibold text-[#F4F3EE]">Companion</p>
                  <ul className="space-y-1.5">
                    <li>
                      <Link href="/agent" className="hover:text-[#F4F3EE]">
                        AI Career Agent
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/opportunities"
                        className="hover:text-[#F4F3EE]"
                      >
                        Opportunities
                      </Link>
                    </li>
                  </ul>
                </section>
              </nav>
            </section>

            <section className="border-t border-[#F7F6F2]/8 pt-6 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#7D8277]">
              <p>© 2026 CareerOS AI. All rights reserved.</p>
              <p>Demo Mode ready out of the box · Local browser persistence</p>
            </section>
          </section>
        </footer>
      </section>
    </MotionConfig>
  );
}
