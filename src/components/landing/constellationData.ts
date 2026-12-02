export interface ConstellationNodeData {
  id: string;
  label: string;
  tagline: string;
  description: string;
  route: string;
  position: [number, number, number];
  radius: number;
  color: string;
  isCore?: boolean;
}

export const CONSTELLATION_NODES: ConstellationNodeData[] = [
  {
    id: "goal",
    label: "CAREER GOAL",
    tagline: "Target Direction",
    description:
      "Every skill check, learning block, build, and application aligns around the role you are working toward.",
    route: "/profile?tab=discovery",
    position: [0, 0.05, 0],
    radius: 0.34,
    color: "#C8D98A",
    isCore: true,
  },
  {
    id: "skills",
    label: "Skills",
    tagline: "1–5 Readiness Benchmarks",
    description:
      "Measure current strengths and expose exact technical and soft-skill gaps against your target career.",
    route: "/skills",
    position: [-2.05, 0.95, 0.45],
    radius: 0.19,
    color: "#2E8563",
  },
  {
    id: "learning",
    label: "Learning",
    tagline: "Study & Practice Studio",
    description:
      "Close priority gaps with curated resources, personal study notes, and practical coding or concept checks.",
    route: "/learning",
    position: [-1.45, -1.05, 0.75],
    radius: 0.2,
    color: "#C8D98A",
  },
  {
    id: "roadmap",
    label: "Roadmap",
    tagline: "90-Day Weekly Execution",
    description:
      "Turn gaps and weekly hours into three adaptive monthly phases of realistic daily tasks.",
    route: "/roadmap",
    position: [0.35, 1.48, -0.55],
    radius: 0.21,
    color: "#246B50",
  },
  {
    id: "projects",
    label: "Projects",
    tagline: "Guided Build Workspace",
    description:
      "Convert theoretical skills into milestone-tracked builds anchored directly to your target stack.",
    route: "/projects",
    position: [1.95, 0.72, 0.55],
    radius: 0.2,
    color: "#D77B58",
  },
  {
    id: "portfolio",
    label: "Portfolio",
    tagline: "Verified Proof of Work",
    description:
      "Surface completed repositories, demos, and architecture notes as concrete evidence for roles.",
    route: "/projects",
    position: [2.15, -0.82, -0.4],
    radius: 0.17,
    color: "#C8D98A",
  },
  {
    id: "opportunities",
    label: "Opportunities",
    tagline: "Fit & Pipeline Tracker",
    description:
      "Evaluate internships, jobs, and hackathons honestly against your readiness and track follow-ups.",
    route: "/opportunities",
    position: [0.55, -1.42, -0.65],
    radius: 0.18,
    color: "#D77B58",
  },
  {
    id: "agent",
    label: "AI Career Agent",
    tagline: "Context-Aware Companion",
    description:
      "Synthesizes every module in real time to recommend your Next Best Action, weekly plan, and prep.",
    route: "/agent",
    position: [-0.25, -0.35, 1.65],
    radius: 0.23,
    color: "#348C6A",
  },
];

export const CONSTELLATION_EDGES: [string, string][] = [
  ["goal", "skills"],
  ["goal", "learning"],
  ["goal", "roadmap"],
  ["goal", "projects"],
  ["goal", "portfolio"],
  ["goal", "opportunities"],
  ["goal", "agent"],
  ["skills", "learning"],
  ["learning", "roadmap"],
  ["roadmap", "projects"],
  ["projects", "portfolio"],
  ["portfolio", "opportunities"],
  ["opportunities", "agent"],
  ["skills", "agent"],
];
