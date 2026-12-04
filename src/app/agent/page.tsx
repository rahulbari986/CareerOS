"use client";

import React, { useState } from "react";
import { Bot, CalendarPlus, FileText, Mic } from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import { ProfileEmptyGate } from "@/components/shared/ProfileRequiredBanner";
import { LoadingCardSkeleton } from "@/components/shared/StatusStates";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AgentChatWorkspace } from "@/components/agent/AgentChatWorkspace";
import { WeeklyPlanTab } from "@/components/agent/WeeklyPlanTab";
import { ResumeReviewTab } from "@/components/agent/ResumeReviewTab";
import { MockInterviewTab } from "@/components/agent/MockInterviewTab";

export default function AgentPage() {
  const { state, isHydrated, isProfileSet } = useCareerOS();
  const [tab, setTab] = useState<"coach" | "weekly" | "resume" | "interview">(
    "coach"
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-[var(--border)]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
              <Bot className="h-3.5 w-3.5 text-[#246B50]" />
              Personal AI Career Agent
            </span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight">
            Career Intelligence Companion
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Coaching, weekly plans, resume review, and mock interviews for{" "}
            <strong className="text-[var(--foreground)]">
              {state.profile.careerGoal}
            </strong>
            .
          </p>
        </div>
      </header>

      {!isHydrated ? (
        <LoadingCardSkeleton rows={5} />
      ) : !isProfileSet ? (
        <ProfileEmptyGate moduleName="AI Career Agent" />
      ) : (
        <Tabs
        value={tab}
        onValueChange={(v) =>
          setTab(v as "coach" | "weekly" | "resume" | "interview")
        }
      >
        <TabsList className="flex-wrap">
          <TabsTrigger value="coach" className="gap-1.5">
            <Bot className="h-3.5 w-3.5" />
            Career Coach
          </TabsTrigger>
          <TabsTrigger value="weekly" className="gap-1.5">
            <CalendarPlus className="h-3.5 w-3.5" />
            Weekly Plan
          </TabsTrigger>
          <TabsTrigger value="resume" className="gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            Resume Review
          </TabsTrigger>
          <TabsTrigger value="interview" className="gap-1.5">
            <Mic className="h-3.5 w-3.5" />
            Mock Interview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="coach">
          <AgentChatWorkspace onSwitchTab={setTab} />
        </TabsContent>

        <TabsContent value="weekly">
          <WeeklyPlanTab />
        </TabsContent>

        <TabsContent value="resume">
          <ResumeReviewTab />
        </TabsContent>

        <TabsContent value="interview">
          <MockInterviewTab />
        </TabsContent>
      </Tabs>
      )}
    </div>
  );
}
