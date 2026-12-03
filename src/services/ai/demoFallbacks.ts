import type {
  AgentActionLink,
  AgentProposedAction,
  CareerAssessment,
  CareerRecommendation,
  CareerRoadmap,
  LearningFormat,
  LearningResourceItem,
  MockInterviewEvaluation,
  OpportunityApplication,
  OpportunityFitAnalysis,
  OpportunityItem,
  PortfolioProject,
  PracticeActivityType,
  PracticeEvaluation,
  ProjectDifficulty,
  ResumeReviewResult,
  RoadmapPhase,
  RoadmapTask,
  RoadmapWeek,
  SkillGapAnalysis,
  SkillGapItem,
  StudentProfile,
  WeeklyActionPlan,
} from "@/types/career";
import {
  computeRoadmapStats,
  computeSkillReadinessScore,
  computeSkillStatus,
  levelToRating,
} from "@/utils/metrics";

export function generateDemoCareerRecommendations(
  profile: StudentProfile
): CareerRecommendation[] {
  const goalText = profile.careerGoal.toLowerCase();
  const skillsText = profile.technicalSkills
    .map((s) => s.name.toLowerCase())
    .join(" ");
  const domainsText = [
    goalText,
    ...profile.preferredDomains,
    ...profile.interests,
    ...profile.subjects,
    skillsText,
  ]
    .join(" ")
    .toLowerCase();

  const topSkills = [...profile.technicalSkills]
    .sort((a, b) => b.proficiency - a.proficiency)
    .slice(0, 3)
    .map((s) => s.name);

  const skillSummary =
    topSkills.length > 0 ? topSkills.join(", ") : "foundational problem-solving";

  const isCloudOrDevOps =
    /\b(cloud|devops|sre|platform|infrastructure|kubernetes)\b/.test(goalText) ||
    (!goalText.includes("full-stack") &&
      (skillsText.includes("kubernetes") || domainsText.includes("devops")));

  const isDataFocused =
    /\b(ml|machine learning|data|analytics|ai engineer)\b/.test(goalText) ||
    ((domainsText.includes("data") ||
      domainsText.includes("analytics") ||
      domainsText.includes("ml") ||
      domainsText.includes("machine learning")) &&
      !goalText.includes("full-stack"));

  const isDesignOrProduct =
    /\b(design|ux|ui|product)\b/.test(goalText) ||
    ((domainsText.includes("design") ||
      domainsText.includes("ux") ||
      domainsText.includes("product")) &&
      !domainsText.includes("cloud"));

  if (isCloudOrDevOps) {
    return [
      {
        id: "cloud-platform-engineer",
        title: "Cloud & Platform Engineer",
        matchScore: 93,
        explanation: `Directly matches your target direction and strengths in ${skillSummary}. Focuses on reliable CI/CD, containers, and cloud observability.`,
        requiredSkills: [
          "Docker & Containers",
          "Kubernetes Orchestration",
          "CI/CD & GitHub Actions",
          "Terraform / IaC",
          "Observability & Security",
        ],
        estimatedTimeline: "3-4 months to internship readiness",
        learningPathSummary: [
          "Containerize multi-service apps with hardened Dockerfiles",
          "Build automated deployment & rollback workflows with GitHub Actions",
          "Instrument health checks, rate limiting, and structured logs",
        ],
      },
      {
        id: "site-reliability-engineer",
        title: "Site Reliability Engineer (SRE)",
        matchScore: 86,
        explanation: `Builds on your ${profile.branch} foundation and ${skillSummary} to harden latency, reliability SLAs, and incident automation.`,
        requiredSkills: [
          "Linux & Networking",
          "Kubernetes & Cloud Run",
          "Distributed Tracing & SLIs",
          "Python / Go Scripting",
          "Automated Testing",
        ],
        estimatedTimeline: "3 months",
        learningPathSummary: [
          "Define SLO error budgets and load-test API endpoints",
          "Automate canary checks and zero-downtime releases",
          "Document runbooks for common production failure modes",
        ],
      },
      {
        id: "backend-api-engineer",
        title: "Backend & Distributed API Engineer",
        matchScore: 81,
        explanation:
          "Pairs infrastructure fluency with high-throughput API validation, queues, and database performance engineering.",
        requiredSkills: [
          "TypeScript / Go / Python APIs",
          "SQL & Indexing",
          "Redis & Background Queues",
          "API Security & Rate Limiting",
          "Automated Integration Tests",
        ],
        estimatedTimeline: "3 months",
        learningPathSummary: [
          "Design idempotent REST endpoints with strict schema validation",
          "Benchmark PostgreSQL queries and add read-heavy caching",
          "Deploy containerized services behind health probes",
        ],
      },
    ];
  }

  if (isDataFocused) {
    return [
      {
        id: "applied-ml-engineer",
        title: "Applied ML & Data Engineer",
        matchScore: 91,
        explanation: `Strong alignment with your ${profile.branch} studies and existing foundation in ${skillSummary}. Focuses on turning models and retrieval pipelines into measurable products.`,
        requiredSkills: [
          "Python",
          "SQL & Vector Retrieval",
          "Model Evaluation",
          "FastAPI / Inference APIs",
          "Data Storytelling",
        ],
        estimatedTimeline: "3-4 months to internship readiness",
        learningPathSummary: [
          "Build reproducible feature & evaluation pipelines",
          "Ship an end-to-end RAG or forecasting microservice",
          "Deploy inference endpoints on Cloud Run with latency metrics",
        ],
      },
      {
        id: "ai-fullstack-engineer",
        title: "AI Full-Stack Engineer",
        matchScore: 85,
        explanation: `Connects your technical base (${skillSummary}) with user-facing web applications powered by structured LLM workflows.`,
        requiredSkills: [
          "TypeScript & React",
          "Next.js Full-Stack APIs",
          "LLM Integration & Prompt Engineering",
          "SQL & Vector Retrieval",
          "System Design & Cloud Run",
        ],
        estimatedTimeline: "3 months",
        learningPathSummary: [
          "Master typed Next.js API routes with Zod validation",
          "Integrate structured Gemini outputs and fallback states",
          "Containerize and deploy a full-stack portfolio flagship",
        ],
      },
      {
        id: "analytics-engineer",
        title: "Product & Analytics Engineer",
        matchScore: 78,
        explanation:
          "Combines SQL modeling, experimentation metrics, and stakeholder communication to guide product decisions.",
        requiredSkills: [
          "SQL & Data Modeling",
          "Python / Pandas",
          "Experimentation & A/B Testing",
          "BI Visualization",
          "Technical Communication",
        ],
        estimatedTimeline: "3 months",
        learningPathSummary: [
          "Practice analytical SQL window functions & cohort queries",
          "Build an interactive product telemetry dashboard",
          "Write crisp metric definition RFCs",
        ],
      },
    ];
  }

  if (isDesignOrProduct) {
    return [
      {
        id: "product-engineer",
        title: "AI Product Engineer",
        matchScore: 93,
        explanation: `Ideal fit for your blend of ${skillSummary} and ${profile.interests.slice(0, 2).join(" & ") || "product UX"}. Bridges interface craft with AI workflows.`,
        requiredSkills: [
          "TypeScript & React",
          "Design Systems & Accessibility",
          "LLM Integration & Prompt Engineering",
          "Product Telemetry",
          "User Research Synthesis",
        ],
        estimatedTimeline: "3 months",
        learningPathSummary: [
          "Build accessible, responsive design-system components",
          "Instrument user flows and ship AI-assisted UX micro-interactions",
          "Document product trade-offs in case studies",
        ],
      },
      {
        id: "ai-fullstack-engineer",
        title: "AI Full-Stack Engineer",
        matchScore: 87,
        explanation: `Expands your product sensibilities into backend APIs, persistence design, and reliable cloud deployment.`,
        requiredSkills: [
          "TypeScript & React",
          "Next.js Full-Stack APIs",
          "LLM Integration & Prompt Engineering",
          "SQL & Vector Retrieval",
          "System Design & Cloud Run",
        ],
        estimatedTimeline: "3-4 months",
        learningPathSummary: [
          "Strengthen server-side API validation & caching",
          "Add structured LLM workflows with clean error states",
          "Deploy on Google Cloud Run",
        ],
      },
      {
        id: "solutions-architect-associate",
        title: "Associate Technical Product Manager",
        matchScore: 79,
        explanation:
          "Leverages your technical vocabulary and communication skills to coordinate engineering, design, and customer discovery.",
        requiredSkills: [
          "Technical Communication",
          "PRD & Spec Writing",
          "API & System Literacy",
          "Analytics & Prioritization",
          "Stakeholder Alignment",
        ],
        estimatedTimeline: "3-4 months",
        learningPathSummary: [
          "Draft 2 crisp product specs from real user pain points",
          "Pair with engineers on API contracts and metrics",
          "Practice structured product sense interviews",
        ],
      },
    ];
  }

  return [
    {
      id: "ai-fullstack-engineer",
      title: "AI Full-Stack Engineer",
      matchScore: 92,
      explanation: `Best match for ${profile.name}'s ${profile.branch} background and strengths in ${skillSummary}. Combines product engineering with practical AI integration.`,
      requiredSkills: [
        "TypeScript & React",
        "Next.js Full-Stack APIs",
        "LLM Integration & Prompt Engineering",
        "SQL & Vector Retrieval",
        "System Design & Cloud Run",
      ],
      estimatedTimeline: "3 months to internship/junior readiness",
      learningPathSummary: [
        "Master server-side structured Gemini workflows & Zod validation",
        "Build hybrid SQL + vector retrieval backends",
        "Deploy containerized apps with automated tests on Cloud Run",
      ],
    },
    {
      id: "applied-ml-engineer",
      title: "Applied ML Engineer",
      matchScore: 83,
      explanation: `Builds on your ${profile.subjects.slice(0, 2).join(" & ") || "CS fundamentals"} and lets you specialize in model evaluation, RAG pipelines, and inference services.`,
      requiredSkills: [
        "Python",
        "PyTorch / Scikit-Learn",
        "Evaluation Harnesses",
        "Vector Retrieval",
        "Model Serving APIs",
      ],
      estimatedTimeline: "4 months",
      learningPathSummary: [
        "Design reproducible prompt and retrieval benchmarks",
        "Package inference endpoints with latency monitoring",
        "Publish reproducible notebooks and evaluation reports",
      ],
    },
    {
      id: "cloud-platform-engineer",
      title: "Cloud & Platform Engineer",
      matchScore: 76,
      explanation:
        "Channels your systems coursework into container orchestration, CI/CD reliability, and secure cloud infrastructure.",
      requiredSkills: [
        "Docker & Multi-Stage Builds",
        "Google Cloud Run / Kubernetes",
        "CI/CD Automation",
        "Observability & SLOs",
        "API Security",
      ],
      estimatedTimeline: "4-5 months",
      learningPathSummary: [
        "Containerize full-stack services with minimal images",
        "Automate typecheck, lint, test, and Cloud Run deployments",
        "Implement structured logging and rate limiting",
      ],
    },
  ];
}

interface RoleSkillBlueprint {
  skill: string;
  category: "technical" | "soft";
  requiredRating: number;
  reasonForImportance: string;
  recommendedLearningAction: string;
  resourceTitle: string;
  resourceUrl: string;
}

const ROLE_BLUEPRINTS: Record<string, RoleSkillBlueprint[]> = {
  "applied ml": [
    {
      skill: "Python",
      category: "technical",
      requiredRating: 5,
      reasonForImportance:
        "Primary language for data pipelines, model training, and inference tooling.",
      recommendedLearningAction:
        "Write clean typed Python modules with pydantic schemas and pytest coverage.",
      resourceTitle: "Real Python Type Checking Guide",
      resourceUrl: "https://realpython.com/python-type-checking/",
    },
    {
      skill: "PyTorch / Scikit-Learn",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Needed to train, fine-tune, and benchmark classical and neural models.",
      recommendedLearningAction:
        "Train a reproducible baseline model with cross-validation and logged metrics.",
      resourceTitle: "PyTorch Official Tutorials",
      resourceUrl: "https://pytorch.org/tutorials/",
    },
    {
      skill: "SQL & Vector Retrieval",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Powers RAG retrieval, dataset slicing, and evaluation stores.",
      recommendedLearningAction:
        "Build a hybrid BM25 + embedding retrieval benchmark on technical docs.",
      resourceTitle: "PostgreSQL & pgvector Docs",
      resourceUrl: "https://www.postgresql.org/docs/",
    },
    {
      skill: "Evaluation Harnesses",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Separates real ML engineering from prompt guesswork by quantifying accuracy and latency.",
      recommendedLearningAction:
        "Create a 30-sample golden dataset and track precision/recall per iteration.",
      resourceTitle: "Google AI Studio Evaluation Guide",
      resourceUrl: "https://ai.google.dev/gemini-api/docs",
    },
    {
      skill: "Model Serving APIs",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Exposes models reliably behind validated HTTP/async endpoints.",
      recommendedLearningAction:
        "Containerize a FastAPI or Next.js inference endpoint and deploy to Cloud Run.",
      resourceTitle: "Cloud Run Quickstart",
      resourceUrl: "https://cloud.google.com/run/docs/quickstarts",
    },
    {
      skill: "Technical Communication",
      category: "soft",
      requiredRating: 4,
      reasonForImportance:
        "Translates model trade-offs, failure modes, and metrics for product teams.",
      recommendedLearningAction:
        "Write a concise model card documenting benchmarks and limitations.",
      resourceTitle: "Model Card Guidelines",
      resourceUrl: "https://modelcards.withgoogle.com/about",
    },
    {
      skill: "Team Collaboration",
      category: "soft",
      requiredRating: 4,
      reasonForImportance:
        "Aligns ML experiments with frontend, backend, and UX constraints.",
      recommendedLearningAction:
        "Pair on an API contract schema before building inference endpoints.",
      resourceTitle: "Engineering Collaboration Handbook",
      resourceUrl: "https://refactoringenglish.com/",
    },
  ],
  cloud: [
    {
      skill: "Docker & Multi-Stage Builds",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Produces small, reproducible, production-ready container images.",
      recommendedLearningAction:
        "Write a multi-stage Dockerfile for a Next.js standalone server and inspect layer sizes.",
      resourceTitle: "Docker Multi-Stage Builds",
      resourceUrl: "https://docs.docker.com/build/building/multi-stage/",
    },
    {
      skill: "System Design & Cloud Run",
      category: "technical",
      requiredRating: 5,
      reasonForImportance:
        "Core platform runtime skill for autoscaling stateless containers safely.",
      recommendedLearningAction:
        "Deploy a service with health checks, concurrency tuning, and Secret Manager env vars.",
      resourceTitle: "Google Cloud Run Docs",
      resourceUrl: "https://cloud.google.com/run/docs",
    },
    {
      skill: "CI/CD Pipelines",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Automates typecheck, linting, tests, and safe rollouts on every commit.",
      recommendedLearningAction:
        "Configure a GitHub Actions workflow running typecheck, lint, and container build.",
      resourceTitle: "GitHub Actions Documentation",
      resourceUrl: "https://docs.github.com/en/actions",
    },
    {
      skill: "Automated Testing (Vitest/Playwright)",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Prevents regressions during infrastructure and deployment pipeline changes.",
      recommendedLearningAction:
        "Add post-deploy smoke checks verifying API health and response schemas.",
      resourceTitle: "Playwright Testing Docs",
      resourceUrl: "https://playwright.dev/docs/intro",
    },
    {
      skill: "SQL & Vector Retrieval",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Platform engineers manage connection pooling, migrations, and read reliability.",
      recommendedLearningAction:
        "Benchmark query latency and configure safe database connection limits.",
      resourceTitle: "PostgreSQL Performance Basics",
      resourceUrl: "https://www.postgresql.org/docs/",
    },
    {
      skill: "Technical Communication",
      category: "soft",
      requiredRating: 4,
      reasonForImportance:
        "Clear incident postmortems and runbooks are critical in platform teams.",
      recommendedLearningAction:
        "Document deployment architecture and rollback steps in your repo README.",
      resourceTitle: "Google SRE Workbook",
      resourceUrl: "https://sre.google/workbook/table-of-contents/",
    },
    {
      skill: "Team Collaboration",
      category: "soft",
      requiredRating: 4,
      reasonForImportance:
        "Platform work succeeds when product developers adopt your tooling effortlessly.",
      recommendedLearningAction:
        "Create a self-service `.env.example` and onboarding script for teammates.",
      resourceTitle: "Developer Experience Principles",
      resourceUrl: "https://refactoringenglish.com/",
    },
  ],
};

function selectRoleBlueprints(
  goal: string,
  assessment?: CareerAssessment | null
): RoleSkillBlueprint[] {
  const lower = goal.toLowerCase();
  if (lower.includes("ml") || lower.includes("machine") || lower.includes("data")) {
    return ROLE_BLUEPRINTS["applied ml"] ?? [];
  }
  if (lower.includes("cloud") || lower.includes("platform") || lower.includes("devops")) {
    return ROLE_BLUEPRINTS.cloud ?? [];
  }

  const matchedRec = assessment?.recommendations.find(
    (r) => r.title.toLowerCase() === lower
  );

  if (
    matchedRec &&
    !lower.includes("ai full-stack") &&
    matchedRec.requiredSkills.length > 0
  ) {
    return [
      ...matchedRec.requiredSkills.map((skill) => ({
        skill,
        category: "technical" as const,
        requiredRating: 4,
        reasonForImportance: `Required capability identified for ${matchedRec.title} (${matchedRec.matchScore}% match).`,
        recommendedLearningAction: `Build a focused mini-milestone applying ${skill} inside your portfolio.`,
        resourceTitle: `${skill} Official Guide`,
        resourceUrl: "https://developer.mozilla.org/",
      })),
      {
        skill: "Technical Communication",
        category: "soft",
        requiredRating: 4,
        reasonForImportance: `Essential for presenting architectural choices in ${matchedRec.title} interviews.`,
        recommendedLearningAction:
          "Write a clear README with architecture diagram and trade-offs.",
        resourceTitle: "Writing Crisp Architecture RFCs",
        resourceUrl: "https://refactoringenglish.com/",
      },
    ];
  }

  return [
    {
      skill: "TypeScript & React",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Core frontend & type-safety foundation required for shipping reliable AI SaaS interfaces.",
      recommendedLearningAction:
        "Practice React Server Components and strict TypeScript patterns in Next.js.",
      resourceTitle: "Next.js App Router Docs",
      resourceUrl: "https://nextjs.org/docs/app",
    },
    {
      skill: "Next.js Full-Stack APIs",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Server-side route handlers keep Gemini API keys secure and validate payloads.",
      recommendedLearningAction:
        "Build typed Route Handlers with Zod validation and structured responses.",
      resourceTitle: "Next.js Route Handlers Guide",
      resourceUrl:
        "https://nextjs.org/docs/app/building-your-application/routing/route-handlers",
    },
    {
      skill: "LLM Integration & Prompt Engineering",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Turns raw model calls into reliable, schema-validated user experiences.",
      recommendedLearningAction:
        "Implement Gemini structured JSON outputs and a prompt evaluation checklist.",
      resourceTitle: "Gemini Structured Outputs",
      resourceUrl: "https://ai.google.dev/gemini-api/docs/structured-output",
    },
    {
      skill: "System Design & Cloud Run",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Essential for deploying containerized full-stack AI apps cleanly to production.",
      recommendedLearningAction:
        "Containerize a Next.js standalone build and deploy to Google Cloud Run.",
      resourceTitle: "Google Cloud Run Quickstart",
      resourceUrl: "https://cloud.google.com/run/docs/quickstarts",
    },
    {
      skill: "SQL & Vector Retrieval",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Supports grounded retrieval and clean persistence across user sessions.",
      recommendedLearningAction:
        "Design a repository layer and experiment with pgvector similarity search.",
      resourceTitle: "PostgreSQL & pgvector Docs",
      resourceUrl: "https://www.postgresql.org/docs/",
    },
    {
      skill: "Automated Testing (Vitest/Playwright)",
      category: "technical",
      requiredRating: 4,
      reasonForImportance:
        "Protects multi-step AI and persistence workflows from silent regressions.",
      recommendedLearningAction:
        "Write Playwright smoke tests covering profile edits and persistence.",
      resourceTitle: "Playwright Intro",
      resourceUrl: "https://playwright.dev/docs/intro",
    },
    {
      skill: "Technical Communication",
      category: "soft",
      requiredRating: 4,
      reasonForImportance:
        "Helps explain product decisions and trade-offs clearly in interviews.",
      recommendedLearningAction:
        "Add a concise architecture summary and demo walkthrough to your repo.",
      resourceTitle: "Writing Crisp Architecture RFCs",
      resourceUrl: "https://refactoringenglish.com/",
    },
    {
      skill: "Product Thinking & UX Empathy",
      category: "soft",
      requiredRating: 4,
      reasonForImportance:
        "Ensures AI workflows solve real student/user pain points cleanly.",
      recommendedLearningAction:
        "Run quick usability checks and refine loading/error feedback states.",
      resourceTitle: "Laws of UX",
      resourceUrl: "https://lawsofux.com/",
    },
  ];
}

export function generateDemoSkillGapAnalysis(
  profile: StudentProfile,
  assessment?: CareerAssessment | null
): SkillGapAnalysis {
  const goal = profile.careerGoal.trim() || "Target Career";
  const allProfileSkills = [
    ...profile.technicalSkills,
    ...profile.softSkills,
  ];
  const profileMap = new Map(
    allProfileSkills.map((s) => [s.name.toLowerCase(), s])
  );

  const blueprints = selectRoleBlueprints(goal, assessment);
  const items: SkillGapItem[] = blueprints.map((bp) => {
    const exactMatch = profileMap.get(bp.skill.toLowerCase());
    const fuzzyMatch =
      exactMatch ??
      allProfileSkills.find(
        (s) =>
          bp.skill.toLowerCase().includes(s.name.toLowerCase()) ||
          s.name.toLowerCase().includes(bp.skill.toLowerCase())
      );

    const currentLevel = fuzzyMatch ? fuzzyMatch.proficiency : 20;
    const requiredLevel = bp.requiredRating * 20;
    const currentRating = levelToRating(currentLevel);
    const requiredRating = bp.requiredRating;
    const gapScore = Math.max(0, requiredRating - currentRating);
    const status = computeSkillStatus(currentLevel, requiredLevel);
    const priority =
      gapScore >= 2 ? "high" : gapScore === 1 ? "medium" : "low";

    return {
      skill: bp.skill,
      category: bp.category,
      currentLevel,
      requiredLevel,
      currentRating,
      requiredRating,
      gapScore,
      status,
      priority,
      reasonForImportance: fuzzyMatch
        ? bp.reasonForImportance
        : `${bp.reasonForImportance} (Not yet listed in ${profile.name}'s saved profile — rated 1/5 until added.)`,
      recommendedLearningAction: bp.recommendedLearningAction,
      resources: [
        {
          title: bp.resourceTitle,
          type: "Docs",
          url: bp.resourceUrl,
          duration: "2h",
        },
      ],
    };
  });

  // Also include extra student profile skills not covered in blueprint so user additions persist visibly
  for (const extra of allProfileSkills) {
    const alreadyCovered = items.some(
      (i) =>
        i.skill.toLowerCase() === extra.name.toLowerCase() ||
        i.skill.toLowerCase().includes(extra.name.toLowerCase()) ||
        extra.name.toLowerCase().includes(i.skill.toLowerCase())
    );
    if (!alreadyCovered && items.length < 11) {
      const currentRating = levelToRating(extra.proficiency);
      const requiredRating = 3;
      const requiredLevel = requiredRating * 20;
      const gapScore = Math.max(0, requiredRating - currentRating);
      items.push({
        skill: extra.name,
        category: extra.category,
        currentLevel: extra.proficiency,
        requiredLevel,
        currentRating,
        requiredRating,
        gapScore,
        status: computeSkillStatus(extra.proficiency, requiredLevel),
        priority: gapScore >= 2 ? "high" : gapScore === 1 ? "medium" : "low",
        reasonForImportance: `Included from ${profile.name}'s saved profile as supporting ${extra.category} capability for ${goal}.`,
        recommendedLearningAction: `Apply ${extra.name} inside an end-to-end project aligned with ${goal}.`,
        resources: [],
      });
    }
  }

  const sorted = items.sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0));

  return {
    targetCareer: goal,
    readinessScore: computeSkillReadinessScore(sorted),
    summary: `Sample AI gap analysis for ${profile.name} targeting ${goal}, derived from ${allProfileSkills.length} saved profile skills.`,
    items: sorted,
    insufficientContext: false,
    isOutdated: false,
    generatedAt: new Date().toISOString(),
    mode: "demo",
  };
}

export function generateDemoRoadmap(input: {
  profile: StudentProfile;
  skillGap?: SkillGapAnalysis | null;
  projects?: PortfolioProject[];
  weeklyHoursBudget?: number;
  preservedCompletedTasks?: RoadmapTask[];
  previousGoal?: string;
}): CareerRoadmap {
  const {
    profile,
    skillGap,
    projects = [],
    weeklyHoursBudget = 9,
    preservedCompletedTasks = [],
    previousGoal,
  } = input;

  const goal = profile.careerGoal.trim() || "Target Career";
  const now = new Date();
  const startDate = now.toISOString().slice(0, 10);
  const targetEndDate = new Date(now.getTime() + 90 * 86400000)
    .toISOString()
    .slice(0, 10);

  const priorityGaps = [...(skillGap?.items ?? [])]
    .filter((i) => i.status !== "mastered")
    .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0));

  const fallbackSkills =
    priorityGaps.length > 0
      ? priorityGaps.map((g) => g.skill)
      : [
          ...profile.technicalSkills.map((s) => s.name),
          ...profile.softSkills.map((s) => s.name),
        ].slice(0, 4);

  const gap1 = fallbackSkills[0] ?? `${goal} Core Fundamentals`;
  const gap2 = fallbackSkills[1] ?? `${goal} Backend & Data`;
  const gap3 = fallbackSkills[2] ?? "System Design & Testing";
  const gap4 = fallbackSkills[3] ?? "Technical Communication";

  const activeProject =
    projects.find((p) => p.saved && p.status !== "completed") ??
    projects.find((p) => p.saved) ??
    null;
  const projectLabel = activeProject
    ? activeProject.title
    : `${goal} Flagship Build`;

  const completedTitles = new Set(
    preservedCompletedTasks.map((t) => t.title.toLowerCase())
  );

  const makeTask = (
    id: string,
    title: string,
    description: string,
    category: RoadmapTask["category"],
    estimatedMinutes: number,
    priority: RoadmapTask["priority"],
    relatedSkill: string,
    exerciseOrResource: string,
    relatedProjectId?: string
  ): RoadmapTask => ({
    id,
    title: completedTitles.has(title.toLowerCase())
      ? `${title} (Advanced Follow-up)`
      : title,
    description,
    category,
    estimatedMinutes: Math.min(90, Math.max(30, estimatedMinutes)),
    priority,
    relatedSkill,
    relatedProjectId,
    resourceTitle: `${relatedSkill} Practice Guide`,
    exerciseOrResource,
    completed: false,
  });

  const weekDateRange = (weekNum: number): string => {
    const startDay = (weekNum - 1) * 7 + 1;
    const endDay = Math.min(90, weekNum * 7);
    return `Days ${startDay}–${endDay}`;
  };

  const month1Weeks: RoadmapWeek[] = [
    {
      weekNumber: 1,
      dateRange: weekDateRange(1),
      milestoneTitle: `Core Concepts in ${gap1}`,
      focusArea: gap1,
      objective: `Close baseline gaps in ${gap1} for ${goal}.`,
      skillsCovered: [gap1],
      expectedOutcome: `Working small implementation demonstrating ${gap1}.`,
      estimatedHours: Math.min(weeklyHoursBudget, 8),
      completionCriteria: `Complete both ${gap1} foundation tasks and verify output.`,
      tasks: [
        makeTask(
          "gen-m1-w1-t1",
          `Build foundational drill in ${gap1}`,
          `Study core patterns of ${gap1} and implement a focused practice module tailored to ${goal}.`,
          "Learning",
          55,
          "high",
          gap1,
          `Read official ${gap1} concepts and write a small reproducible example.`
        ),
        makeTask(
          "gen-m1-w1-t2",
          `Complete hands-on exercise for ${gap1}`,
          `Apply ${gap1} to solve a realistic scenario without copying boilerplate.`,
          "Practice",
          60,
          "high",
          gap1,
          `Write 3 test assertions validating edge cases in your ${gap1} drill.`
        ),
      ],
    },
    {
      weekNumber: 2,
      dateRange: weekDateRange(2),
      milestoneTitle: `Deepening ${gap1} & ${gap2}`,
      focusArea: gap2,
      objective: `Connect ${gap1} with ${gap2} in realistic workflows.`,
      skillsCovered: [gap1, gap2],
      expectedOutcome: `Integrated prototype combining ${gap1} and ${gap2}.`,
      estimatedHours: Math.min(weeklyHoursBudget, 8),
      completionCriteria: "Integration script runs cleanly end-to-end.",
      tasks: [
        makeTask(
          "gen-m1-w2-t1",
          `Implement core workflow in ${gap2}`,
          `Practice key ${gap2} techniques prioritized by your Skill Gap Analysis.`,
          "Practice",
          60,
          "high",
          gap2,
          `Build a standalone ${gap2} exercise with structured input/output validation.`
        ),
        makeTask(
          "gen-m1-w2-t2",
          `Self-assess Week 1–2 progress on ${gap1}`,
          `Review mistakes and update your proficiency rating if confidence improved.`,
          "Assessment",
          40,
          "medium",
          gap1,
          "Complete a 5-question self-audit and document key takeaways."
        ),
      ],
    },
    {
      weekNumber: 3,
      dateRange: weekDateRange(3),
      milestoneTitle: `Applied ${gap2} Architecture`,
      focusArea: gap2,
      objective: `Solidify data flow, error handling, and reliability in ${gap2}.`,
      skillsCovered: [gap2],
      expectedOutcome: "Cleanly structured backend/data layer with validation.",
      estimatedHours: Math.min(weeklyHoursBudget, 9),
      completionCriteria: "Error and edge-case tests pass without unhandled crashes.",
      tasks: [
        makeTask(
          "gen-m1-w3-t1",
          `Add schema validation & error handling to ${gap2}`,
          `Harden your ${gap2} exercise against malformed inputs and network failures.`,
          "Practice",
          55,
          "high",
          gap2,
          "Write negative test cases verifying graceful error messages."
        ),
      ],
    },
    {
      weekNumber: 4,
      dateRange: weekDateRange(4),
      milestoneTitle: `Month 1 Checkpoint & ${gap3} Prep`,
      focusArea: gap3,
      objective: `Consolidate Month 1 foundations and set up ${gap3}.`,
      skillsCovered: [gap1, gap2, gap3],
      expectedOutcome: "Foundation milestone checkpoint complete.",
      estimatedHours: Math.min(weeklyHoursBudget, 8),
      completionCriteria: "Month 1 checkpoint passed and next project environment ready.",
      tasks: [
        makeTask(
          "gen-m1-w4-t1",
          `Month 1 diagnostic & ${gap3} setup`,
          `Review completed Month 1 fundamentals and scaffold tooling for ${gap3}.`,
          "Assessment",
          50,
          "medium",
          gap3,
          `Prepare clean starter structure for Month 2 project work.`
        ),
      ],
    },
  ];

  const month2Weeks: RoadmapWeek[] = [
    {
      weekNumber: 5,
      dateRange: weekDateRange(5),
      milestoneTitle: `Kickoff: ${projectLabel}`,
      focusArea: gap1,
      objective: `Scope and scaffold core architecture for ${projectLabel}.`,
      skillsCovered: [gap1, gap2],
      expectedOutcome: "Working project skeleton with core data models.",
      estimatedHours: Math.min(weeklyHoursBudget, 9),
      completionCriteria: "Core module runs locally with clean TypeScript/code structure.",
      tasks: [
        makeTask(
          "gen-m2-w5-t1",
          `Scaffold core module for ${projectLabel}`,
          `Translate your ${goal} skill gaps into a concrete milestone inside ${projectLabel}.`,
          "Project",
          75,
          "high",
          gap1,
          `Implement the primary workflow and verify locally.`,
          activeProject?.id
        ),
      ],
    },
    {
      weekNumber: 6,
      dateRange: weekDateRange(6),
      milestoneTitle: `Core Feature Implementation (${gap2})`,
      focusArea: gap2,
      objective: `Ship the primary ${gap2} feature inside ${projectLabel}.`,
      skillsCovered: [gap2],
      expectedOutcome: "End-to-end functional flow working with real inputs.",
      estimatedHours: Math.min(weeklyHoursBudget, 9),
      completionCriteria: "Primary feature works across happy and error paths.",
      tasks: [
        makeTask(
          "gen-m2-w6-t1",
          `Build ${gap2} integration in ${projectLabel}`,
          `Connect persistence, validation, and user-facing feedback states.`,
          "Project",
          75,
          "high",
          gap2,
          "Verify reload persistence and inspect network responses.",
          activeProject?.id
        ),
      ],
    },
    {
      weekNumber: 7,
      dateRange: weekDateRange(7),
      milestoneTitle: `Testing & Reliability (${gap3})`,
      focusArea: gap3,
      objective: `Add automated tests and reliability checks to ${projectLabel}.`,
      skillsCovered: [gap3],
      expectedOutcome: "Automated smoke and edge-case verification passing.",
      estimatedHours: Math.min(weeklyHoursBudget, 8),
      completionCriteria: "Key user journeys pass automated checks.",
      tasks: [
        makeTask(
          "gen-m2-w7-t1",
          `Write automated verification for ${projectLabel}`,
          `Practice ${gap3} by adding smoke and validation tests to your project.`,
          "Practice",
          65,
          "high",
          gap3,
          "Cover primary happy path, invalid input, and persistence checks.",
          activeProject?.id
        ),
      ],
    },
    {
      weekNumber: 8,
      dateRange: weekDateRange(8),
      milestoneTitle: `Performance & Edge-Case Hardening`,
      focusArea: gap3,
      objective: `Benchmark, debug, and refine ${projectLabel} usability.`,
      skillsCovered: [gap1, gap3],
      expectedOutcome: "Measured performance improvements and cleaner UX.",
      estimatedHours: Math.min(weeklyHoursBudget, 8),
      completionCriteria: "Zero console errors and verified mobile responsiveness.",
      tasks: [
        makeTask(
          "gen-m2-w8-t1",
          `Audit mobile layout & error handling in ${projectLabel}`,
          `Test desktop and mobile screens and resolve layout or console issues.`,
          "Practice",
          55,
          "medium",
          gap3,
          "Test at 390px and 1280px viewports and log findings.",
          activeProject?.id
        ),
      ],
    },
    {
      weekNumber: 9,
      dateRange: weekDateRange(9),
      milestoneTitle: `Deployment & Production Verification`,
      focusArea: gap3,
      objective: `Deploy ${projectLabel} cleanly with environment isolation.`,
      skillsCovered: [gap3],
      expectedOutcome: "Live deployable build with verified health check.",
      estimatedHours: Math.min(weeklyHoursBudget, 9),
      completionCriteria: "Production build passes and secrets stay server-side.",
      tasks: [
        makeTask(
          "gen-m2-w9-t1",
          `Package & verify production build of ${projectLabel}`,
          `Confirm clean production build, environment template, and live route checks.`,
          "Project",
          70,
          "high",
          gap3,
          "Run typecheck, lint, production build, and HTTP route checks.",
          activeProject?.id
        ),
      ],
    },
  ];

  const month3Weeks: RoadmapWeek[] = [
    {
      weekNumber: 10,
      dateRange: weekDateRange(10),
      milestoneTitle: `GitHub Case Study & Architecture Docs`,
      focusArea: gap4,
      objective: `Present ${projectLabel} cleanly for recruiters and engineering reviewers.`,
      skillsCovered: [gap4],
      expectedOutcome: "Polished README with architecture overview and demo evidence.",
      estimatedHours: Math.min(weeklyHoursBudget, 7),
      completionCriteria: "README includes problem, architecture, setup, and screenshots.",
      tasks: [
        makeTask(
          "gen-m3-w10-t1",
          `Publish architecture README for ${projectLabel}`,
          `Document system design decisions, trade-offs, and verified metrics.`,
          "Career Preparation",
          60,
          "medium",
          gap4,
          "Include clear setup steps and non-secret `.env.example`.",
          activeProject?.id
        ),
      ],
    },
    {
      weekNumber: 11,
      dateRange: weekDateRange(11),
      milestoneTitle: `Resume Tailoring for ${goal}`,
      focusArea: "Career Preparation",
      objective: `Align resume bullets with ${goal} role expectations.`,
      skillsCovered: [gap4],
      expectedOutcome: "Reviewed 1-page resume highlighting measurable project outcomes.",
      estimatedHours: Math.min(weeklyHoursBudget, 7),
      completionCriteria: "Every project bullet specifies stack + action + outcome.",
      tasks: [
        makeTask(
          "gen-m3-w11-t1",
          `Tailor resume bullets for ${goal}`,
          `Refine experience and project descriptions based on your latest skills and builds.`,
          "Career Preparation",
          55,
          "high",
          gap4,
          "Audit bullets for clarity, measurable impact, and honesty."
        ),
      ],
    },
    {
      weekNumber: 12,
      dateRange: weekDateRange(12),
      milestoneTitle: `Technical & Behavioural Mock Interviews`,
      focusArea: goal,
      objective: `Practice live problem solving and architecture explanations for ${goal}.`,
      skillsCovered: [gap1, gap3, gap4],
      expectedOutcome: "Completed timed mock interviews with clear improvement notes.",
      estimatedHours: Math.min(weeklyHoursBudget, 9),
      completionCriteria: "3 timed mock interview sessions reviewed.",
      tasks: [
        makeTask(
          "gen-m3-w12-t1",
          `Complete timed ${goal} mock interview practice`,
          `Explain ${projectLabel} trade-offs and solve core technical questions under time limits.`,
          "Assessment",
          75,
          "high",
          gap4,
          "Practice 2-minute STAR stories and architecture walkthroughs."
        ),
      ],
    },
    {
      weekNumber: 13,
      dateRange: weekDateRange(13),
      milestoneTitle: `Final Readiness Audit & Applications`,
      focusArea: "Career Preparation",
      objective: `Verify final readiness score and launch targeted role applications.`,
      skillsCovered: [gap4],
      expectedOutcome: "Updated Skill Gap readiness and active opportunity pipeline.",
      estimatedHours: Math.min(weeklyHoursBudget, 6),
      completionCriteria: "Final skill review completed and applications tracked.",
      tasks: [
        makeTask(
          "gen-m3-w13-t1",
          `Final ${goal} readiness check & targeted applications`,
          `Re-run Skill Gap Analysis, confirm GitHub portfolio links, and apply intentionally.`,
          "Career Preparation",
          55,
          "high",
          gap4,
          "Verify all portfolio links and track applications in Opportunities."
        ),
      ],
    },
  ];

  const phases: RoadmapPhase[] = [
    {
      monthNumber: 1,
      title: "Month 1 — Foundation",
      objective: `Close high-priority gaps (${gap1}, ${gap2}) and establish reliable engineering fundamentals.`,
      weeks: month1Weeks,
    },
    {
      monthNumber: 2,
      title: "Month 2 — Practical Application",
      objective: `Build and test ${projectLabel} through hands-on implementation and deployment.`,
      weeks: month2Weeks,
    },
    {
      monthNumber: 3,
      title: "Month 3 — Career Readiness",
      objective: `Polish GitHub portfolio evidence, tailor resume, and prepare for ${goal} interviews.`,
      weeks: month3Weeks,
    },
  ];

  return {
    targetCareer: goal,
    previousGoal,
    startDate,
    targetEndDate,
    currentWeekNumber: 1,
    weeklyHoursBudget,
    generatedAt: now.toISOString(),
    phases,
    mode: "demo",
    isOutdated: false,
    adaptationNote:
      preservedCompletedTasks.length > 0
        ? `Adapted for ${goal} while preserving ${preservedCompletedTasks.length} previously completed task(s).`
        : undefined,
    preservedCompletedTasks,
  };
}

export function generateDemoProjects(input: {
  profile: StudentProfile;
  skillGap?: SkillGapAnalysis | null;
  existingProjects?: PortfolioProject[];
}): PortfolioProject[] {
  const { profile, skillGap, existingProjects = [] } = input;
  const goal = profile.careerGoal.trim() || "Software Engineer";
  const existingTitles = new Set(
    existingProjects.map((p) => p.title.toLowerCase())
  );

  const gaps = [...(skillGap?.items ?? [])]
    .filter((i) => i.status !== "mastered")
    .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0))
    .map((i) => i.skill);

  const gap1 = gaps[0] ?? "System Design & APIs";
  const gap2 = gaps[1] ?? "Automated Testing";
  const topTech =
    profile.technicalSkills[0]?.name ?? "TypeScript";
  const secondTech =
    profile.technicalSkills[1]?.name ?? "Python";

  const timestamp = Date.now();
  const candidates: PortfolioProject[] = [
    {
      id: `demo-proj-${timestamp}-1`,
      title: `SkillBridge: ${gap1} Readiness Lab`,
      problemStatement: `Students aiming for ${goal} struggle to bridge theory into verifiable implementation evidence for ${gap1}.`,
      realWorldUseCase: `Interactive sandbox and benchmark suite practicing ${gap1} with automated validation.`,
      careerMatchReason: `Directly targets your highest-priority gap (${gap1}) while reinforcing ${topTech}.`,
      difficulty: "beginner",
      estimatedDuration: "1–2 weeks",
      techStack: [topTech, "TypeScript", "Next.js", "Zod"],
      skillsPracticed: [gap1, topTech],
      features: [
        `Guided ${gap1} configuration validator with live error hints`,
        "Exportable JSON readiness summary for portfolio READMEs",
      ],
      implementationSteps: [
        `Design core ${gap1} validation rules`,
        "Build responsive web form with clear state feedback",
        "Write unit tests covering invalid edge cases",
      ],
      milestones: [
        {
          id: `ms-${timestamp}-1a`,
          title: `Core ${gap1} validator & schema`,
          completed: false,
          tasks: [
            { id: `t-${timestamp}-1a1`, title: "Define Zod input/output contracts", completed: false },
            { id: `t-${timestamp}-1a2`, title: "Build diagnostic feedback view", completed: false },
          ],
        },
        {
          id: `ms-${timestamp}-1b`,
          title: "Testing & README showcase",
          completed: false,
          tasks: [
            { id: `t-${timestamp}-1b1`, title: "Add edge-case test suite", completed: false },
            { id: `t-${timestamp}-1b2`, title: "Document setup and examples", completed: false },
          ],
        },
      ],
      expectedOutcome: `Provides concrete, testable evidence of ${gap1} competence for ${goal} roles.`,
      githubSuggestions: [
        "Include before/after validation screenshots in README.md",
        "Add clean test command instructions",
      ],
      status: "idea",
      saved: false,
      mode: "demo",
    },
    {
      id: `demo-proj-${timestamp}-2`,
      title: `TraceBench: ${goal} Workflow Evaluator`,
      problemStatement: `Teams shipping ${goal} features lack lightweight visibility into accuracy, latency, and regressions across iterations.`,
      realWorldUseCase: `Evaluation dashboard comparing prompt/model or API versions against golden test cases.`,
      careerMatchReason: `Combines ${topTech} and ${secondTech} while closing ${gap1} and ${gap2}.`,
      difficulty: "intermediate",
      estimatedDuration: "2–3 weeks",
      techStack: [topTech, secondTech, "Recharts", "SQLite / Postgres"],
      skillsPracticed: [gap1, gap2, secondTech],
      features: [
        "Upload golden dataset JSON/CSV and run automated evaluation passes",
        "Compare baseline vs. candidate latency and pass rates",
      ],
      implementationSteps: [
        "Implement dataset runner and metric aggregator",
        "Render side-by-side comparison charts",
        "Package with reproducible sample fixtures",
      ],
      milestones: [
        {
          id: `ms-${timestamp}-2a`,
          title: "Evaluation runner & metric storage",
          completed: false,
          tasks: [
            { id: `t-${timestamp}-2a1`, title: "Build batch runner with timeout handling", completed: false },
            { id: `t-${timestamp}-2a2`, title: "Compute pass rate & p95 latency", completed: false },
          ],
        },
        {
          id: `ms-${timestamp}-2b`,
          title: "Comparison UI & automated tests",
          completed: false,
          tasks: [
            { id: `t-${timestamp}-2b1`, title: "Build Recharts delta chart", completed: false },
            { id: `t-${timestamp}-2b2`, title: "Verify persistence across reload", completed: false },
          ],
        },
      ],
      expectedOutcome: `Demonstrates rigorous engineering measurement valued in ${goal} interviews.`,
      githubSuggestions: [
        "Publish sample eval fixture JSON so reviewers can run locally in 1 command",
      ],
      status: "idea",
      saved: false,
      mode: "demo",
    },
    {
      id: `demo-proj-${timestamp}-3`,
      title: `ScaleGate: Resilient ${goal} Worker & Gateway`,
      problemStatement: `Synchronous API endpoints timeout under burst load without queued workers, retries, and observability.`,
      realWorldUseCase: `Production-style async task gateway with idempotency keys, dead-letter retries, and Cloud Run readiness.`,
      careerMatchReason: `Stretches ${profile.name} into system architecture and reliability for ${goal} roles.`,
      difficulty: "advanced",
      estimatedDuration: "3–4 weeks",
      techStack: ["Node.js", "TypeScript", "Docker", "Cloud Run", "Redis"],
      skillsPracticed: [gap1, gap2, "Technical Communication"],
      features: [
        "Idempotent job submission API with status polling",
        "Exponential backoff retry worker and health endpoint",
      ],
      implementationSteps: [
        "Build stateless API + queue worker contract",
        "Add multi-stage Dockerfile and health checks",
        "Document architecture & load test results",
      ],
      milestones: [
        {
          id: `ms-${timestamp}-3a`,
          title: "Queue gateway & retry policy",
          completed: false,
          tasks: [
            { id: `t-${timestamp}-3a1`, title: "Implement idempotency key store", completed: false },
            { id: `t-${timestamp}-3a2`, title: "Add exponential backoff retry loop", completed: false },
          ],
        },
        {
          id: `ms-${timestamp}-3b`,
          title: "Containerization & Architecture RFC",
          completed: false,
          tasks: [
            { id: `t-${timestamp}-3b1`, title: "Write multi-stage Dockerfile", completed: false },
            { id: `t-${timestamp}-3b2`, title: "Write architecture trade-offs README", completed: false },
          ],
        },
      ],
      expectedOutcome: `Standout architecture portfolio piece demonstrating reliability under load.`,
      githubSuggestions: [
        "Include sequence diagram showing retry & dead-letter flow",
      ],
      status: "idea",
      saved: false,
      mode: "demo",
    },
  ];

  return candidates.map((proj, idx) =>
    existingTitles.has(proj.title.toLowerCase())
      ? { ...proj, title: `${proj.title} (v${idx + 2})` }
      : proj
  );
}

export function generateDemoOpportunityFit(input: {
  profile: StudentProfile;
  skillGap?: SkillGapAnalysis | null;
  opportunity: OpportunityItem;
}): OpportunityFitAnalysis {
  const { profile, skillGap, opportunity } = input;
  const studentSkills = [
    ...profile.technicalSkills,
    ...profile.softSkills,
  ];
  const oppText = [
    opportunity.title,
    opportunity.description ?? "",
    opportunity.eligibility,
    ...opportunity.tags,
  ]
    .join(" ")
    .toLowerCase();

  const matchingSkills: string[] = [];
  for (const s of studentSkills) {
    const tokens = s.name
      .toLowerCase()
      .split(/[\s&/,]+/)
      .filter((t) => t.length >= 2);
    if (tokens.some((tok) => oppText.includes(tok))) {
      matchingSkills.push(`${s.name} (${s.proficiency}%)`);
    }
  }

  const gapSkills = (skillGap?.items ?? [])
    .filter((i) => i.status !== "mastered")
    .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0))
    .slice(0, 3)
    .map((i) => i.skill);

  const eligibilityConcerns: string[] = [];
  if (!opportunity.eligibility.trim()) {
    eligibilityConcerns.push(
      "Eligibility criteria were not provided — verify degree, graduation year, and location requirements before applying."
    );
  } else if (opportunity.isSampleData) {
    eligibilityConcerns.push(
      "This is a sample placeholder listing; confirm real eligibility and deadlines on the official organizer portal."
    );
  }

  if (
    opportunity.eligibility.toLowerCase().includes("graduate") &&
    profile.educationLevel === "High School"
  ) {
    eligibilityConcerns.push(
      `Listing mentions graduate/college eligibility while your profile lists "${profile.educationLevel}".`
    );
  }

  const baseScore = Math.min(
    90,
    Math.max(48, 52 + matchingSkills.length * 10 - gapSkills.length * 3)
  );

  return {
    fitScore: baseScore,
    matchingSkills:
      matchingSkills.length > 0
        ? matchingSkills
        : studentSkills.slice(0, 2).map((s) => `${s.name} (transferable)`),
    missingSkills:
      gapSkills.length > 0
        ? gapSkills
        : ["Role-specific domain depth (verify against job description)"],
    eligibilityConcerns,
    assessmentReasons: [
      `Evaluated against ${profile.name}'s ${profile.degree} (${profile.branch}, ${profile.academicYear}) targeting ${profile.careerGoal}.`,
      matchingSkills.length > 0
        ? `Direct overlap found with ${matchingSkills.length} saved skill(s) in your profile.`
        : "Limited direct keyword overlap — review the role description and tailor your project highlights.",
    ],
    recommendedPrepSteps: [
      `Highlight ${profile.projectsSummary[0] || "your strongest saved project"} with measurable outcomes.`,
      gapSkills[0]
        ? `Complete 1–2 focused roadmap tasks on ${gapSkills[0]} before submitting.`
        : "Review official requirements and prepare 2 STAR stories.",
    ],
    mode: "demo",
    evaluatedAt: new Date().toISOString(),
  };
}

export function generateDemoAgentReply(input: {
  profile: StudentProfile;
  skillGap?: SkillGapAnalysis | null;
  roadmap?: CareerRoadmap | null;
  projects?: PortfolioProject[];
  opportunities?: OpportunityItem[];
  applications?: OpportunityApplication[];
  userMessage: string;
}): {
  reply: string;
  suggestedActions: AgentActionLink[];
  proposedActions: AgentProposedAction[];
} {
  const {
    profile,
    skillGap,
    roadmap,
    projects = [],
    opportunities = [],
    applications = [],
    userMessage,
  } = input;

  const q = userMessage.toLowerCase();
  const goal = profile.careerGoal.trim() || "your target role";
  const topGaps = [...(skillGap?.items ?? [])]
    .filter((i) => i.status !== "mastered")
    .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0));
  const topGap = topGaps[0];
  const roadmapStats = computeRoadmapStats(roadmap ?? null);
  const nextTask = roadmapStats.weeklyTasks.find((t) => !t.completed);
  const activeProject = projects.find(
    (p) => p.saved && p.status === "in_progress"
  );
  const savedCount = projects.filter((p) => p.saved).length;

  const oppMap = new Map(opportunities.map((o) => [o.id, o]));
  const trackedSummary = applications
    .map((a) => {
      const o = oppMap.get(a.opportunityId);
      return o ? `${o.title} @ ${o.organization} (${a.status})` : null;
    })
    .filter(Boolean);

  const proposedActions: AgentProposedAction[] = [];

  if (
    q.includes("add") &&
    (q.includes("task") || q.includes("roadmap")) &&
    roadmap
  ) {
    const targetSkill = topGap?.skill ?? profile.technicalSkills[0]?.name;
    proposedActions.push({
      id: `prop-task-${Date.now()}`,
      type: "add_roadmap_task",
      title: `Add Week ${roadmapStats.currentWeekNumber} task: Practice ${targetSkill ?? goal}`,
      summary: `Adds a 45-minute focused task for ${targetSkill ?? goal} into Week ${roadmapStats.currentWeekNumber}.`,
      targetRoute: "/roadmap",
      status: "pending",
      payload: {
        weekNumber: roadmapStats.currentWeekNumber,
        taskTitle: `Focused practice: ${targetSkill ?? goal}`,
        taskDescription: `Build a small reproducible exercise closing your gap in ${targetSkill ?? goal}.`,
        estimatedMinutes: 45,
        relatedSkill: targetSkill,
      },
    });
  }

  if (q.includes("skill") || q.includes("learn") || q.includes("today")) {
    const lines = [
      `Based on your **${goal}** profile (${profile.degree} in ${profile.branch}), here is your highest-leverage focus today:`,
      "",
      topGap
        ? `- **Priority Skill Gap:** **${topGap.skill}** is currently **${topGap.currentRating ?? levelToRating(topGap.currentLevel)}/5** vs **${topGap.requiredRating ?? levelToRating(topGap.requiredLevel)}/5** target.`
        : `- **Skills:** Add or run Skill Gap Analysis to benchmark your current ratings.`,
      nextTask
        ? `- **Next Pending Roadmap Task (Week ${roadmapStats.currentWeekNumber}):** *${nextTask.title}* (~${nextTask.estimatedMinutes} min).`
        : `- **Roadmap:** ${roadmapStats.completedTasksCount}/${roadmapStats.totalTasksCount} tasks completed.`,
      activeProject
        ? `- **Active Project:** Continue **${activeProject.title}** (${(activeProject.milestones ?? []).filter((m) => !m.completed).length} unfinished milestones).`
        : "",
    ].filter(Boolean);

    return {
      reply: lines.join("\n"),
      suggestedActions: [
        { label: "Open Skill Gap Analysis", route: "/skills" },
        { label: "Open 90-Day Roadmap", route: "/roadmap" },
      ],
      proposedActions,
    };
  }

  if (q.includes("roadmap") || q.includes("overdue") || q.includes("progress")) {
    const reply = [
      `### Roadmap Progress for ${goal}`,
      `- **Completed:** ${roadmapStats.completedTasksCount} of ${roadmapStats.totalTasksCount} tasks (${roadmapStats.roadmapCompletionPercent}%)`,
      `- **Active Week:** Week ${roadmapStats.currentWeekNumber}`,
      `- **Overdue Tasks:** ${roadmapStats.overdueTasksCount}`,
      nextTask
        ? `- **Recommended Next Task:** **${nextTask.title}** (${nextTask.estimatedMinutes} min)`
        : "- All tasks in the current week are complete!",
    ].join("\n");

    return {
      reply,
      suggestedActions: [{ label: "Manage Roadmap", route: "/roadmap" }],
      proposedActions,
    };
  }

  if (q.includes("project") || q.includes("portfolio")) {
    const reply = [
      `### Project & Portfolio Guidance`,
      `You currently have **${savedCount} saved project(s)** in CareerOS.`,
      activeProject
        ? `- **In Progress:** **${activeProject.title}** — finish its remaining milestones before starting a brand-new build.`
        : `- No project is currently in progress. Consider picking or generating a build targeting **${topGap?.skill ?? goal}**.`,
      `- **Portfolio Tip:** Add your verified GitHub repository URL and architecture notes inside the Project Workspace once milestones are done.`,
    ].join("\n");

    return {
      reply,
      suggestedActions: [{ label: "Open Project Builder", route: "/projects" }],
      proposedActions,
    };
  }

  if (
    q.includes("opportunit") ||
    q.includes("intern") ||
    q.includes("job") ||
    q.includes("apply")
  ) {
    const reply = [
      `### Opportunity & Application Context`,
      trackedSummary.length > 0
        ? `- **Tracked Applications:** ${trackedSummary.join("; ")}`
        : "- You have no tracked applications yet. Add real roles or evaluate fit in Opportunities.",
      topGap
        ? `- **Key Gap to Address Before Applying:** **${topGap.skill}** (${topGap.currentRating ?? levelToRating(topGap.currentLevel)}/5 vs ${topGap.requiredRating ?? levelToRating(topGap.requiredLevel)}/5).`
        : "",
      "- Note: Preloaded sample listings are placeholders — verify eligibility and deadlines on official portals or add real listings you find.",
    ]
      .filter(Boolean)
      .join("\n");

    return {
      reply,
      suggestedActions: [{ label: "Open Opportunities", route: "/opportunities" }],
      proposedActions,
    };
  }

  const defaultReply = [
    `Here is where things stand for **${profile.name}** targeting **${goal}**:`,
    "",
    `- **Skill Readiness:** ${skillGap?.readinessScore ?? "Not analyzed"}%${topGap ? ` (top gap: **${topGap.skill}**)` : ""}`,
    `- **90-Day Roadmap:** ${roadmapStats.completedTasksCount}/${roadmapStats.totalTasksCount} tasks completed (${roadmapStats.roadmapCompletionPercent}%)`,
    `- **Saved Projects:** ${savedCount}${activeProject ? ` (active: **${activeProject.title}**)` : ""}`,
    trackedSummary.length > 0
      ? `- **Applications:** ${trackedSummary.slice(0, 2).join("; ")}`
      : "",
    "",
    "Ask me for a **Weekly Action Plan**, **Resume Review**, or **Mock Interview** anytime.",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    reply: defaultReply,
    suggestedActions: [
      { label: "Review Skill Gaps", route: "/skills" },
      { label: "Open 90-Day Roadmap", route: "/roadmap" },
    ],
    proposedActions,
  };
}

export function generateDemoWeeklyPlan(input: {
  profile: StudentProfile;
  skillGap?: SkillGapAnalysis | null;
  roadmap?: CareerRoadmap | null;
  projects?: PortfolioProject[];
  weeklyHoursBudget?: number;
}): WeeklyActionPlan {
  const {
    profile,
    skillGap,
    roadmap,
    projects = [],
    weeklyHoursBudget = 9,
  } = input;

  const goal = profile.careerGoal.trim() || "Target Career";
  const topGaps = [...(skillGap?.items ?? [])]
    .filter((i) => i.status !== "mastered")
    .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0));
  const gap1 = topGaps[0]?.skill ?? "Core System Design";
  const gap2 = topGaps[1]?.skill ?? "Technical Testing";
  const activeProj = projects.find((p) => p.saved && p.status === "in_progress");
  const stats = computeRoadmapStats(roadmap ?? null);

  return {
    weeklyObjective: `Advance ${goal} readiness within ${weeklyHoursBudget} hrs by tackling ${gap1} and moving active builds forward.`,
    actions: [
      {
        id: `wp-${Date.now()}-1`,
        title: `Focused architecture drill: ${gap1}`,
        description: `Build a small reproducible exercise targeting your ${gap1} gap without repeating already mastered skills.`,
        estimatedMinutes: 60,
        priority: "high",
        relatedSkillOrProject: gap1,
        expectedOutcome: `Measurable progress on ${gap1} for Week ${stats.currentWeekNumber}.`,
      },
      {
        id: `wp-${Date.now()}-2`,
        title: activeProj
          ? `Complete next milestone in ${activeProj.title}`
          : `Scope a portfolio mini-milestone for ${goal}`,
        description: activeProj
          ? `Ship one unchecked milestone task in ${activeProj.title} and document progress.`
          : `Create a concrete project milestone practicing ${gap2}.`,
        estimatedMinutes: 75,
        priority: "high",
        relatedSkillOrProject: activeProj ? activeProj.title : gap2,
        expectedOutcome: "Visible portfolio progress ready for GitHub.",
      },
      {
        id: `wp-${Date.now()}-3`,
        title: `Timed practice on ${gap2}`,
        description: `Write automated verification or structured practice cases covering ${gap2}.`,
        estimatedMinutes: 50,
        priority: "medium",
        relatedSkillOrProject: gap2,
        expectedOutcome: "Higher confidence in implementation reliability.",
      },
      {
        id: `wp-${Date.now()}-4`,
        title: `15-minute Mock Interview & Resume Bullet Check`,
        description: `Run one ${goal} mock question and refine one project bullet with real observed metrics.`,
        estimatedMinutes: 35,
        priority: "medium",
        relatedSkillOrProject: goal,
        expectedOutcome: "Sharper technical articulation for applications.",
      },
    ],
    generatedAt: new Date().toISOString(),
    mode: "demo",
    insufficientContext: false,
  };
}

export function generateDemoResumeReview(input: {
  profile: StudentProfile;
  resumeText: string;
  targetRole: string;
  skillGap?: SkillGapAnalysis | null;
}): ResumeReviewResult {
  const { profile, resumeText, targetRole, skillGap } = input;
  const lines = resumeText
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^[-•*]\s*/, ""))
    .filter((l) => l.length > 15);

  const sampleBullet =
    lines[0] ||
    profile.projectsSummary[0] ||
    "Built a web application for student users";

  const missingSkills = (skillGap?.items ?? [])
    .filter((i) => i.status !== "mastered")
    .slice(0, 4)
    .map((i) => i.skill);

  return {
    targetRole,
    overallSummary: `Sample Resume Review for ${profile.name} targeting ${targetRole}. Focus on pairing concrete engineering ownership with real measurable outcomes (without fabricating metrics).`,
    strengths: [
      `Clear academic alignment (${profile.degree} in ${profile.branch}).`,
      `Relevant technical foundation in ${profile.technicalSkills.slice(0, 3).map((s) => s.name).join(", ") || "core software engineering"}.`,
    ],
    missingSkills:
      missingSkills.length > 0
        ? missingSkills
        : ["Cloud deployment evidence", "Automated testing coverage"],
    weakDescriptions: [
      "Bullets without quantified scope or concrete validation steps can look generic to technical reviewers.",
      "Ensure each project bullet names the architecture/stack and the specific problem solved.",
    ],
    improvedBullets: [
      {
        original: sampleBullet,
        improved: `Engineered ${sampleBullet} using ${profile.technicalSkills.slice(0, 2).map((s) => s.name).join(" & ") || "TypeScript"}, adding schema validation and [insert your verified user/latency metric].`,
        reason:
          "Leads with a strong action verb, specifies the technical stack, and prompts you to insert your real measured impact.",
      },
    ],
    mode: "demo",
    reviewedAt: new Date().toISOString(),
  };
}

export function generateDemoInterviewQuestion(input: {
  profile: StudentProfile;
  targetRole: string;
  difficulty: ProjectDifficulty;
  questionType: "technical" | "behavioral";
}): { question: string; focusArea: string } {
  const { profile, targetRole, difficulty, questionType } = input;
  const topSkill = profile.technicalSkills[0]?.name ?? "API design";
  const topProject =
    profile.projectsSummary[0]?.split("—")[0]?.trim() ?? "your recent project";

  if (questionType === "behavioral") {
    return {
      question: `Tell me about a challenging technical trade-off or bug you encountered while working on ${topProject}. How did you diagnose it and communicate the resolution?`,
      focusArea: "Ownership & Technical Communication",
    };
  }

  return {
    question: `[${difficulty.toUpperCase()}] For a ${targetRole} role using ${topSkill}: how would you design input validation, error handling, and fallback behavior so a user-facing AI endpoint remains reliable when an upstream model times out?`,
    focusArea: topSkill,
  };
}

export function generateDemoInterviewEval(input: {
  targetRole: string;
  studentAnswer: string;
}): MockInterviewEvaluation {
  const wordCount = input.studentAnswer.trim().split(/\s+/).filter(Boolean).length;
  const hasDetail = wordCount >= 25;

  return {
    clarityScore: hasDetail ? 4 : 2,
    correctnessScore: hasDetail ? 4 : 3,
    depthScore: wordCount >= 45 ? 4 : 2,
    strengths: [
      hasDetail
        ? "Clear structure addressing the core question directly."
        : "Concise initial response.",
    ],
    improvements: [
      "State explicit trade-offs (latency vs. reliability, schema validation, and failure modes).",
      "Anchor your explanation with a concrete example from your own project work.",
    ],
    suggestedAnswer: `A strong ${input.targetRole} answer validates inputs at the boundary (e.g., Zod), keeps credentials strictly server-side, enforces timeouts/retries with schema checks on upstream responses, and surfaces deterministic fallback states to the UI without breaking user flow.`,
    disclaimer:
      "Sample AI practice feedback — not a real employer hiring assessment.",
  };
}

const VERIFIED_OFFICIAL_DOCS: { keywords: string[]; title: string; url: string; format: LearningFormat }[] = [
  {
    keywords: ["cloud run", "docker", "system design", "container"],
    title: "Google Cloud Run Documentation",
    url: "https://cloud.google.com/run/docs/quickstarts",
    format: "Documentation",
  },
  {
    keywords: ["gemini", "llm", "prompt", "ai", "structured"],
    title: "Google Gemini API Structured Outputs",
    url: "https://ai.google.dev/gemini-api/docs/structured-output",
    format: "Documentation",
  },
  {
    keywords: ["next", "route handler", "app router", "server component"],
    title: "Next.js App Router Documentation",
    url: "https://nextjs.org/docs/app",
    format: "Documentation",
  },
  {
    keywords: ["playwright", "vitest", "testing", "e2e"],
    title: "Playwright Testing Documentation",
    url: "https://playwright.dev/docs/intro",
    format: "Tutorial",
  },
  {
    keywords: ["sql", "postgres", "vector", "database", "pgvector"],
    title: "PostgreSQL Official Documentation",
    url: "https://www.postgresql.org/docs/",
    format: "Documentation",
  },
  {
    keywords: ["react", "typescript"],
    title: "React Official Learn Guide",
    url: "https://react.dev/learn",
    format: "Tutorial",
  },
];

function matchVerifiedDocUrl(skill: string): string | undefined {
  const lower = skill.toLowerCase();
  return VERIFIED_OFFICIAL_DOCS.find((doc) =>
    doc.keywords.some((kw) => lower.includes(kw))
  )?.url;
}

export function generateDemoLearningRecommendations(input: {
  profile: StudentProfile;
  skillGap?: SkillGapAnalysis | null;
  roadmap?: CareerRoadmap | null;
  projects?: PortfolioProject[];
  learningResources?: LearningResourceItem[];
  focusSkill?: string;
  focusProject?: PortfolioProject | null;
}): {
  insufficientContext: boolean;
  missingInformationPrompt?: string;
  recommendations: LearningResourceItem[];
} {
  const totalSkills =
    input.profile.technicalSkills.length + input.profile.softSkills.length;
  if (!input.profile.careerGoal.trim() || totalSkills < 2) {
    return {
      insufficientContext: true,
      missingInformationPrompt:
        "Add at least 2 skills and choose a target career goal in Profile & Discovery so CareerOS can recommend targeted learning.",
      recommendations: [],
    };
  }

  const existingTitles = new Set(
    (input.learningResources ?? []).map((r) => r.title.toLowerCase())
  );
  const now = new Date().toISOString();
  const stamp = Date.now();
  const gaps = [...(input.skillGap?.items ?? [])]
    .filter((i) => i.status !== "mastered")
    .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0));

  const pendingTasks = (input.roadmap?.phases ?? [])
    .flatMap((p) => p.weeks)
    .flatMap((w) => w.tasks)
    .filter((t) => !t.completed);

  const activeProjects = (input.projects ?? []).filter(
    (p) => p.saved && p.status !== "completed"
  );

  const candidateSkills: {
    skill: string;
    reason: string;
    level: number;
    taskId?: string;
    projectId?: string;
  }[] = [];

  if (input.focusSkill?.trim()) {
    const matched = (input.skillGap?.items ?? []).find(
      (i) => i.skill.toLowerCase() === input.focusSkill?.trim().toLowerCase()
    );
    candidateSkills.push({
      skill: input.focusSkill.trim(),
      reason: `Requested deep-dive for ${input.profile.careerGoal}.`,
      level: matched?.currentLevel ?? 45,
      taskId: pendingTasks.find(
        (t) =>
          t.relatedSkill?.toLowerCase() === input.focusSkill?.trim().toLowerCase()
      )?.id,
      projectId: input.focusProject?.id ?? activeProjects[0]?.id,
    });
  }

  if (input.focusProject) {
    for (const tech of input.focusProject.techStack.slice(0, 2)) {
      candidateSkills.push({
        skill: tech,
        reason: `Supports your "${input.focusProject.title}" project stack.`,
        level: 50,
        projectId: input.focusProject.id,
      });
    }
  }

  for (const g of gaps) {
    if (!candidateSkills.some((c) => c.skill.toLowerCase() === g.skill.toLowerCase())) {
      const matchedTask = pendingTasks.find(
        (t) => t.relatedSkill?.toLowerCase() === g.skill.toLowerCase()
      );
      candidateSkills.push({
        skill: g.skill,
        reason: `High-priority gap (${g.currentRating ?? levelToRating(g.currentLevel)}/5 vs ${g.requiredRating ?? levelToRating(g.requiredLevel)}/5) for ${input.profile.careerGoal}.`,
        level: g.currentLevel,
        taskId: matchedTask?.id,
        projectId: activeProjects[0]?.id,
      });
    }
  }

  const recommendations: LearningResourceItem[] = [];
  const formats: LearningFormat[] = [
    "Documentation",
    "Practice",
    "Tutorial",
    "Course",
  ];

  for (let i = 0; i < candidateSkills.length && recommendations.length < 4; i++) {
    const item = candidateSkills[i];
    if (!item) continue;
    const matchedRes = (input.skillGap?.items ?? [])
      .find((g) => g.skill.toLowerCase() === item.skill.toLowerCase())
      ?.resources[0];

    const candidateTitle =
      matchedRes && !existingTitles.has(matchedRes.title.toLowerCase())
        ? matchedRes.title
        : `${item.skill}: Applied Pattern & Implementation Workshop`;

    if (existingTitles.has(candidateTitle.toLowerCase())) continue;
    existingTitles.add(candidateTitle.toLowerCase());

    const verifiedUrl = matchedRes?.url ?? matchVerifiedDocUrl(item.skill);
    const difficulty: ProjectDifficulty =
      item.level < 40 ? "beginner" : item.level < 70 ? "intermediate" : "advanced";

    recommendations.push({
      id: `lr-demo-${stamp}-${recommendations.length + 1}`,
      title: candidateTitle,
      skillCovered: item.skill,
      description: `Focused ${item.skill} study module connected to your current gap and ${input.profile.careerGoal} roadmap milestones.`,
      format: formats[recommendations.length % formats.length] ?? "Documentation",
      difficulty,
      estimatedMinutes: 45 + (recommendations.length % 3) * 15,
      whyRecommended: item.reason,
      sourceUrl: verifiedUrl,
      searchSuggestion: `${item.skill} official documentation and practical examples`,
      urlVerified: Boolean(verifiedUrl),
      source: "demo",
      status: "recommended",
      loggedMinutes: 0,
      relatedRoadmapTaskId: item.taskId,
      relatedProjectId: item.projectId,
      mode: "demo",
      createdAt: now,
      updatedAt: now,
    });
  }

  return {
    insufficientContext: false,
    recommendations,
  };
}

export function generateDemoPracticeActivity(input: {
  skill: string;
  proficiency: number;
  activityType: PracticeActivityType;
  difficulty: ProjectDifficulty;
  projectTitle?: string;
}): {
  title: string;
  prompt: string;
  hints: string[];
  durationMinutes: number;
} {
  const { skill, proficiency, activityType, difficulty, projectTitle } = input;
  const projectNote = projectTitle ? ` inside "${projectTitle}"` : "";

  const labelMap: Record<PracticeActivityType, string> = {
    topic_exercise: "Applied Exercise",
    coding_challenge: "Coding Challenge",
    concept_question: "Architecture Concept Check",
    short_assessment: "Short Skill Check",
    project_task: "Project Implementation Drill",
  };

  return {
    title: `${skill} — ${labelMap[activityType]} (${difficulty})`,
    prompt: `Working at ~${proficiency}% proficiency in ${skill}${projectNote}: describe or write the concrete implementation steps, validation boundary, and one edge-case test you would implement to verify reliability in production.`,
    hints: [
      `Call out explicit input/output types or contracts related to ${skill}.`,
      "Explain one concrete failure case and how your design detects or recovers from it.",
    ],
    durationMinutes: activityType === "short_assessment" ? 15 : 25,
  };
}

export function generateDemoPracticeEvaluation(input: {
  skill: string;
  proficiency: number;
  studentAnswer: string;
}): PracticeEvaluation {
  const words = input.studentAnswer.trim().split(/\s+/).filter(Boolean).length;
  const scorePercent = words >= 40 ? 84 : words >= 20 ? 72 : 54;
  const passed = scorePercent >= 70;
  const suggestedProficiency = passed
    ? Math.min(100, Math.max(input.proficiency, input.proficiency + 5))
    : undefined;

  return {
    scorePercent,
    passed,
    evaluationSummary: passed
      ? `Solid applied response covering core ${input.skill} reasoning.`
      : `Good start, though your ${input.skill} answer needs deeper validation and edge-case detail.`,
    explanation:
      "Strong engineering explanations explicitly pair the happy-path design with validation schemas, failure modes, and measurable verification checks.",
    correctApproach: `Define clear interface boundaries for ${input.skill}, validate inputs and external responses at runtime, handle timeout/empty states gracefully, and add an automated check covering the failure path.`,
    areasForImprovement: [
      words < 30
        ? "Expand on concrete implementation mechanisms rather than high-level summaries."
        : "Include specific trade-offs (latency, state consistency, or test coverage).",
      `Tie your ${input.skill} solution back to a measurable verification check.`,
    ],
    recommendedNextExercise: `Build a small edge-case test suite validating your ${input.skill} workflow end-to-end.`,
    suggestedProficiency,
    proficiencyConfirmed: false,
    disclaimer:
      "Sample AI practice feedback — not an official certification or employer assessment.",
  };
}
