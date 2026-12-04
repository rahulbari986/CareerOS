import type { Metadata } from "next";
import { CareerOSLanding } from "@/components/landing/CareerOSLanding";

export const metadata: Metadata = {
  title: "CareerOS AI — Plan, Learn, Build Your Career.",
  description:
    "Discover your strengths, analyse skill gaps, build a personalised career roadmap, develop projects and prepare for opportunities with CareerOS AI.",
};

export default function LandingPage() {
  return <CareerOSLanding />;
}
