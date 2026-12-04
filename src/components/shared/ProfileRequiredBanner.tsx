"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Database, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCareerOS } from "@/hooks/useCareerOS";

export function ProfileReminderBanner() {
  const { isHydrated, isProfileSet, missingProfileFields, userEmail, dbNotice } =
    useCareerOS();

  if (!isHydrated) return null;

  return (
    <div className="space-y-3 mb-5">
      {dbNotice && (
        <div
          role="status"
          className="rounded-xl border border-[#D77B58]/35 bg-[#FDF5F0] px-4 py-2.5 text-xs text-[#7D3A1F] flex items-center gap-2.5"
        >
          <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{dbNotice}</span>
        </div>
      )}

      {!isProfileSet && (
        <section
          aria-label="Profile completion reminder"
          className="rounded-2xl border border-[#D9822B]/35 bg-[#FFF9ED] px-4 py-3.5 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between shadow-xs"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FEF0D4] text-[#B45309] mt-0.5">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-semibold text-[#12291E]">
                Please fill your details first
              </p>
              <p className="text-xs text-[#5B523E] leading-relaxed">
                Your profile for{" "}
                <strong className="font-medium text-[#12291E]">
                  {userEmail || "your Google account"}
                </strong>{" "}
                is not set yet. Missing:{" "}
                <span className="font-medium">
                  {missingProfileFields.join(", ")}
                </span>
                .
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            pill
            effect="arrow"
            asChild
            className="shrink-0"
          >
            <Link href="/profile">
              Fill Your Details
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </section>
      )}
    </div>
  );
}

export function ProfileEmptyGate({ moduleName }: { moduleName: string }) {
  const { missingProfileFields } = useCareerOS();

  return (
    <Card className="rounded-2xl border-dashed border-[#D8D7CD] bg-white/90">
      <CardContent className="py-12 px-6 text-center max-w-lg mx-auto space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EDF4E6] text-[#144330]">
          <UserPlus className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-editorial text-2xl font-semibold text-[#12291E]">
            Please fill your details first
          </h2>
          <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
            {moduleName} starts empty until you save your education, skills,
            and target career goal in your profile.
          </p>
          {missingProfileFields.length > 0 && (
            <p className="text-xs text-[#7D5A20] pt-1">
              Required details: {missingProfileFields.join(" · ")}
            </p>
          )}
        </div>
        <Button variant="primary" pill effect="arrow" asChild>
          <Link href="/profile">
            Complete Your Profile
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
