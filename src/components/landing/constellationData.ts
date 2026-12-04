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
    tagline: "Target Role",
    description:
      "Aligns skills, learning, builds, and applications to your chosen goal.",
    route: "/profile?tab=discovery",
    position: [0, 0.05, 0],
    radius: 0.34,
    color: "#C8D98A",
    isCore: true,
  },
  {
    id: "skills",
    label: "Skills",
    tagline: "1–5 Benchmarks",
    description:
      "Measure current strengths and pinpoint exact gaps.",
    route: "/skills",
    position: [-2.05, 0.95, 0.45],
    radius: 0.19,
    color: "#2E8563",
  },
  {
    id: "learning",
    label: "Learning",
    tagline: "Study & Practice",
    description:
      "Close priority gaps with curated resources and hands-on drills.",
    route: "/learning",
    position: [-1.45, -1.05, 0.75],
    radius: 0.2,
    color: "#C8D98A",
  },
  {
    id: "roadmap",
    label: "Roadmap",
    tagline: "90-Day Sprints",
    description:
      "Turn gaps into weekly tasks across three monthly phases.",
    route: "/roadmap",
    position: [0.35, 1.48, -0.55],
    radius: 0.21,
    color: "#246B50",
  },
  {
    id: "projects",
    label: "Projects",
    tagline: "Portfolio Builds",
    description:
      "Ship scoped projects mapped directly to missing skills.",
    route: "/projects",
    position: [1.95, 0.72, 0.55],
    radius: 0.2,
    color: "#D77B58",
  },
  {
    id: "portfolio",
    label: "Portfolio",
    tagline: "Proof of Work",
    description:
      "Showcase completed builds, links, and architecture notes.",
    route: "/projects",
    position: [2.15, -0.82, -0.4],
    radius: 0.17,
    color: "#C8D98A",
  },
  {
    id: "opportunities",
    label: "Opportunities",
    tagline: "Role Fit & Tracker",
    description:
      "Check readiness fit and manage application follow-ups.",
    route: "/opportunities",
    position: [0.55, -1.42, -0.65],
    radius: 0.18,
    color: "#D77B58",
  },
  {
    id: "agent",
    label: "AI Career Agent",
    tagline: "Context Coach",
    description:
      "Guides next actions, weekly plans, resumes, and interviews.",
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
