import {
  Bot,
  GraduationCap,
  LayoutDashboard,
  UserCheck,
  BarChart3,
  Map,
  FolderKanban,
  Briefcase,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    description: "Readiness & next actions",
  },
  {
    label: "AI Career Agent",
    href: "/agent",
    icon: Bot,
    description: "Coach, plans & interview prep",
  },
  {
    label: "Profile & Discovery",
    href: "/profile",
    icon: UserCheck,
    description: "Profile & career match",
  },
  {
    label: "Skill Gap Analysis",
    href: "/skills",
    icon: BarChart3,
    description: "Skill gaps & benchmarks",
  },
  {
    label: "90-Day Roadmap",
    href: "/roadmap",
    icon: Map,
    description: "Phases & weekly tasks",
  },
  {
    label: "Learning Hub",
    href: "/learning",
    icon: GraduationCap,
    description: "Resources & practice",
  },
  {
    label: "Project Builder",
    href: "/projects",
    icon: FolderKanban,
    description: "Scoped builds & portfolio",
  },
  {
    label: "Opportunities",
    href: "/opportunities",
    icon: Briefcase,
    description: "Role fit & applications",
  },
];
