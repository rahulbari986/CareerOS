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
    description: "Readiness overview & next actions",
  },
  {
    label: "AI Career Agent",
    href: "/agent",
    icon: Bot,
    description: "Personal coach, weekly plans & prep",
  },
  {
    label: "Profile & Discovery",
    href: "/profile",
    icon: UserCheck,
    description: "Onboarding, skills & career match",
  },
  {
    label: "Skill Gap Analysis",
    href: "/skills",
    icon: BarChart3,
    description: "Proficiency gaps & resources",
  },
  {
    label: "90-Day Roadmap",
    href: "/roadmap",
    icon: Map,
    description: "Monthly phases & daily tasks",
  },
  {
    label: "Learning Hub",
    href: "/learning",
    icon: GraduationCap,
    description: "Guided resources & practice",
  },
  {
    label: "Project Builder",
    href: "/projects",
    icon: FolderKanban,
    description: "Portfolio ideas & build tracker",
  },
  {
    label: "Opportunities",
    href: "/opportunities",
    icon: Briefcase,
    description: "Roles, resume & interview prep",
  },
];
