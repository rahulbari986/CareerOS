import type { StudentProfile } from "@/types/career";

export function getMissingProfileFields(profile: StudentProfile): string[] {
  const missing: string[] = [];

  if (!profile.name || profile.name.trim().length < 2) {
    missing.push("Full Name");
  }
  if (!profile.degree || profile.degree.trim().length === 0) {
    missing.push("Degree");
  }
  if (!profile.branch || profile.branch.trim().length === 0) {
    missing.push("Branch / Major");
  }
  if (!profile.careerGoal || profile.careerGoal.trim().length < 2) {
    missing.push("Target Career Goal");
  }

  const hasSkillsOrSubjects =
    profile.technicalSkills.length > 0 ||
    profile.softSkills.length > 0 ||
    profile.subjects.length > 0;
  if (!hasSkillsOrSubjects) {
    missing.push("Skills or Subjects");
  }

  return missing;
}

export function isProfileComplete(profile: StudentProfile): boolean {
  return getMissingProfileFields(profile).length === 0;
}
