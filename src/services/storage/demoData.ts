import type { CareerOSState } from "@/types/career";
import {
  computeSkillReadinessScore,
  computeSkillStatus,
  levelToRating,
} from "@/utils/metrics";

export function createDemoState(): CareerOSState {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  const rawSkillItems = [
    {
      skill: "TypeScript & React",
      category: "technical" as const,
      currentLevel: 80,
      requiredLevel: 85,
      priority: "medium" as const,
      reasonForImportance:
        "Core frontend & type-safety foundation required for shipping reliable AI SaaS interfaces.",
      recommendedLearningAction:
        "Practice React Server Components and strict TypeScript generics in a multi-route Next.js app.",
      resources: [
        {
          title: "React Server Components & App Router Patterns",
          type: "Docs" as const,
          url: "https://nextjs.org/docs/app",
          duration: "2h",
        },
      ],
    },
    {
      skill: "Next.js Full-Stack APIs",
      category: "technical" as const,
      currentLevel: 72,
      requiredLevel: 80,
      priority: "medium" as const,
      reasonForImportance:
        "Server-side route handlers keep Gemini API keys secure and validate payloads before LLM calls.",
      recommendedLearningAction:
        "Build typed Route Handlers with Zod request validation and graceful fallback handling.",
      resources: [
        {
          title: "Next.js Route Handlers & Validation Guide",
          type: "Docs" as const,
          url: "https://nextjs.org/docs/app/building-your-application/routing/route-handlers",
          duration: "1.5h",
        },
      ],
    },
    {
      skill: "LLM Integration & Prompt Engineering",
      category: "technical" as const,
      currentLevel: 58,
      requiredLevel: 85,
      priority: "high" as const,
      reasonForImportance:
        "Differentiates an AI Full-Stack Engineer: turning raw LLM outputs into deterministic, schema-validated UX.",
      recommendedLearningAction:
        "Implement structured JSON outputs with responseSchema and build a 10-case prompt eval check.",
      resources: [
        {
          title: "Google Gemini API Structured Outputs",
          type: "Docs" as const,
          url: "https://ai.google.dev/gemini-api/docs/structured-output",
          duration: "2h",
        },
        {
          title: "Prompt Engineering Interactive Guide",
          type: "Course" as const,
          url: "https://www.promptingguide.ai/",
          duration: "3h",
        },
      ],
    },
    {
      skill: "System Design & Cloud Run",
      category: "technical" as const,
      currentLevel: 40,
      requiredLevel: 75,
      priority: "high" as const,
      reasonForImportance:
        "Bridges your prototype projects like CampusPulse into scalable, containerized cloud deployments.",
      recommendedLearningAction:
        "Containerize a Next.js standalone build with a multi-stage Dockerfile and deploy to Cloud Run.",
      resources: [
        {
          title: "Google Cloud Run Container Quickstart",
          type: "Docs" as const,
          url: "https://cloud.google.com/run/docs/quickstarts",
          duration: "1.5h",
        },
      ],
    },
    {
      skill: "SQL & Vector Retrieval",
      category: "technical" as const,
      currentLevel: 50,
      requiredLevel: 75,
      priority: "high" as const,
      reasonForImportance:
        "Essential for grounding AI answers in real user documents and persisting structured application state.",
      recommendedLearningAction:
        "Design a repository abstraction and index chunked technical specs using pgvector similarity search.",
      resources: [
        {
          title: "PostgreSQL & pgvector Indexing Basics",
          type: "Practice" as const,
          url: "https://www.postgresql.org/docs/",
          duration: "2.5h",
        },
      ],
    },
    {
      skill: "Automated Testing (Vitest/Playwright)",
      category: "technical" as const,
      currentLevel: 35,
      requiredLevel: 70,
      priority: "medium" as const,
      reasonForImportance:
        "Ensures prompt or UI iterations do not break core user workflows before shipping.",
      recommendedLearningAction:
        "Write Playwright end-to-end smoke tests covering form validation, API fallbacks, and persistence.",
      resources: [
        {
          title: "Playwright End-to-End Testing Guide",
          type: "Docs" as const,
          url: "https://playwright.dev/docs/intro",
          duration: "2h",
        },
      ],
    },
    {
      skill: "Technical Communication",
      category: "soft" as const,
      currentLevel: 78,
      requiredLevel: 75,
      priority: "low" as const,
      reasonForImportance:
        "Strong communication already shines through your Campus Web Lead work; keep documenting architecture trade-offs.",
      recommendedLearningAction:
        "Publish a concise architecture decision record (ADR) in your flagship GitHub repository.",
      resources: [
        {
          title: "Writing Crisp Architecture RFCs",
          type: "Course" as const,
          url: "https://refactoringenglish.com/",
          duration: "1h",
        },
      ],
    },
    {
      skill: "Product Thinking & UX Empathy",
      category: "soft" as const,
      currentLevel: 76,
      requiredLevel: 75,
      priority: "low" as const,
      reasonForImportance:
        "Helps frame AI capabilities around concrete student and user pain points rather than raw demos.",
      recommendedLearningAction:
        "Run 3 short usability reviews on your portfolio projects and capture measurable improvements.",
      resources: [
        {
          title: "Laws of UX Practical Reference",
          type: "Docs" as const,
          url: "https://lawsofux.com/",
          duration: "45m",
        },
      ],
    },
  ];

  const skillItems = rawSkillItems.map((item) => {
    const currentRating = levelToRating(item.currentLevel);
    const requiredRating = levelToRating(item.requiredLevel);
    return {
      ...item,
      currentRating,
      requiredRating,
      gapScore: Math.max(0, requiredRating - currentRating),
      status: computeSkillStatus(item.currentLevel, item.requiredLevel),
    };
  });

  return {
    profile: {
      id: "demo-student-aarav",
      name: "Aarav Mehta",
      educationLevel: "Undergraduate",
      degree: "B.Tech",
      branch: "Computer Science & Engineering",
      academicYear: "3rd Year (Semester 6)",
      subjects: [
        "Data Structures & Algorithms",
        "Database Management Systems",
        "Operating Systems",
        "Machine Learning Foundations",
      ],
      interests: [
        "AI Developer Tools",
        "Full-Stack Web Apps",
        "Cloud Architecture",
        "Product Engineering",
      ],
      technicalSkills: [
        { name: "TypeScript & React", proficiency: 80, category: "technical" },
        { name: "Next.js Full-Stack APIs", proficiency: 72, category: "technical" },
        { name: "Python", proficiency: 74, category: "technical" },
        { name: "LLM Integration & Prompt Engineering", proficiency: 58, category: "technical" },
        { name: "SQL & Vector Retrieval", proficiency: 50, category: "technical" },
        { name: "System Design & Cloud Run", proficiency: 40, category: "technical" },
        { name: "Automated Testing (Vitest/Playwright)", proficiency: 35, category: "technical" },
      ],
      softSkills: [
        { name: "Technical Communication", proficiency: 78, category: "soft" },
        { name: "Product Thinking & UX Empathy", proficiency: 76, category: "soft" },
        { name: "Team Collaboration", proficiency: 82, category: "soft" },
      ],
      experience: [
        "Campus Web Team Lead — built event registration portal for 1,200+ students",
        "Open-Source Contributor — fixed accessibility and routing bugs in React UI library",
      ],
      projectsSummary: [
        "CampusPulse — real-time study room occupancy dashboard (React + Firebase)",
        "NoteSynth — lecture PDF summarizer prototype in Python",
      ],
      preferredDomains: ["AI Engineering", "Full-Stack SaaS", "Developer Platforms"],
      careerGoal: "AI Full-Stack Engineer",
      updatedAt: now,
    },
    assessment: {
      completedAt: now,
      selectedCareerId: "ai-fullstack-engineer",
      mode: "demo",
      recommendations: [
        {
          id: "ai-fullstack-engineer",
          title: "AI Full-Stack Engineer",
          matchScore: 92,
          explanation:
            "Combines your strong TypeScript/React foundation with your Python and AI tool-building interests, letting you ship end-to-end intelligent products quickly.",
          requiredSkills: [
            "TypeScript & React",
            "Next.js Full-Stack APIs",
            "LLM Integration & Prompt Engineering",
            "SQL & Vector Retrieval",
            "System Design & Cloud Run",
          ],
          estimatedTimeline: "3 months to internship/junior readiness",
          learningPathSummary: [
            "Master structured LLM outputs and streaming APIs",
            "Build hybrid SQL + vector retrieval backends",
            "Deploy containerized Next.js apps with E2E tests on Cloud Run",
          ],
        },
        {
          id: "applied-ml-engineer",
          title: "Applied ML Engineer",
          matchScore: 81,
          explanation:
            "Leverages your Python and ML coursework while leaning deeper into model evaluation, RAG pipelines, and inference optimization.",
          requiredSkills: [
            "Python",
            "PyTorch / Scikit-Learn",
            "Evaluation Harnesses",
            "Vector Databases",
            "Model Serving APIs",
          ],
          estimatedTimeline: "4-5 months",
          learningPathSummary: [
            "Strengthen ML evaluation metrics & dataset curation",
            "Build FastAPI inference microservices",
            "Benchmark latency & retrieval quality",
          ],
        },
        {
          id: "cloud-platform-engineer",
          title: "Cloud & Platform Engineer",
          matchScore: 74,
          explanation:
            "Fits your OS/DBMS background and interest in scalable architecture if you want to focus on containers, CI/CD, and observability.",
          requiredSkills: [
            "Docker & Containers",
            "Cloud Run / Kubernetes",
            "CI/CD Pipelines",
            "Terraform / IaC",
            "Monitoring & Security",
          ],
          estimatedTimeline: "4-6 months",
          learningPathSummary: [
            "Containerize multi-service workloads cleanly",
            "Automate CI/CD builds and preview deployments",
            "Configure structured logging and SLO alerts",
          ],
        },
      ],
    },
    skillGap: {
      targetCareer: "AI Full-Stack Engineer",
      readinessScore: computeSkillReadinessScore(skillItems),
      summary:
        "Strong React/Next.js and communication baseline; highest leverage comes from System Design & Cloud Run, LLM structured outputs, and SQL/vector retrieval.",
      items: skillItems,
      generatedAt: now,
      mode: "demo",
    },
    roadmap: {
      targetCareer: "AI Full-Stack Engineer",
      startDate: today,
      targetEndDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
      currentWeekNumber: 2,
      weeklyHoursBudget: 9,
      generatedAt: now,
      mode: "demo",
      phases: [
        {
          monthNumber: 1,
          title: "Month 1 — Foundation",
          objective:
            "Close high-priority gaps in LLM structured outputs, Next.js API validation, and cloud container basics.",
          weeks: [
            {
              weekNumber: 1,
              dateRange: "Days 1–7",
              milestoneTitle: "Structured Gemini APIs & Zod Contracts",
              focusArea: "LLM Integration & Prompt Engineering",
              objective:
                "Build reliable server-side AI endpoints with strict Zod input/output schemas and zero leaked keys.",
              skillsCovered: [
                "LLM Integration & Prompt Engineering",
                "Next.js Full-Stack APIs",
              ],
              expectedOutcome:
                "Working typed AI endpoint returning validated JSON and graceful demo fallbacks.",
              estimatedHours: 7,
              completionCriteria:
                "All 3 Week 1 tasks completed with schema validation verified via HTTP test.",
              tasks: [
                {
                  id: "m1-w1-t1",
                  title: "Build typed Gemini JSON route handler",
                  description:
                    "Implement a server-side Next.js route using @google/genai with Zod input validation and structured JSON schema output.",
                  category: "Practice",
                  estimatedMinutes: 60,
                  priority: "high",
                  relatedSkill: "LLM Integration & Prompt Engineering",
                  resourceTitle: "Gemini Structured Output Docs",
                  resourceUrl: "https://ai.google.dev/gemini-api/docs/structured-output",
                  exerciseOrResource:
                    "Practice creating a strict JSON responseSchema and verifying invalid requests return 400.",
                  completed: true,
                  completedAt: now,
                },
                {
                  id: "m1-w1-t2",
                  title: "Design graceful AI schema fallback pattern",
                  description:
                    "Separate prompt templates from UI components and add deterministic fallback responses when API keys are absent.",
                  category: "Learning",
                  estimatedMinutes: 45,
                  priority: "medium",
                  relatedSkill: "Next.js Full-Stack APIs",
                  resourceTitle: "Next.js Route Handlers Guide",
                  resourceUrl: "https://nextjs.org/docs/app/building-your-application/routing/route-handlers",
                  exerciseOrResource:
                    "Refactor prompt builders into a server-only module outside React components.",
                  completed: true,
                  completedAt: now,
                },
                {
                  id: "m1-w1-t3",
                  title: "Add loading skeletons & error recovery states",
                  description:
                    "Create clear loading skeletons, retry triggers, and input sanitization for AI forms.",
                  category: "Practice",
                  estimatedMinutes: 50,
                  priority: "high",
                  relatedSkill: "TypeScript & React",
                  resourceTitle: "React Error Boundaries & Suspense",
                  exerciseOrResource:
                    "Simulate an API timeout and confirm user-friendly fallback UI renders.",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 2,
              dateRange: "Days 8–14",
              milestoneTitle: "Context Injection & Prompt Evaluation",
              focusArea: "LLM Integration & Prompt Engineering",
              objective:
                "Feed live student/user state into prompts and measure output quality systematically.",
              skillsCovered: ["LLM Integration & Prompt Engineering"],
              expectedOutcome:
                "A reusable context builder and 10-case prompt evaluation checklist.",
              estimatedHours: 8,
              completionCriteria:
                "Evaluation checklist run against 10 edge-case prompts with 0 schema failures.",
              tasks: [
                {
                  id: "m1-w2-t1",
                  title: "Write context-aware system prompts",
                  description:
                    "Inject live user profile, skill gaps, and progress metrics into modular prompt builders.",
                  category: "Practice",
                  estimatedMinutes: 55,
                  priority: "high",
                  relatedSkill: "LLM Integration & Prompt Engineering",
                  resourceTitle: "Prompting Guide — Context & Grounding",
                  exerciseOrResource:
                    "Compare generic vs. profile-injected responses across 3 test personas.",
                  completed: false,
                },
                {
                  id: "m1-w2-t2",
                  title: "Create a 10-case prompt evaluation checklist",
                  description:
                    "Test edge cases like missing skills, career goal switches, and hallucination guardrails.",
                  category: "Assessment",
                  estimatedMinutes: 60,
                  priority: "high",
                  relatedSkill: "LLM Integration & Prompt Engineering",
                  resourceTitle: "Google AI Studio Evaluation Tips",
                  exerciseOrResource:
                    "Document pass/fail criteria for JSON fidelity and non-fabrication.",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 3,
              dateRange: "Days 15–21",
              milestoneTitle: "SQL Modeling & Repository Abstraction",
              focusArea: "SQL & Vector Retrieval",
              objective:
                "Strengthen relational data modeling and prepare clean persistence interfaces.",
              skillsCovered: ["SQL & Vector Retrieval"],
              expectedOutcome:
                "Normalized schema & repository contract ready for Postgres/Firestore.",
              estimatedHours: 8,
              completionCriteria:
                "Schema documented and repository CRUD round-trip verified.",
              tasks: [
                {
                  id: "m1-w3-t1",
                  title: "Design repository interface for Firestore/SQL migration",
                  description:
                    "Keep storage behind clean async interfaces so localStorage can be swapped for cloud persistence.",
                  category: "Learning",
                  estimatedMinutes: 55,
                  priority: "high",
                  relatedSkill: "SQL & Vector Retrieval",
                  resourceTitle: "Repository Pattern in TypeScript",
                  exerciseOrResource:
                    "Map StudentProfile, SkillGap, and Roadmap entities to clean async CRUD methods.",
                  completed: true,
                  completedAt: now,
                },
                {
                  id: "m1-w3-t2",
                  title: "Practice SQL joins, indexing & query plans",
                  description:
                    "Write 8 analytical SQL queries covering user progress, skill gaps, and activity streaks.",
                  category: "Practice",
                  estimatedMinutes: 65,
                  priority: "medium",
                  relatedSkill: "SQL & Vector Retrieval",
                  resourceTitle: "PostgreSQL Indexing & EXPLAIN Guide",
                  exerciseOrResource:
                    "Benchmark indexed vs unindexed lookups on a sample 10k-row table.",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 4,
              dateRange: "Days 22–28",
              milestoneTitle: "Docker & Cloud Run Fundamentals",
              focusArea: "System Design & Cloud Run",
              objective:
                "Learn container packaging and stateless request design for Cloud Run.",
              skillsCovered: ["System Design & Cloud Run"],
              expectedOutcome:
                "Working multi-stage Dockerfile building a Next.js standalone image.",
              estimatedHours: 8,
              completionCriteria:
                "Container image builds cleanly and serves /api/ai/status on port 8080.",
              tasks: [
                {
                  id: "m1-w4-t1",
                  title: "Write a multi-stage Dockerfile for Next.js",
                  description:
                    "Separate dependency install, build, and minimal Node 22 LTS runtime stages.",
                  category: "Practice",
                  estimatedMinutes: 60,
                  priority: "high",
                  relatedSkill: "System Design & Cloud Run",
                  resourceTitle: "Docker Multi-Stage Build Guide",
                  exerciseOrResource:
                    "Inspect image layers and keep production image lean without devDependencies.",
                  completed: false,
                },
                {
                  id: "m1-w4-t2",
                  title: "Review stateless scaling & secret env management",
                  description:
                    "Audit server routes to ensure zero secrets leak into client bundles.",
                  category: "Assessment",
                  estimatedMinutes: 45,
                  priority: "high",
                  relatedSkill: "System Design & Cloud Run",
                  resourceTitle: "Google Cloud Run Environment & Secrets",
                  exerciseOrResource:
                    "Verify `.env.example` contains placeholders only and `.env.local` is gitignored.",
                  completed: false,
                },
              ],
            },
          ],
        },
        {
          monthNumber: 2,
          title: "Month 2 — Practical Application",
          objective:
            "Apply skills through DocuMind RAG engineering, vector retrieval, and automated Playwright testing.",
          weeks: [
            {
              weekNumber: 5,
              dateRange: "Days 29–35",
              milestoneTitle: "DocuMind Ingestion & Chunking Pipeline",
              focusArea: "SQL & Vector Retrieval",
              objective:
                "Build document parsing and section-aware chunking for your saved DocuMind project.",
              skillsCovered: ["SQL & Vector Retrieval", "Next.js Full-Stack APIs"],
              expectedOutcome:
                "Markdown/PDF ingestion pipeline storing titled chunks with section metadata.",
              estimatedHours: 9,
              completionCriteria:
                "5 sample RFCs chunked cleanly with preserved heading hierarchy.",
              tasks: [
                {
                  id: "m2-w5-t1",
                  title: "Build markdown & spec chunker for DocuMind",
                  description:
                    "Split technical specs by headings with overlapping context windows.",
                  category: "Project",
                  estimatedMinutes: 75,
                  priority: "high",
                  relatedSkill: "SQL & Vector Retrieval",
                  relatedProjectId: "proj-documind-rag",
                  resourceTitle: "DocuMind Project Blueprint",
                  exerciseOrResource:
                    "Write unit tests verifying heading metadata stays attached to every chunk.",
                  completed: false,
                },
                {
                  id: "m2-w5-t2",
                  title: "Implement semantic embedding similarity search",
                  description:
                    "Generate embeddings and rank top-k relevant chunks for a technical question.",
                  category: "Practice",
                  estimatedMinutes: 70,
                  priority: "high",
                  relatedSkill: "SQL & Vector Retrieval",
                  relatedProjectId: "proj-documind-rag",
                  resourceTitle: "Gemini Embeddings & pgvector Guide",
                  exerciseOrResource:
                    "Compare cosine similarity top-5 retrieval against keyword baseline.",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 6,
              dateRange: "Days 36–42",
              milestoneTitle: "Grounded Citation Synthesis in DocuMind",
              focusArea: "LLM Integration & Prompt Engineering",
              objective:
                "Connect retrieved chunks to structured Gemini answers with verifiable citations.",
              skillsCovered: [
                "LLM Integration & Prompt Engineering",
                "TypeScript & React",
              ],
              expectedOutcome:
                "DocuMind answers cite exact paragraph IDs with clickable source preview.",
              estimatedHours: 9,
              completionCriteria:
                "Zero uncited claims across 10 test questions.",
              tasks: [
                {
                  id: "m2-w6-t1",
                  title: "Implement cited Q&A endpoint in DocuMind",
                  description:
                    "Return structured answer + citation chunk IDs validated with Zod.",
                  category: "Project",
                  estimatedMinutes: 80,
                  priority: "high",
                  relatedSkill: "LLM Integration & Prompt Engineering",
                  relatedProjectId: "proj-documind-rag",
                  resourceTitle: "Gemini Grounding & Citations Pattern",
                  exerciseOrResource:
                    "Handle 'insufficient evidence in docs' gracefully without guessing.",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 7,
              dateRange: "Days 43–49",
              milestoneTitle: "End-to-End Automated Verification",
              focusArea: "Automated Testing (Vitest/Playwright)",
              objective:
                "Build automated unit and browser tests for critical user journeys.",
              skillsCovered: ["Automated Testing (Vitest/Playwright)"],
              expectedOutcome:
                "Automated test suite covering profile persistence, skill gap API, and DocuMind Q&A.",
              estimatedHours: 8,
              completionCriteria:
                "All Playwright smoke tests pass in CI.",
              tasks: [
                {
                  id: "m2-w7-t1",
                  title: "Write Playwright smoke tests for core user flows",
                  description:
                    "Cover profile edits, roadmap task completion, and reload persistence.",
                  category: "Practice",
                  estimatedMinutes: 70,
                  priority: "medium",
                  relatedSkill: "Automated Testing (Vitest/Playwright)",
                  resourceTitle: "Playwright End-to-End Testing Docs",
                  exerciseOrResource:
                    "Assert localStorage persistence after page.reload().",
                  completed: false,
                },
                {
                  id: "m2-w7-t2",
                  title: "Add unit tests for readiness & gap score calculators",
                  description:
                    "Test edge cases like empty skill lists, rating clamping, and completed task preservation.",
                  category: "Practice",
                  estimatedMinutes: 50,
                  priority: "medium",
                  relatedSkill: "Automated Testing (Vitest/Playwright)",
                  resourceTitle: "Vitest Getting Started",
                  exerciseOrResource:
                    "Verify 100% pass across boundary conditions (0%, 100%, 0 skills).",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 8,
              dateRange: "Days 50–56",
              milestoneTitle: "Retrieval Evaluation & Latency Optimization",
              focusArea: "System Design & Cloud Run",
              objective:
                "Measure end-to-end API latency and retrieval faithfulness.",
              skillsCovered: [
                "LLM Integration & Prompt Engineering",
                "System Design & Cloud Run",
              ],
              expectedOutcome:
                "Eval report comparing retrieval accuracy and p95 response latency.",
              estimatedHours: 8,
              completionCriteria:
                "Eval table added to DocuMind README.",
              tasks: [
                {
                  id: "m2-w8-t1",
                  title: "Build faithfulness & latency eval script",
                  description:
                    "Measure citation hit rate and response time across 15 technical questions.",
                  category: "Assessment",
                  estimatedMinutes: 75,
                  priority: "high",
                  relatedSkill: "LLM Integration & Prompt Engineering",
                  relatedProjectId: "proj-documind-rag",
                  resourceTitle: "RAG Evaluation Metrics Reference",
                  exerciseOrResource:
                    "Record baseline metrics before and after chunk-overlap tuning.",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 9,
              dateRange: "Days 57–63",
              milestoneTitle: "Cloud Run Staging Deployment",
              focusArea: "System Design & Cloud Run",
              objective:
                "Deploy your containerized flagship app to Google Cloud Run and verify live endpoints.",
              skillsCovered: ["System Design & Cloud Run"],
              expectedOutcome:
                "Live HTTPS Cloud Run URL serving DocuMind & CareerOS with health checks.",
              estimatedHours: 9,
              completionCriteria:
                "Zero console errors and verified 200 responses on live Cloud Run URL.",
              tasks: [
                {
                  id: "m2-w9-t1",
                  title: "Deploy Next.js standalone build to Cloud Run",
                  description:
                    "Configure port 8080, memory limits, and server-side GEMINI_API_KEY env var.",
                  category: "Project",
                  estimatedMinutes: 75,
                  priority: "high",
                  relatedSkill: "System Design & Cloud Run",
                  relatedProjectId: "proj-documind-rag",
                  resourceTitle: "Cloud Run Next.js Deployment Guide",
                  exerciseOrResource:
                    "Run curl/browser smoke tests against the live Cloud Run service.",
                  completed: false,
                },
              ],
            },
          ],
        },
        {
          monthNumber: 3,
          title: "Month 3 — Career Readiness",
          objective:
            "Polish GitHub portfolio evidence, tailor resume bullets, and complete mock interviews for target roles.",
          weeks: [
            {
              weekNumber: 10,
              dateRange: "Days 64–70",
              milestoneTitle: "GitHub Portfolio & Architecture Storytelling",
              focusArea: "Technical Communication",
              objective:
                "Upgrade READMEs, architecture diagrams, and live demos across saved projects.",
              skillsCovered: [
                "Technical Communication",
                "Product Thinking & UX Empathy",
              ],
              expectedOutcome:
                "Recruiter-ready GitHub repositories for DocuMind and DevPulse.",
              estimatedHours: 7,
              completionCriteria:
                "Both repositories have architecture diagrams, setup instructions, and demo GIFs.",
              tasks: [
                {
                  id: "m3-w10-t1",
                  title: "Write architecture README & demo walkthrough for DocuMind",
                  description:
                    "Highlight system trade-offs, Zod safety, and measurable retrieval accuracy.",
                  category: "Career Preparation",
                  estimatedMinutes: 60,
                  priority: "medium",
                  relatedSkill: "Technical Communication",
                  relatedProjectId: "proj-documind-rag",
                  resourceTitle: "Writing Crisp Architecture RFCs",
                  exerciseOrResource:
                    "Add a Mermaid architecture diagram and 60-second demo GIF.",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 11,
              dateRange: "Days 71–77",
              milestoneTitle: "Resume Tailoring & Application Pipeline",
              focusArea: "Career Preparation",
              objective:
                "Translate projects and metrics into ATS-friendly, impact-driven resume bullets.",
              skillsCovered: ["Technical Communication"],
              expectedOutcome:
                "Reviewed 1-page resume tailored to AI Full-Stack Engineer internships.",
              estimatedHours: 7,
              completionCriteria:
                "Resume feedback reviewed and top 5 target applications tracked.",
              tasks: [
                {
                  id: "m3-w11-t1",
                  title: "Refine resume bullets with measurable engineering impact",
                  description:
                    "Quantify latency, users served, and architecture ownership across CampusPulse and DocuMind.",
                  category: "Career Preparation",
                  estimatedMinutes: 55,
                  priority: "high",
                  relatedSkill: "Technical Communication",
                  resourceTitle: "CareerOS Opportunities & Resume Review",
                  exerciseOrResource:
                    "Audit every bullet for action verb + technical stack + measurable result.",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 12,
              dateRange: "Days 78–84",
              milestoneTitle: "System Design & Coding Mock Interviews",
              focusArea: "System Design & Cloud Run",
              objective:
                "Practice explaining full-stack AI system design and live TypeScript/Python problems.",
              skillsCovered: [
                "System Design & Cloud Run",
                "Technical Communication",
              ],
              expectedOutcome:
                "Completed 3 timed mock interviews with written post-mortem notes.",
              estimatedHours: 9,
              completionCriteria:
                "Able to whiteboard AI API rate-limiting, caching, and retrieval cleanly in 35 minutes.",
              tasks: [
                {
                  id: "m3-w12-t1",
                  title: "Run 3 timed technical & system design mock interviews",
                  description:
                    "Practice explaining architectural trade-offs, error fallbacks, and scaling.",
                  category: "Assessment",
                  estimatedMinutes: 90,
                  priority: "high",
                  relatedSkill: "System Design & Cloud Run",
                  resourceTitle: "Tech Interview Handbook",
                  exerciseOrResource:
                    "Record 2-minute project deep-dive explanations for DocuMind and CampusPulse.",
                  completed: false,
                },
              ],
            },
            {
              weekNumber: 13,
              dateRange: "Days 85–90",
              milestoneTitle: "Final Readiness Audit & Active Applications",
              focusArea: "Career Preparation",
              objective:
                "Complete final skill gap review, submit targeted applications, and lock next 30-day cadence.",
              skillsCovered: [
                "Product Thinking & UX Empathy",
                "Technical Communication",
              ],
              expectedOutcome:
                "80%+ overall career readiness and active internship/junior interview pipeline.",
              estimatedHours: 6,
              completionCriteria:
                "Final readiness audit completed and application tracker updated.",
              tasks: [
                {
                  id: "m3-w13-t1",
                  title: "Complete 90-day readiness review & submit applications",
                  description:
                    "Re-run Skill Gap Analysis, verify deployed links, and submit tailored applications.",
                  category: "Career Preparation",
                  estimatedMinutes: 60,
                  priority: "high",
                  relatedSkill: "Product Thinking & UX Empathy",
                  resourceTitle: "CareerOS Readiness Checklist",
                  exerciseOrResource:
                    "Verify GitHub pinned repos, live Cloud Run URL, and LinkedIn summary.",
                  completed: false,
                },
              ],
            },
          ],
        },
      ],
    },
    projects: [
      {
        id: "proj-documind-rag",
        title: "DocuMind: Cited Technical Spec Q&A Copilot",
        problemStatement:
          "Engineering interns spend hours digging through fragmented onboarding docs and RFCs without grounded answers.",
        realWorldUseCase:
          "Internal engineering documentation assistant with strict paragraph citations and hallucination guardrails.",
        careerMatchReason:
          "Directly closes your SQL & Vector Retrieval and LLM Integration gaps for AI Full-Stack Engineer roles.",
        difficulty: "intermediate",
        estimatedDuration: "3 weeks",
        techStack: ["Next.js", "TypeScript", "Gemini API", "Tailwind CSS", "pgvector"],
        skillsPracticed: [
          "SQL & Vector Retrieval",
          "LLM Integration & Prompt Engineering",
          "Next.js Full-Stack APIs",
        ],
        features: [
          "Upload markdown/PDF specs and auto-chunk with section headers",
          "Strict citation badges linking every AI claim back to source paragraphs",
          "Eval dashboard measuring answer faithfulness",
        ],
        implementationSteps: [
          "Build ingestion parser and chunk metadata store",
          "Create server-side retrieval + Gemini grounded synthesis endpoint",
          "Add split-pane UI highlighting cited chunks on hover",
        ],
        milestones: [
          {
            id: "ms-docu-1",
            title: "Section-aware ingestion & chunking pipeline",
            completed: true,
            linkedRoadmapTaskId: "m2-w5-t1",
            tasks: [
              { id: "ms-docu-1-t1", title: "Parse markdown headings into metadata chunks", completed: true },
              { id: "ms-docu-1-t2", title: "Store chunk index cleanly", completed: true },
            ],
          },
          {
            id: "ms-docu-2",
            title: "Vector retrieval & grounded synthesis API",
            completed: false,
            linkedRoadmapTaskId: "m2-w6-t1",
            tasks: [
              { id: "ms-docu-2-t1", title: "Implement top-k cosine similarity search", completed: false },
              { id: "ms-docu-2-t2", title: "Return strict Zod-validated citation IDs", completed: false },
            ],
          },
          {
            id: "ms-docu-3",
            title: "Evaluation suite & Cloud Run deploy",
            completed: false,
            linkedRoadmapTaskId: "m2-w9-t1",
            tasks: [
              { id: "ms-docu-3-t1", title: "Run 15-question faithfulness eval", completed: false },
              { id: "ms-docu-3-t2", title: "Deploy standalone container to Cloud Run", completed: false },
            ],
          },
        ],
        expectedOutcome:
          "Demonstrates production AI engineering: grounding, structured JSON citations, and clean UX.",
        githubSuggestions: [
          "Include an architecture diagram and prompt eval table in README.md",
          "Record a 60-second demo GIF showing citation click-through",
        ],
        status: "in_progress",
        saved: true,
        startDate: today,
        mode: "demo",
      },
      {
        id: "proj-devpulse-ci",
        title: "DevPulse: PR Risk & Latency Profiler",
        problemStatement:
          "Small student and startup teams lack lightweight visibility into bundle regressions before merging.",
        realWorldUseCase:
          "Automated build-size delta reporter for frontend & Next.js teams.",
        careerMatchReason:
          "Builds on your TypeScript & React strength while demonstrating developer-tooling craft.",
        difficulty: "beginner",
        estimatedDuration: "1–2 weeks",
        techStack: ["TypeScript", "GitHub Actions", "Next.js", "Recharts"],
        skillsPracticed: ["TypeScript & React", "Automated Testing (Vitest/Playwright)"],
        features: [
          "Parses build output sizes per commit",
          "Flags dependency jumps in PR summaries",
          "Interactive trend charts across releases",
        ],
        implementationSteps: [
          "Write Node CLI script to snapshot `.next` bundle stats",
          "Store JSON artifacts and render Recharts delta view",
        ],
        milestones: [
          {
            id: "ms-devp-1",
            title: "Bundle snapshot CLI & delta dashboard",
            completed: true,
            tasks: [
              { id: "ms-devp-1-t1", title: "Snapshot `.next` route sizes as JSON", completed: true },
              { id: "ms-devp-1-t2", title: "Render Recharts release delta chart", completed: true },
            ],
          },
        ],
        expectedOutcome:
          "Shows strong developer-tooling craft and performance awareness.",
        githubSuggestions: [
          "Publish CLI helper as a clean documented script with sample JSON fixtures",
        ],
        status: "completed",
        saved: true,
        startDate: today,
        targetDate: today,
        mode: "demo",
      },
      {
        id: "proj-cloudrun-autoscale",
        title: "ScaleSim: Multi-Region Cloud Run Queue Orchestrator",
        problemStatement:
          "AI workloads spike unpredictably and timeout synchronous HTTP requests without async job queues.",
        realWorldUseCase:
          "Async background job runner and SSE status tracker for long-running AI pipelines.",
        careerMatchReason:
          "Targets your System Design & Cloud Run skill gap with container orchestration.",
        difficulty: "advanced",
        estimatedDuration: "3–4 weeks",
        techStack: ["Cloud Run", "Node.js", "TypeScript", "Redis / PubSub", "Docker"],
        skillsPracticed: ["System Design & Cloud Run", "Next.js Full-Stack APIs"],
        features: [
          "Async job submission with idempotency keys",
          "Dead-letter retry policy and live SSE status updates",
          "Load-test benchmark report in repo",
        ],
        implementationSteps: [
          "Containerize worker & web services with multi-stage Dockerfile",
          "Implement SSE progress stream and exponential backoff",
        ],
        milestones: [
          {
            id: "ms-scale-1",
            title: "Containerized worker & SSE job stream",
            completed: false,
            tasks: [
              { id: "ms-scale-1-t1", title: "Build multi-stage Dockerfile for worker", completed: false },
              { id: "ms-scale-1-t2", title: "Implement idempotent job queue endpoint", completed: false },
            ],
          },
        ],
        expectedOutcome:
          "High-signal backend & cloud architecture project for senior-leaning interviews.",
        githubSuggestions: [
          "Add k6 load test script and latency p95 chart to README",
        ],
        status: "idea",
        saved: false,
        mode: "demo",
      },
    ],
    opportunities: [
      {
        id: "opp-hack-1",
        category: "hackathon",
        title: "AI Builders Global Hack",
        organization: "Cloud & AI Student Collective",
        description:
          "Global student hackathon focused on full-stack AI engineering, rapid prototyping, and developer workflows.",
        eligibility: "Undergraduate & recent graduates worldwide",
        location: "Remote / Hybrid",
        deadline: "Rolling Cycle — Verify on organizer site",
        applyUrl: "https://devpost.com/hackathons",
        source: "sample",
        isSampleData: true,
        tags: ["Gemini API", "Full-Stack", "Team of 1-4"],
      },
      {
        id: "opp-hack-2",
        category: "buildathon",
        title: "Open Web & Product Buildathon",
        organization: "University Innovation Guild",
        description:
          "Weekend product engineering event for student builders shipping end-to-end web tools.",
        eligibility: "College students in CS, IT & Design",
        location: "Bengaluru / Virtual",
        deadline: "Rolling Cycle — Verify on organizer site",
        applyUrl: "https://mlh.io/",
        source: "sample",
        isSampleData: true,
        tags: ["TypeScript", "Product UX", "48 Hours"],
      },
      {
        id: "opp-intern-1",
        category: "internship",
        title: "Software Engineering Intern — AI Apps",
        organization: "NovaStack Cloud",
        description:
          "Build type-safe full-stack interfaces, backend APIs, and AI evaluation workflows alongside product engineers.",
        eligibility: "Pre-final / Final year CS/IT undergraduates",
        location: "Hybrid — Bengaluru / Remote",
        deadline: "Rolling Cycle — Verify on portal",
        applyUrl: "https://careers.google.com/students/",
        source: "sample",
        isSampleData: true,
        tags: ["React", "TypeScript", "LLM APIs"],
      },
      {
        id: "opp-job-1",
        category: "job",
        title: "Junior Full-Stack Developer — AI Platform",
        organization: "AetherWorks AI",
        description:
          "Entry-level engineering role building developer dashboards, structured LLM pipelines, and scalable APIs.",
        eligibility: "2026/2027 Graduates, 0-1 yr experience",
        location: "Remote",
        deadline: "Rolling Cycle — Verify on company portal",
        applyUrl: "https://www.linkedin.com/jobs/",
        source: "sample",
        isSampleData: true,
        tags: ["Next.js", "Node.js", "LLMs"],
      },
      {
        id: "opp-schol-1",
        category: "workshop",
        title: "Cloud & AI Readiness Workshop",
        organization: "Developer Student Community",
        description:
          "Hands-on technical lab covering cloud deployment, observability, and API resilience.",
        eligibility: "Open to all engineering undergraduates",
        location: "Online Interactive Lab",
        deadline: "Rolling cohorts — Verify on portal",
        applyUrl: "https://www.cloudskillsboost.google/",
        source: "sample",
        isSampleData: true,
        tags: ["Cloud Run", "Hands-on Lab", "Free"],
      },
      {
        id: "opp-schol-2",
        category: "scholarship",
        title: "Open-Source Student Micro-Grant",
        organization: "OSS Campus Foundation",
        description:
          "Micro-grant and mentorship stipend supporting active student open-source contributors.",
        eligibility: "Student contributors with active PRs",
        location: "Global / Remote",
        deadline: "Quarterly review — Verify on portal",
        applyUrl: "https://summerofcode.withgoogle.com/",
        source: "sample",
        isSampleData: true,
        tags: ["Open Source", "Stipend", "Mentorship"],
      },
    ],
    applications: [
      {
        opportunityId: "opp-hack-1",
        status: "Applied",
        appliedDate: today,
        followUpDate: new Date(Date.now() + 7 * 86400000)
          .toISOString()
          .slice(0, 10),
        notes: "Drafting AI CareerOS prototype pitch deck.",
        updatedAt: now,
      },
      {
        opportunityId: "opp-intern-1",
        status: "Interested",
        notes: "Finish DocuMind project before submitting resume.",
        updatedAt: now,
      },
    ],
    agentMessages: [
      {
        id: "msg-welcome-1",
        role: "assistant",
        mode: "demo",
        timestamp: now,
        content:
          "Welcome back, Aarav! You are currently tracking **AI Full-Stack Engineer** (3 of 20 roadmap tasks complete). Your highest-leverage skill gaps right now are **System Design & Cloud Run (2/5)** and **LLM Integration & Prompt Engineering (3/5)**. Ask me what to learn today, review your roadmap, or request a weekly action plan.",
        suggestedActions: [
          { label: "Review Skill Gaps", route: "/skills" },
          { label: "Open Week 2 Tasks", route: "/roadmap" },
        ],
      },
    ],
    agentConversations: [
      {
        id: "conv-default-1",
        title: "AI Full-Stack Readiness",
        createdAt: now,
        updatedAt: now,
        messages: [
          {
            id: "msg-welcome-1",
            role: "assistant",
            mode: "demo",
            timestamp: now,
            content:
              "Welcome back, Aarav! You are currently tracking **AI Full-Stack Engineer** (3 of 20 roadmap tasks complete). Your highest-leverage skill gaps right now are **System Design & Cloud Run (2/5)** and **LLM Integration & Prompt Engineering (3/5)**. Ask me what to learn today, review your roadmap, or request a weekly action plan.",
            suggestedActions: [
              { label: "Review Skill Gaps", route: "/skills" },
              { label: "Open Week 2 Tasks", route: "/roadmap" },
            ],
          },
        ],
      },
    ],
    activeConversationId: "conv-default-1",
    weeklyActionPlan: null,
    resumeReview: null,
    interviewHistory: [],
    learningResources: [
      {
        id: "lr-demo-1",
        title: "Google Gemini API Structured Outputs",
        skillCovered: "LLM Integration & Prompt Engineering",
        description:
          "Official documentation on defining deterministic JSON responseSchema contracts with @google/genai.",
        format: "Documentation",
        difficulty: "intermediate",
        estimatedMinutes: 60,
        whyRecommended:
          "Directly powers your DocuMind RAG copilot structured citation pipeline and Week 2 roadmap milestone.",
        sourceUrl: "https://ai.google.dev/gemini-api/docs/structured-output",
        searchSuggestion: "Google Gemini API structured output responseSchema docs",
        urlVerified: true,
        source: "demo",
        status: "in_progress",
        personalNotes: "Reviewed Type.OBJECT nesting; next step is applying schema validation to DocuMind.",
        loggedMinutes: 25,
        relatedProjectId: "proj-documind-rag",
        mode: "demo",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "lr-demo-2",
        title: "Google Cloud Run Container Quickstart",
        skillCovered: "System Design & Cloud Run",
        description:
          "Step-by-step official guide to containerizing a web service and deploying stateless autoscaling containers.",
        format: "Documentation",
        difficulty: "intermediate",
        estimatedMinutes: 90,
        whyRecommended:
          "Closes your largest technical gap (2/5 -> 4/5) for production AI Full-Stack Engineer deployments.",
        sourceUrl: "https://cloud.google.com/run/docs/quickstarts",
        searchSuggestion: "Google Cloud Run Next.js Dockerfile quickstart",
        urlVerified: true,
        source: "demo",
        status: "saved",
        loggedMinutes: 0,
        relatedProjectId: "proj-cloudrun-autoscale",
        mode: "demo",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "lr-demo-3",
        title: "Playwright End-to-End Testing Guide",
        skillCovered: "Automated Testing (Vitest/Playwright)",
        description:
          "Practical walkthrough of resilient locators, assertions, and multi-route web persistence testing.",
        format: "Tutorial",
        difficulty: "beginner",
        estimatedMinutes: 75,
        whyRecommended:
          "Helps protect CareerOS and DocuMind AI flows from regressions before internship demos.",
        sourceUrl: "https://playwright.dev/docs/intro",
        searchSuggestion: "Playwright Next.js end-to-end testing guide",
        urlVerified: true,
        source: "demo",
        status: "recommended",
        loggedMinutes: 0,
        mode: "demo",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "lr-demo-4",
        title: "Next.js Route Handlers & Validation Guide",
        skillCovered: "Next.js Full-Stack APIs",
        description:
          "Server-side Route Handler patterns for isolating secrets and validating request/response contracts.",
        format: "Documentation",
        difficulty: "intermediate",
        estimatedMinutes: 50,
        whyRecommended:
          "Completed to strengthen server-side API boundaries across CareerOS and CampusPulse.",
        sourceUrl:
          "https://nextjs.org/docs/app/building-your-application/routing/route-handlers",
        searchSuggestion: "Next.js App Router Route Handlers documentation",
        urlVerified: true,
        source: "demo",
        status: "completed",
        personalNotes: "Separated client storage calls from server-only Gemini handlers.",
        loggedMinutes: 50,
        mode: "demo",
        createdAt: now,
        updatedAt: now,
        completedAt: now,
      },
    ],
    practiceActivities: [
      {
        id: "prac-demo-1",
        title: "Design a Zod-Validated Structured Citation Contract",
        skill: "LLM Integration & Prompt Engineering",
        activityType: "coding_challenge",
        difficulty: "intermediate",
        prompt:
          "For your DocuMind RAG Copilot, write a TypeScript + Zod schema and brief error-handling strategy for a Gemini API response that must return an answer string, confidence ('high'|'medium'|'low'), and citations ([{ sourceId, pageNumber, quote }]). Explain how you prevent hallucinated citations when context is missing.",
        hints: [
          "Validate both before returning JSON to the UI and verify sourceId exists in retrieved chunks.",
          "Include an explicit insufficientEvidence boolean or fallback message when chunks don't support an answer.",
        ],
        relatedProjectId: "proj-documind-rag",
        durationMinutes: 20,
        completed: false,
        mode: "demo",
        createdAt: now,
      },
    ],
    recentRecommendations: [
      {
        id: "rec-1",
        title: "Close your Cloud Run & System Design gap",
        summary:
          "Your System Design & Cloud Run score (40%) is the largest gap for AI Full-Stack Engineer roles. Complete the Cloud Run container quickstart in Month 3 or jump ahead.",
        actionLabel: "Open Skill Gap Analysis",
        actionRoute: "/skills",
        createdAt: now,
        mode: "demo",
      },
      {
        id: "rec-2",
        title: "Ship DocuMind milestone for your portfolio",
        summary:
          "Finishing your in-progress DocuMind RAG copilot gives you verifiable evidence of LLM grounding and TypeScript architecture before internship applications.",
        actionLabel: "View Saved Projects",
        actionRoute: "/projects",
        createdAt: now,
        mode: "demo",
      },
    ],
    streakDays: 5,
    lastActiveDate: today,
  };
}
