# CareerOS AI

**From Career Confusion to Career Clarity.**  
An AI-powered career companion built with Next.js App Router, TypeScript, Tailwind CSS, Recharts, Three.js, Zod, and the official Google GenAI SDK (`@google/genai`).

---

## 1. Problem Statement

Students frequently struggle with fragmented career tools — separate resume templates, generic course catalogs, disconnected project lists, and unverified opportunity boards — leaving them unsure which skills actually matter for their target role or what to do next each week.

## 2. Project Overview

**CareerOS AI** unifies the student career journey into one context-aware ecosystem without requiring mandatory login. Every module reads from and updates a shared student record assembled by `buildFullStudentContext()` so skill ratings, roadmap tasks, learning hours, project milestones, opportunities, and AI coaching remain synchronized.

### Core Student Journey

```
DISCOVER ──▶ ANALYSE ──▶ PLAN ──▶ LEARN ──▶ BUILD ──▶ APPLY
```

1. **Discover (`/profile`):** Capture education, subjects, interests, skills, projects, and run AI Career Assessment to compare 3 role recommendations.
2. **Analyse (`/skills`):** Benchmark existing abilities against target-role expectations on a 1–5 readiness scale using interactive radar and bar charts.
3. **Plan (`/roadmap`):** Work through an adaptive 90-day / 13-week execution plan across 3 monthly phases with workload rebalancing that preserves completed tasks.
4. **Learn (`/learning`):** Follow gap-aligned resources, log study duration and notes, and complete interactive Practice Studio drills.
5. **Build (`/projects`):** Generate scoped portfolio projects tied to missing skills, track milestones, and link completed builds directly to roadmap tasks and public repo/demo URLs.
6. **Apply (`/opportunities`, `/agent`):** Track user-supplied applications alongside clearly labelled `SAMPLE DATA` listings, score role fit, review resume bullets, run mock interviews, and confirm AI-proposed actions.

## 3. Main Features

- **Public Editorial Showcase (`/`):** Interactive 3D WebGL constellation (`HeroConstellation` with SVG/reduced-motion fallbacks) explaining the connected ecosystem.
- **Dashboard (`/dashboard`):** Derived career readiness score, skill vs. target telemetry, weekly focus tasks, active projects, and dynamic Next Best Action engine.
- **AI Career Agent (`/agent`):** Multi-turn coaching chat, Weekly Career Action Plan, honest Resume Review, and Mock Interview simulator with confirmation-gated record updates.
- **Zero-Login Demo & Live AI Modes:** Works immediately with preloaded student data (`Demo Mode`) or live Google Gemini synthesis (`Live AI Mode`).

## 4. Architecture Overview

- **Frontend & SSR/Routes:** Next.js App Router (`16.x`) with React (`19.x`), Tailwind CSS v4, Radix UI primitives, Lucide icons, dynamically split Recharts charts, and Three.js landing canvas.
- **Server-Side AI Integration:** Route handlers under `src/app/api/ai/*` run exclusively on the Node.js runtime using `@google/genai`, strict Zod schemas (`src/services/ai/schemas.ts`), `128 KB` payload caps and sliding-window rate limiting (`src/services/ai/requestGuard.ts`), XML input isolation (`src/services/ai/prompts.ts`), and sanitized automatic fallback responses (`src/services/ai/demoFallbacks.ts`).
- **State & Storage:** React Context (`src/hooks/useCareerOS.tsx`) synced to a repository abstraction (`StorageRepository`) currently backed by sanitized `localStorage` persistence (`src/services/storage/localStorageRepo.ts`).

## 5. Technology Stack

- **Framework:** Next.js App Router (`^16.5.0`), React (`^19.1.0`), TypeScript (`^5.8.3`, strict mode)
- **Styling & UI:** Tailwind CSS v4, Radix UI primitives, Lucide React icons, `next-themes`, Framer Motion
- **Data Visualization & 3D:** Recharts (`^2.15.3`), Three.js + `@react-three/fiber` + `@react-three/drei`
- **AI & Validation:** `@google/genai` (`^1.0.0`), Zod (`^4.x`)
- **Testing & Quality:** Vitest (`vitest`), ESLint (`eslint-config-next`), TypeScript (`tsc --noEmit`)

## 6. Application Screenshots

| Skill Gap Analysis | 90-Day Adaptive Roadmap |
|---|---|
| ![Skill Gap Analysis](public/screenshots/skills.png) | ![90-Day Roadmap](public/screenshots/roadmap.png) |

| Learning Hub & Practice Studio | Project Builder |
|---|---|
| ![Learning Hub](public/screenshots/learning.png) | ![Project Builder](public/screenshots/projects.png) |

| Opportunities & Application Tracker | AI Career Agent |
|---|---|
| ![Opportunities Tracker](public/screenshots/opportunities.png) | ![AI Career Agent](public/screenshots/agent.png) |

## 7. Local Installation

Requires **Node.js 22 LTS** (see `.nvmrc` and `package.json` `"engines": { "node": "22.x" }`).

```bash
git clone https://github.com/rahulbari986/CareerOS.git
cd CareerOS
npm install
```

## 8. Environment Variable Setup

Copy the placeholder template and configure server-side variables:

```bash
cp .env.example .env.local
```

| Variable | Scope | Description |
|---|---|---|
| `GEMINI_API_KEY` | **Server-only** (never prefix with `NEXT_PUBLIC_`) | Google AI Studio API key. Leave blank to run in Demo Mode. |
| `GEMINI_MODEL` | **Server-only** | Gemini model identifier (defaults to `gemini-3.5-flash-lite`). |
| `NEXT_PUBLIC_APP_NAME` | Public metadata | Optional display title (`CareerOS AI`). |

> **Security Note:** Never commit `.env.local` or expose `GEMINI_API_KEY` in client code, logs, or screenshots.

## 9. Development & Verification Commands

```bash
npm run dev        # Start development server
npm run typecheck  # Strict TypeScript check (tsc --noEmit)
npm run lint       # ESLint check
npm test           # Run Vitest unit & API integration suite
```

## 10. Production Build Instructions

```bash
npm run build      # Compile optimized production Next.js bundle
npm run start      # Serve production build locally
```

## 11. Vercel Deployment Instructions

1. Push the repository to a public GitHub repository (`main` branch).
2. Open the **Vercel Dashboard** → **Add New Project** → import `https://github.com/rahulbari986/CareerOS.git`.
3. Keep default settings:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `./`
   - **Install Command:** `npm install` (uses `package-lock.json`)
   - **Build Command:** `npm run build`
   - **Node.js Version:** `22.x` (auto-detected from `package.json` / `.nvmrc`)
4. In **Settings → Environment Variables** (Production & Preview as needed):
   - Add `GEMINI_API_KEY` *(Production secret — avoid exposing sensitive keys to untrusted preview PRs)*
   - Add `GEMINI_MODEL=gemini-3.5-flash-lite`
   - Add `NEXT_PUBLIC_APP_NAME=CareerOS AI`
5. Click **Deploy** and verify `/`, `/dashboard`, `/api/ai/status`, and the AI modules on the live `.vercel.app` URL.

## 12. Demo Mode vs. Live Gemini Integration

- **Demo Mode:** Activates automatically whenever `GEMINI_API_KEY` is unset/empty, or safely as a fallback if upstream Gemini quotas/network errors occur. Every Demo Mode response is explicitly badged and labelled so evaluators can explore the entire workflow without an API key while never mistaking sample data for live Gemini output.
- **Live Gemini Integration:** Activates when a valid server-side `GEMINI_API_KEY` is configured. Routes `/api/ai/{assess,skill-gap,roadmap,learning,practice,projects,opportunity-fit,chat,weekly-plan,resume}` send tailored context assembled by `buildFullStudentContext()` to `@google/genai`, enforce Zod output schemas (retrying structured roadmap generation once on validation mismatch), and return live personalized guidance.

## 13. Local Storage Limitations

- Persistence currently uses browser `localStorage` (`careeros_ai_state_v1`) behind `StorageRepository` (`src/services/storage/repository.ts`).
- Data is **scoped to the browser origin** (e.g., `localhost` data does not carry over to a deployed `.vercel.app` domain) and does not synchronize across devices or incognito sessions.
- Built-in **Reset Demo Data** restores the preloaded demo student at any time.

## 14. Known Limitations

- **Single-Browser Persistence:** Without authentication and a remote database (PostgreSQL / Firestore), saved progress remains local to the user's browser.
- **In-Memory Rate Limiting:** `checkAIRateLimit()` enforces per-IP sliding-window limits in memory per serverless Node.js instance; distributed multi-region throttling would require an external store (e.g., Upstash Redis).
- **Sample Opportunities Notice:** Preloaded sample opportunities are strictly labelled `SAMPLE DATA`; external live job-board scraping is intentionally omitted to avoid fabricated listings, eligibility, or deadlines.
