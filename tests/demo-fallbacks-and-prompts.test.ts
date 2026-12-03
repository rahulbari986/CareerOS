import { describe, expect, it } from "vitest";
import { createDemoState } from "@/services/storage/demoData";
import {
  generateDemoAgentReply,
  generateDemoCareerRecommendations,
  generateDemoInterviewEval,
  generateDemoInterviewQuestion,
  generateDemoLearningRecommendations,
  generateDemoOpportunityFit,
  generateDemoPracticeActivity,
  generateDemoPracticeEvaluation,
  generateDemoProjects,
  generateDemoResumeReview,
  generateDemoRoadmap,
  generateDemoSkillGapAnalysis,
  generateDemoWeeklyPlan,
} from "@/services/ai/demoFallbacks";
import {
  buildCareerAssessmentPrompt,
  buildFullStudentContext,
  buildLearningRecommendationsPrompt,
  buildMockInterviewEvalPrompt,
  buildMockInterviewQuestionPrompt,
  buildPracticeEvaluationPrompt,
  buildPracticeGenerationPrompt,
  buildProjectsPrompt,
  buildRoadmapPrompt,
  buildSkillGapPrompt,
  buildWeeklyPlanPrompt,
} from "@/services/ai/prompts";

describe("Demo data, prompt builders & deterministic AI fallback suite", () => {
  it("constructs complete, coherent demo state with labelled sample opportunities", () => {
    const demo = createDemoState();
    expect(demo.profile.name).toBeTruthy();
    expect(demo.profile.technicalSkills.length).toBeGreaterThanOrEqual(3);
    expect(demo.roadmap?.phases.length).toBe(3);
    const allWeeks = demo.roadmap?.phases.flatMap((p) => p.weeks) ?? [];
    expect(allWeeks.length).toBeGreaterThanOrEqual(12);
    expect(demo.opportunities.some((o) => o.isSampleData)).toBe(true);
  });

  it("assembles unified context and builds all module prompts cleanly", () => {
    const demo = createDemoState();
    const ctx = {
      profile: demo.profile,
      assessment: demo.assessment,
      skillGap: demo.skillGap,
      roadmap: demo.roadmap,
      projects: demo.projects,
      opportunities: demo.opportunities,
      applications: demo.applications,
      learningResources: demo.learningResources,
      practiceActivities: demo.practiceActivities,
    };

    const fullContext = buildFullStudentContext(ctx);
    expect(fullContext).toContain(demo.profile.careerGoal);
    expect(buildCareerAssessmentPrompt(demo.profile)).toContain(demo.profile.name);
    expect(buildSkillGapPrompt(ctx)).toContain(demo.profile.careerGoal);
    expect(buildRoadmapPrompt(ctx, 10, [])).toContain("10 hours");
    expect(buildProjectsPrompt(ctx)).toContain("3");
    expect(buildLearningRecommendationsPrompt(ctx, { focusSkill: "TypeScript" })).toContain(
      "TypeScript"
    );
    expect(
      buildPracticeGenerationPrompt(ctx, {
        skill: "TypeScript",
        proficiency: 70,
        activityType: "coding_challenge",
        difficulty: "intermediate",
      })
    ).toContain("coding_challenge");
    expect(
      buildPracticeEvaluationPrompt(ctx, {
        title: "API Error Handler",
        skill: "TypeScript",
        activityType: "coding_challenge",
        difficulty: "intermediate",
        prompt: "Validate JSON safely",
        studentAnswer: "Use Zod safeParse and handle 400 errors.",
      })
    ).toContain("<untrusted_input_practice_answer>");
    expect(buildWeeklyPlanPrompt(ctx, 8)).toContain("8 hours");
    expect(
      buildMockInterviewQuestionPrompt(ctx, "Backend Engineer", "intermediate", "technical", [])
    ).toContain("Backend Engineer");
    expect(
      buildMockInterviewEvalPrompt(
        ctx,
        "Backend Engineer",
        "intermediate",
        "Explain idempotency",
        "An idempotent endpoint handles retries safely."
      )
    ).toContain("<untrusted_input_answer>");
  });

  it("generates honest, tailored Demo fallback outputs across all AI features", () => {
    const demo = createDemoState();

    const recs = generateDemoCareerRecommendations(demo.profile);
    expect(recs.length).toBe(3);

    const gap = generateDemoSkillGapAnalysis(demo.profile, demo.assessment);
    expect(gap.items.length).toBeGreaterThan(0);

    const roadmap = generateDemoRoadmap({
      profile: demo.profile,
      skillGap: gap,
      projects: demo.projects,
      weeklyHoursBudget: 9,
      preservedCompletedTasks: [],
    });
    expect(roadmap.phases.length).toBe(3);

    const projects = generateDemoProjects({
      profile: demo.profile,
      skillGap: gap,
      existingProjects: demo.projects,
    });
    expect(projects.length).toBe(3);

    const fit = generateDemoOpportunityFit({
      profile: demo.profile,
      skillGap: gap,
      opportunity: demo.opportunities[0]!,
    });
    expect(fit.fitScore).toBeGreaterThanOrEqual(0);
    expect(fit.fitScore).toBeLessThanOrEqual(100);

    const reply = generateDemoAgentReply({
      profile: demo.profile,
      skillGap: gap,
      roadmap,
      projects: demo.projects,
      opportunities: demo.opportunities,
      applications: demo.applications,
      userMessage: "Explain my top skill gap and add a practice task to my roadmap",
    });
    expect(reply.reply.length).toBeGreaterThan(20);
    expect(reply.suggestedActions.length).toBeGreaterThan(0);

    const plan = generateDemoWeeklyPlan({
      profile: demo.profile,
      skillGap: gap,
      roadmap,
      projects: demo.projects,
      weeklyHoursBudget: 8,
    });
    expect(plan.actions.length).toBeGreaterThan(0);

    const review = generateDemoResumeReview({
      profile: demo.profile,
      resumeText: "Built full-stack TypeScript web platform using Next.js and SQL.",
      targetRole: "AI Full-Stack Engineer",
      skillGap: gap,
    });
    expect(review.improvedBullets.length).toBeGreaterThan(0);

    const question = generateDemoInterviewQuestion({
      profile: demo.profile,
      targetRole: "AI Full-Stack Engineer",
      difficulty: "intermediate",
      questionType: "technical",
    });
    expect(question.question.length).toBeGreaterThan(10);

    const evalRes = generateDemoInterviewEval({
      targetRole: "AI Full-Stack Engineer",
      studentAnswer:
        "I used React Context backed by Zod validation and explicit server timeouts to prevent duplicate mutations and sanitize corrupted storage entries cleanly.",
    });
    expect(evalRes.disclaimer).toContain("AI practice feedback");

    const learnRes = generateDemoLearningRecommendations({
      profile: demo.profile,
      skillGap: gap,
      roadmap,
      projects: demo.projects,
      learningResources: demo.learningResources,
    });
    expect(learnRes.recommendations.length).toBeGreaterThan(0);

    const activity = generateDemoPracticeActivity({
      skill: "TypeScript",
      proficiency: 70,
      activityType: "coding_challenge",
      difficulty: "intermediate",
    });
    expect(activity.hints.length).toBeGreaterThan(0);

    const practiceEval = generateDemoPracticeEvaluation({
      skill: "TypeScript",
      proficiency: 70,
      studentAnswer:
        "Parse request text first, reject oversized payloads with 413, validate shapes using Zod safeParse, and never echo stack traces in JSON responses.",
    });
    expect(practiceEval.scorePercent).toBeGreaterThanOrEqual(0);
    expect(practiceEval.disclaimer).toContain("official certification");
  });

  it("adapts recommendations, gaps, roadmaps, and opportunity fit when student profile or goal changes", () => {
    const base = createDemoState();

    const mlProfile = structuredClone(base.profile);
    mlProfile.careerGoal = "ML / AI Engineer";
    mlProfile.technicalSkills = [
      { name: "Python", proficiency: 75, category: "technical" },
      { name: "PyTorch", proficiency: 35, category: "technical" },
    ];

    const cloudProfile = structuredClone(base.profile);
    cloudProfile.careerGoal = "Cloud & DevOps Engineer";
    cloudProfile.technicalSkills = [
      { name: "Docker", proficiency: 70, category: "technical" },
      { name: "Kubernetes", proficiency: 25, category: "technical" },
    ];

    const mlRecs = generateDemoCareerRecommendations(mlProfile);
    const cloudRecs = generateDemoCareerRecommendations(cloudProfile);
    expect(mlRecs.map((r) => r.title)).not.toEqual(cloudRecs.map((r) => r.title));

    const mlGap = generateDemoSkillGapAnalysis(mlProfile, null);
    const cloudGap = generateDemoSkillGapAnalysis(cloudProfile, null);
    expect(mlGap.items.map((i) => i.skill)).not.toEqual(cloudGap.items.map((i) => i.skill));

    const mlRoadmap = generateDemoRoadmap({
      profile: mlProfile,
      skillGap: mlGap,
      projects: [],
      weeklyHoursBudget: 14,
      preservedCompletedTasks: [],
    });
    expect(mlRoadmap.weeklyHoursBudget).toBe(14);
    expect(mlRoadmap.targetCareer).toBe("ML / AI Engineer");

    const mlProjects = generateDemoProjects({
      profile: mlProfile,
      skillGap: mlGap,
      existingProjects: [],
    });
    const cloudProjects = generateDemoProjects({
      profile: cloudProfile,
      skillGap: cloudGap,
      existingProjects: [],
    });
    expect(mlProjects[0]?.title).not.toBe(cloudProjects[0]?.title);

    const mlLearn = generateDemoLearningRecommendations({
      profile: mlProfile,
      skillGap: mlGap,
    });
    expect(mlLearn.recommendations.length).toBeGreaterThan(0);

    const targetedOpp = {
      ...base.opportunities[0]!,
      tags: ["Python", "PyTorch", "MLOps"],
    };
    const mlFit = generateDemoOpportunityFit({
      profile: mlProfile,
      skillGap: mlGap,
      opportunity: targetedOpp,
    });
    const cloudFit = generateDemoOpportunityFit({
      profile: cloudProfile,
      skillGap: cloudGap,
      opportunity: targetedOpp,
    });
    expect(mlFit.matchingSkills.length).toBeGreaterThanOrEqual(
      cloudFit.matchingSkills.length
    );
  });
});
