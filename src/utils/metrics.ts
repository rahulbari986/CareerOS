import type {
  CareerOSState,
  CareerRoadmap,
  DerivedDashboardMetrics,
  NextBestAction,
  RoadmapTask,
  SkillGapAnalysis,
  SkillGapItem,
  SkillGapStatus,
} from "@/types/career";

export function levelToRating(level: number): number {
  return Math.max(1, Math.min(5, Math.round(level / 20)));
}

export function ratingToLevel(rating: number): number {
  return Math.max(0, Math.min(100, Math.round(rating) * 20));
}

export function computeSkillStatus(
  currentLevel: number,
  requiredLevel: number
): SkillGapStatus {
  if (currentLevel >= requiredLevel) return "mastered";
  if (currentLevel >= Math.max(25, requiredLevel - 30)) return "developing";
  return "missing";
}

export function computeSkillReadinessScore(items: SkillGapItem[]): number {
  if (items.length === 0) return 0;
  const totalRatio = items.reduce((sum, item) => {
    const target = Math.max(1, item.requiredLevel);
    return sum + Math.min(1, item.currentLevel / target);
  }, 0);
  return Math.round((totalRatio / items.length) * 100);
}

export function computeRoadmapStats(roadmap: CareerRoadmap | null): {
  completedTasksCount: number;
  totalTasksCount: number;
  pendingTasksCount: number;
  overdueTasksCount: number;
  remainingMinutes: number;
  roadmapCompletionPercent: number;
  currentWeekNumber: number;
  weeklyTasks: RoadmapTask[];
} {
  if (!roadmap) {
    return {
      completedTasksCount: 0,
      totalTasksCount: 0,
      pendingTasksCount: 0,
      overdueTasksCount: 0,
      remainingMinutes: 0,
      roadmapCompletionPercent: 0,
      currentWeekNumber: 1,
      weeklyTasks: [],
    };
  }

  const allTasks: RoadmapTask[] = [];
  let firstIncompleteWeekTasks: RoadmapTask[] | null = null;
  let firstIncompleteWeekNumber = 1;
  let overdueTasksCount = 0;

  // Determine active week: explicit currentWeekNumber or first week with incomplete tasks
  const explicitWeek = roadmap.currentWeekNumber;

  for (const phase of roadmap.phases) {
    for (const week of phase.weeks) {
      for (const task of week.tasks) {
        allTasks.push(task);
        if (
          explicitWeek &&
          week.weekNumber < explicitWeek &&
          !task.completed
        ) {
          overdueTasksCount += 1;
        }
      }
      if (
        !firstIncompleteWeekTasks &&
        week.tasks.some((task) => !task.completed)
      ) {
        firstIncompleteWeekTasks = week.tasks;
        firstIncompleteWeekNumber = week.weekNumber;
      }
    }
  }

  const totalTasksCount = allTasks.length;
  const completedTasksCount = allTasks.filter((t) => t.completed).length;
  const pendingTasksCount = totalTasksCount - completedTasksCount;
  const remainingMinutes = allTasks
    .filter((t) => !t.completed)
    .reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0);

  const roadmapCompletionPercent =
    totalTasksCount === 0
      ? 0
      : Math.round((completedTasksCount / totalTasksCount) * 100);

  const activeWeekNumber = explicitWeek ?? firstIncompleteWeekNumber;
  const activeWeekObj = roadmap.phases
    .flatMap((p) => p.weeks)
    .find((w) => w.weekNumber === activeWeekNumber);

  const fallbackWeek =
    activeWeekObj?.tasks ??
    firstIncompleteWeekTasks ??
    roadmap.phases[0]?.weeks[0]?.tasks ??
    allTasks.slice(0, 4);

  return {
    completedTasksCount,
    totalTasksCount,
    pendingTasksCount,
    overdueTasksCount,
    remainingMinutes,
    roadmapCompletionPercent,
    currentWeekNumber: activeWeekNumber,
    weeklyTasks: fallbackWeek,
  };
}

export function recalculateSkillGap(
  skillGap: SkillGapAnalysis
): SkillGapAnalysis {
  const updatedItems = skillGap.items.map((item) => {
    const currentRating = levelToRating(item.currentLevel);
    const requiredRating = levelToRating(item.requiredLevel);
    const gapScore = Math.max(0, requiredRating - currentRating);
    const status = computeSkillStatus(item.currentLevel, item.requiredLevel);
    const priority =
      gapScore >= 2 ? "high" : gapScore === 1 ? "medium" : item.priority;

    return {
      ...item,
      currentRating,
      requiredRating,
      gapScore,
      status,
      priority: status === "mastered" ? ("low" as const) : priority,
    };
  });

  return {
    ...skillGap,
    items: updatedItems,
    readinessScore: computeSkillReadinessScore(updatedItems),
  };
}

export function deriveDashboardMetrics(
  state: CareerOSState
): DerivedDashboardMetrics {
  const skillItems = state.skillGap?.items ?? [];
  const profileSkills = [
    ...state.profile.technicalSkills,
    ...state.profile.softSkills,
  ];

  const skillsMasteredCount =
    skillItems.length > 0
      ? skillItems.filter((item) => item.status === "mastered").length
      : profileSkills.filter((skill) => skill.proficiency >= 75).length;

  const totalTrackedSkills =
    skillItems.length > 0 ? skillItems.length : profileSkills.length;

  const skillReadiness = state.skillGap
    ? state.skillGap.readinessScore
    : profileSkills.length > 0
      ? Math.round(
          profileSkills.reduce((sum, s) => sum + s.proficiency, 0) /
            profileSkills.length
        )
      : 0;

  const roadmapStats = computeRoadmapStats(state.roadmap);

  const savedProjectsCount = state.projects.filter((p) => p.saved).length;
  const completedProjectsCount = state.projects.filter(
    (p) => p.saved && p.status === "completed"
  ).length;
  const projectFactor =
    savedProjectsCount > 0
      ? Math.min(100, Math.round((completedProjectsCount / savedProjectsCount) * 60 + 40))
      : 20;

  // Weighted readiness derived strictly from saved student data
  const overallReadiness = Math.round(
    skillReadiness * 0.5 +
      roadmapStats.roadmapCompletionPercent * 0.35 +
      projectFactor * 0.15
  );

  const activeApplicationsCount = state.applications.filter(
    (a) => a.status !== "Rejected"
  ).length;

  const learning = state.learningResources ?? [];
  const practice = state.practiceActivities ?? [];
  const learningCompletedCount = learning.filter(
    (r) => r.status === "completed"
  ).length;
  const learningInProgressCount = learning.filter(
    (r) => r.status === "in_progress"
  ).length;
  const learningSavedCount = learning.filter(
    (r) => r.status === "saved" || r.status === "in_progress"
  ).length;
  const resourceMinutes = learning.reduce(
    (sum, r) => sum + (r.loggedMinutes || 0),
    0
  );
  const practiceCompleted = practice.filter((p) => p.completed);
  const practiceMinutes = practiceCompleted.reduce(
    (sum, p) => sum + (p.durationMinutes || 0),
    0
  );

  return {
    overallReadiness: Math.max(0, Math.min(100, overallReadiness)),
    skillsMasteredCount,
    totalTrackedSkills,
    roadmapCompletionPercent: roadmapStats.roadmapCompletionPercent,
    completedTasksCount: roadmapStats.completedTasksCount,
    totalTasksCount: roadmapStats.totalTasksCount,
    pendingTasksCount: roadmapStats.pendingTasksCount,
    overdueTasksCount: roadmapStats.overdueTasksCount,
    remainingMinutes: roadmapStats.remainingMinutes,
    currentWeekNumber: roadmapStats.currentWeekNumber,
    weeklyTasks: roadmapStats.weeklyTasks,
    savedProjectsCount,
    activeApplicationsCount,
    learningCompletedCount,
    learningInProgressCount,
    learningSavedCount,
    totalLearningMinutes: resourceMinutes + practiceMinutes,
    practiceCompletedCount: practiceCompleted.length,
  };
}

export function deriveNextLearningAction(
  state: CareerOSState
): NextBestAction {
  const resources = state.learningResources ?? [];
  const inProgress = resources.find((r) => r.status === "in_progress");
  if (inProgress) {
    return {
      title: `Continue "${inProgress.title}"`,
      whyItMatters: `Closes your ${inProgress.skillCovered} gap (${inProgress.loggedMinutes}/${inProgress.estimatedMinutes} min logged).`,
      estimatedTime: `${Math.max(15, inProgress.estimatedMinutes - inProgress.loggedMinutes)} min`,
      moduleLabel: "Learning Hub",
      route: "/learning",
    };
  }

  const saved = resources.find((r) => r.status === "saved");
  if (saved) {
    return {
      title: `Start saved resource: ${saved.title}`,
      whyItMatters: saved.whyRecommended,
      estimatedTime: `${saved.estimatedMinutes} min`,
      moduleLabel: "Learning Hub",
      route: "/learning",
    };
  }

  const biggestGap = [...(state.skillGap?.items ?? [])]
    .filter((i) => i.status !== "mastered")
    .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0))[0];

  if (biggestGap) {
    return {
      title: `Study & practise ${biggestGap.skill}`,
      whyItMatters: `Top skill gap (${biggestGap.currentRating ?? levelToRating(biggestGap.currentLevel)}/5 vs ${biggestGap.requiredRating ?? levelToRating(biggestGap.requiredLevel)}/5) for ${state.profile.careerGoal}.`,
      estimatedTime: "45 min",
      moduleLabel: "Learning Hub",
      route: `/learning?skill=${encodeURIComponent(biggestGap.skill)}`,
    };
  }

  return {
    title: "Complete a targeted skill practice challenge",
    whyItMatters: `Keep sharpening applied execution for ${state.profile.careerGoal || "your target role"}.`,
    estimatedTime: "20 min",
    moduleLabel: "Learning Hub",
    route: "/learning",
  };
}

export function deriveNextBestAction(state: CareerOSState): NextBestAction {
  const totalSkills =
    state.profile.technicalSkills.length + state.profile.softSkills.length;

  if (!state.profile.careerGoal.trim() || totalSkills < 2) {
    return {
      title: "Complete your student profile & target career",
      whyItMatters:
        "CareerOS needs at least 2 skills and a target career goal to compute accurate skill gaps, roadmap tasks, and tailored advice.",
      estimatedTime: "3 min",
      moduleLabel: "Profile & Discovery",
      route: "/profile",
      insufficientContext: true,
    };
  }

  // 1. Check for upcoming follow-up date on an active non-sample application
  const oppMap = new Map(state.opportunities.map((o) => [o.id, o]));
  const followUpApp = state.applications
    .filter((a) => {
      if (!a.followUpDate || a.status === "Rejected") return false;
      const opp = oppMap.get(a.opportunityId);
      return Boolean(opp && !opp.isSampleData);
    })
    .sort((a, b) => (a.followUpDate ?? "").localeCompare(b.followUpDate ?? ""))[0];

  if (followUpApp) {
    const opp = oppMap.get(followUpApp.opportunityId);
    if (opp) {
      return {
        title: `Follow up on ${opp.title} at ${opp.organization}`,
        whyItMatters: `Scheduled follow-up date is ${followUpApp.followUpDate} (${followUpApp.status}). Staying proactive keeps applications moving.`,
        estimatedTime: "15 min",
        moduleLabel: "Opportunities",
        route: "/opportunities",
      };
    }
  }

  // 2. Check for overdue or active week pending roadmap tasks
  const roadmapStats = computeRoadmapStats(state.roadmap);
  if (roadmapStats.overdueTasksCount > 0) {
    return {
      title: `Catch up or reschedule ${roadmapStats.overdueTasksCount} overdue roadmap task(s)`,
      whyItMatters:
        "Rescheduling or completing overdue tasks keeps your 90-day momentum intact without losing past progress.",
      estimatedTime: "45–60 min",
      moduleLabel: "90-Day Roadmap",
      route: "/roadmap",
    };
  }

  // 3. Check highest priority skill gap
  const biggestGap = [...(state.skillGap?.items ?? [])]
    .filter((i) => i.status !== "mastered")
    .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0))[0];

  if (biggestGap && (biggestGap.gapScore ?? 0) >= 2) {
    return {
      title: `Close high-priority gap in ${biggestGap.skill}`,
      whyItMatters: `Currently ${biggestGap.currentRating ?? levelToRating(biggestGap.currentLevel)}/5 vs ${biggestGap.requiredRating ?? levelToRating(biggestGap.requiredLevel)}/5 target for ${state.profile.careerGoal}.`,
      estimatedTime: "60 min",
      moduleLabel: "Skill Gap Analysis",
      route: "/skills",
    };
  }

  // 4. Check in-progress saved project with unfinished milestones
  const activeProj = state.projects.find(
    (p) => p.saved && p.status === "in_progress"
  );
  if (activeProj) {
    const unfinishedMs = (activeProj.milestones ?? []).filter(
      (m) => !m.completed
    ).length;
    return {
      title: `Advance "${activeProj.title}"`,
      whyItMatters:
        unfinishedMs > 0
          ? `${unfinishedMs} milestone(s) remaining to make this project portfolio-ready.`
          : "Move your active build closer to Portfolio Showcase completion.",
      estimatedTime: "60–90 min",
      moduleLabel: "Project Builder",
      route: "/projects",
    };
  }

  // 5. Next weekly roadmap task
  const nextTask = roadmapStats.weeklyTasks.find((t) => !t.completed);
  if (nextTask) {
    return {
      title: nextTask.title,
      whyItMatters: `Next pending task in Week ${roadmapStats.currentWeekNumber} for ${state.profile.careerGoal}.`,
      estimatedTime: `${nextTask.estimatedMinutes} min`,
      moduleLabel: "90-Day Roadmap",
      route: "/roadmap",
    };
  }

  return {
    title: "Practice a role-specific mock interview",
    whyItMatters: `Test your readiness for ${state.profile.careerGoal} with timed technical and behavioural feedback.`,
    estimatedTime: "20 min",
    moduleLabel: "AI Career Agent",
    route: "/agent",
  };
}
