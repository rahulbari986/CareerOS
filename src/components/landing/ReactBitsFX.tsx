"use client";

import React, { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { motion, useScroll, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Attaches buttery-smooth Lenis inertia scrolling on landing pages while
 * respecting `prefers-reduced-motion: reduce` and handling internal anchor links.
 */
export function LenisSmoothScroll() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    const onAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const id = anchor.getAttribute("href");
      if (!id || id.length <= 1) return;
      const el = document.querySelector(id);
      if (el instanceof HTMLElement) {
        event.preventDefault();
        lenis.scrollTo(el, { offset: -72 });
      }
    };

    document.addEventListener("click", onAnchorClick);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return null;
}

/**
 * Top laser hairline progress bar synchronized to document scroll via Framer Motion.
 */
export function ScrollProgressBeam() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-[#246B50] via-[#C8D98A] to-[#D77B58]"
      style={{ scaleX }}
    />
  );
}

/**
 * ReactBits-inspired cursor spotlight card styled for CareerOS's light editorial surface.
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = "rgba(20, 67, 48, 0.06)",
}: {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, opacity: 0 });

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      opacity: 1,
    });
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPos((p) => ({ ...p, opacity: 0 }))}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[#E2E1D7] bg-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_24px_-16px_rgba(18,41,30,0.12)] transition-all duration-200 hover:border-[#144330]/35 hover:shadow-[0_14px_30px_-14px_rgba(18,41,30,0.16)]",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.opacity,
          background: `radial-gradient(380px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/+-";

/**
 * ReactBits-inspired DecryptedText kinetic cipher reveal for futuristic telemetry labels.
 */
export function DecryptedText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let frame = 0;
    const totalFrames = 14;
    const interval = window.setInterval(() => {
      frame += 1;
      const resolvedCount = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " " || idx < resolvedCount) return ch;
          return SCRAMBLE_CHARS[(idx + frame * 3) % SCRAMBLE_CHARS.length] ?? ch;
        })
        .join("");
      setDisplay(next);
      if (frame >= totalFrames) {
        window.clearInterval(interval);
        setDisplay(text);
      }
    }, 32);

    return () => window.clearInterval(interval);
  }, [text]);

  return <span className={className}>{display}</span>;
}

/**
 * ReactBits-inspired metallic sweep text for high-craft futuristic hero highlights.
 */
export function ShinyText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <span className={cn("animate-shiny-text inline-block", className)}>{children}</span>;
}
