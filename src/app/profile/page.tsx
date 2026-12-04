"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Compass, UserCheck } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileOnboardingForm } from "@/components/profile/ProfileOnboardingForm";
import { CareerDiscoveryPanel } from "@/components/profile/CareerDiscoveryPanel";
import { useCareerOS } from "@/hooks/useCareerOS";
import { Badge } from "@/components/ui/badge";
import { LoadingCardSkeleton } from "@/components/shared/StatusStates";

function ProfilePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab =
    searchParams.get("tab") === "discovery" ? "discovery" : "onboarding";
  const { state, isHydrated, resetCounter } = useCareerOS();

  function setTab(nextTab: string) {
    router.replace(
      nextTab === "discovery" ? "/profile?tab=discovery" : "/profile"
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-[var(--border)]">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-[var(--muted-foreground)] font-medium">
            Student Profile &amp; Career Discovery
          </p>
          <h1 className="font-editorial text-3xl font-semibold tracking-tight">
            {state.profile.name || "Your Profile"}
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Set your education, skills, and target role.
          </p>
        </div>
        <Badge variant="default" className="w-fit">
          Active Goal: {state.profile.careerGoal || "Not set yet"}
        </Badge>
      </header>

      <Tabs value={activeTab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="onboarding" className="gap-2">
            <UserCheck className="h-4 w-4" />
            Onboarding &amp; Profile
          </TabsTrigger>
          <TabsTrigger value="discovery" className="gap-2">
            <Compass className="h-4 w-4" />
            AI Career Discovery
          </TabsTrigger>
        </TabsList>

        <TabsContent value="onboarding">
          {!isHydrated ? (
            <LoadingCardSkeleton rows={6} />
          ) : (
            <ProfileOnboardingForm
              key={String(resetCounter)}
              onGoToDiscovery={() => setTab("discovery")}
            />
          )}
        </TabsContent>

        <TabsContent value="discovery">
          <CareerDiscoveryPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<LoadingCardSkeleton rows={6} />}>
      <ProfilePageContent />
    </Suspense>
  );
}
