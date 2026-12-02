import { z } from "zod";

export const skillSchema = z.object({
  name: z.string().min(1).max(80),
  proficiency: z.number().min(0).max(100),
  category: z.enum(["technical", "soft"]),
});

export const profileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(120),
  educationLevel: z.enum([
    "High School",
    "Undergraduate",
    "Graduate",
    "Bootcamp / Self-Taught",
  ]),
  degree: z.string().max(120),
  branch: z.string().max(120),
  academicYear: z.string().max(80),
  subjects: z.array(z.string().max(100)).max(25),
  interests: z.array(z.string().max(100)).max(25),
  technicalSkills: z.array(skillSchema).max(40),
  softSkills: z.array(skillSchema).max(30),
  experience: z.array(z.string().max(300)).max(20),
  projectsSummary: z.array(z.string().max(300)).max(20),
  preferredDomains: z.array(z.string().max(100)).max(20),
  careerGoal: z.string().max(140),
  updatedAt: z.string(),
});
