"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type {
  AIMode,
  ApplicationStatus,
  OpportunityApplication,
  OpportunityCategory,
  OpportunityFitAnalysis,
  OpportunityItem,
} from "@/types/career";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, ModeBadge } from "@/components/shared/StatusStates";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  OPPORTUNITY_CATEGORIES,
  OpportunityFormDialog,
} from "@/components/opportunities/OpportunityFormDialog";

const APPLICATION_STATUSES: ApplicationStatus[] = [
  "Interested",
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Selected",
  "Rejected",
];

function formatCategoryLabel(cat: OpportunityCategory): string {
  if (cat === "scholarship_workshop") return "Scholarship / Workshop";
  const found = OPPORTUNITY_CATEGORIES.find((c) => c.value === cat);
  return found?.label ?? cat;
}

export default function OpportunitiesPage() {
  const {
    state,
    aiMode,
    addOpportunity,
    editOpportunity,
    deleteOpportunity,
    saveOpportunityFit,
    updateApplicationStatus,
  } = useCareerOS();

  const [tab, setTab] = useState<"discover" | "tracker">("discover");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "user" | "sample">(
    "all"
  );
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [deadlineFilter, setDeadlineFilter] = useState<
    "all" | "dated" | "sample"
  >("all");

  const [addOpen, setAddOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<OpportunityItem | null>(null);
  const [pendingDeleteOpp, setPendingDeleteOpp] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [fitError, setFitError] = useState<string | null>(null);
  const [fitNotice, setFitNotice] = useState<string | null>(null);

  const applicationMap = useMemo(
    () => new Map(state.applications.map((a) => [a.opportunityId, a])),
    [state.applications]
  );

  const filteredOpportunities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.opportunities.filter((opp) => {
      if (sourceFilter === "user" && opp.isSampleData) return false;
      if (sourceFilter === "sample" && !opp.isSampleData) return false;

      if (categoryFilter !== "all") {
        if (
          categoryFilter === "workshop" &&
          opp.category === "scholarship_workshop"
        ) {
          // include legacy sample workshop
        } else if (opp.category !== categoryFilter) {
          return false;
        }
      }

      if (locationFilter === "remote") {
        if (!opp.location.toLowerCase().includes("remote")) return false;
      } else if (locationFilter === "hybrid") {
        if (!opp.location.toLowerCase().includes("hybrid")) return false;
      }

      const hasIsoDeadline = /^\d{4}-\d{2}-\d{2}$/.test(opp.deadline);
      if (deadlineFilter === "dated" && !hasIsoDeadline) return false;
      if (deadlineFilter === "sample" && hasIsoDeadline) return false;

      if (q) {
        const hay = [
          opp.title,
          opp.organization,
          opp.description ?? "",
          opp.eligibility,
          opp.location,
          ...opp.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    state.opportunities,
    sourceFilter,
    categoryFilter,
    locationFilter,
    deadlineFilter,
    search,
  ]);

  const trackedEntries = useMemo(() => {
    return state.applications
      .map((app) => ({
        app,
        opp: state.opportunities.find((o) => o.id === app.opportunityId),
      }))
      .filter(
        (
          entry
        ): entry is {
          app: OpportunityApplication;
          opp: OpportunityItem;
        } => Boolean(entry.opp)
      );
  }, [state.applications, state.opportunities]);

  const upcomingReminders = useMemo(() => {
    const reminders: { id: string; label: string; date: string; kind: string }[] =
      [];

    for (const { app, opp } of trackedEntries) {
      if (app.followUpDate) {
        reminders.push({
          id: `fu-${opp.id}`,
          label: `Follow up: ${opp.title} @ ${opp.organization}`,
          date: app.followUpDate,
          kind: "Follow-Up",
        });
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(opp.deadline)) {
        reminders.push({
          id: `dl-${opp.id}`,
          label: `Deadline: ${opp.title} @ ${opp.organization}`,
          date: opp.deadline,
          kind: "Deadline",
        });
      }
    }

    for (const opp of state.opportunities) {
      if (
        !opp.isSampleData &&
        /^\d{4}-\d{2}-\d{2}$/.test(opp.deadline) &&
        !reminders.some((r) => r.id === `dl-${opp.id}`)
      ) {
        reminders.push({
          id: `dl-user-${opp.id}`,
          label: `Deadline: ${opp.title} @ ${opp.organization}`,
          date: opp.deadline,
          kind: "User Deadline",
        });
      }
    }

    return reminders.sort((a, b) => a.date.localeCompare(b.date));
  }, [trackedEntries, state.opportunities]);

  async function handleEvaluateFit(opp: OpportunityItem) {
    setEvaluatingId(opp.id);
    setFitError(null);
    setFitNotice(null);

    try {
      const res = await fetch("/api/ai/opportunity-fit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: state.profile,
          assessment: state.assessment,
          skillGap: state.skillGap,
          roadmap: state.roadmap,
          projects: state.projects,
          opportunity: opp,
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        insufficientContext?: boolean;
        missingInformationPrompt?: string;
        fit?: OpportunityFitAnalysis | null;
        notice?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "Failed to evaluate opportunity fit.");
      }

      if (data.insufficientContext) {
        setFitError(
          data.missingInformationPrompt ||
            "Complete your profile skills and goal to evaluate opportunity fit."
        );
        return;
      }

      if (!data.fit) {
        throw new Error("Opportunity fit evaluation returned empty data.");
      }

      saveOpportunityFit(opp.id, data.fit);
      if (data.notice) {
        setFitNotice(data.notice);
      }
    } catch (err) {
      setFitError(
        err instanceof Error ? err.message : "Unable to evaluate fit."
      );
    } finally {
      setEvaluatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-4 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
              <Briefcase className="h-3.5 w-3.5 text-[#246B50]" />
              Opportunities · Add → Evaluate Fit → Apply → Track → Follow Up
            </span>
            <ModeBadge mode={aiMode} />
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight">
            Opportunities &amp; Application Tracker
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] max-w-2xl">
            Manage real opportunities you add alongside clearly labelled sample placeholders, with Gemini fit assessment and follow-up reminders.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingOpp(null);
            setAddOpen(true);
          }}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Opportunity
        </Button>
      </header>

      {/* Critical Data Integrity Transparency Notice */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 flex items-start gap-2.5 text-xs text-[var(--muted-foreground)]">
        <Info className="h-4 w-4 text-[#246B50] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[var(--foreground)]">
            Data Transparency:
          </strong>{" "}
          Live external job-board feeds are not connected. Preloaded listings carry a visible{" "}
          <strong className="text-[#A54F30] dark:text-[#F09D7D]">SAMPLE</strong>{" "}
          label and are not live open roles. Add real internships, jobs, hackathons, or scholarships via{" "}
          <strong>Add Opportunity</strong> — they are marked{" "}
          <strong className="text-[#246B50] dark:text-[#7CD3AF]">
            User-Provided
          </strong>{" "}
          and persisted locally.
        </p>
      </div>

      {/* Upcoming Deadlines & Follow-Up Reminders */}
      {upcomingReminders.length > 0 && (
        <Card tone="graphite">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#C8D98A]" />
              <CardTitle className="font-editorial text-lg text-[#F7F6F2]">
                Upcoming Deadlines &amp; Follow-Ups ({upcomingReminders.length})
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingReminders.slice(0, 6).map((rem) => (
              <div
                key={rem.id}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#C8D98A] font-medium">
                    {rem.kind}
                  </span>
                  <span className="text-[#F7F6F2] tabular-nums">
                    {rem.date}
                  </span>
                </div>
                <p className="text-[#F7F6F2] truncate">{rem.label}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {fitError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-800 dark:text-rose-200">
          {fitError}
        </div>
      )}

      {fitNotice && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--muted-foreground)]">
          {fitNotice}
        </div>
      )}

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as "discover" | "tracker")}
      >
        <TabsList>
          <TabsTrigger value="discover">
            Discover &amp; Evaluate ({filteredOpportunities.length})
          </TabsTrigger>
          <TabsTrigger value="tracker">
            Application Tracker ({trackedEntries.length})
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Discover, Filter & AI Fit */}
        <TabsContent value="discover" className="space-y-5">
          {/* Search & Multi-Filter Row */}
          <Card tone="stone">
            <CardContent className="p-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
              <div className="relative sm:col-span-2">
                <Search className="h-4 w-4 absolute left-3 top-3 text-[var(--muted-foreground)]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search role, org, eligibility, tags..."
                  className="pl-9"
                />
              </div>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Opportunity Types</SelectItem>
                  {OPPORTUNITY_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={sourceFilter}
                onValueChange={(v) =>
                  setSourceFilter(v as "all" | "user" | "sample")
                }
              >
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value="user">User-Provided Only</SelectItem>
                  <SelectItem value="sample">Sample Listings Only</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={locationFilter}
                onValueChange={setLocationFilter}
              >
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any Location</SelectItem>
                  <SelectItem value="remote">Remote</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={deadlineFilter}
                onValueChange={(v) =>
                  setDeadlineFilter(v as "all" | "dated" | "sample")
                }
              >
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Deadlines</SelectItem>
                  <SelectItem value="dated">Dated Only</SelectItem>
                  <SelectItem value="sample">Sample Cycle</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {filteredOpportunities.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="h-5 w-5" />}
              title="No matching opportunities"
              description="Adjust your search or filters, or add a real opportunity you want to evaluate and track."
              action={
                <Button onClick={() => setAddOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add Opportunity
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredOpportunities.map((opp) => {
                const app = applicationMap.get(opp.id);
                const fit = opp.fitAnalysis;
                const isEvaluating = evaluatingId === opp.id;

                return (
                  <Card key={opp.id} interactive className="flex flex-col">
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">
                            {formatCategoryLabel(opp.category)}
                          </Badge>
                          {opp.isSampleData ? (
                            <Badge variant="terracotta">SAMPLE</Badge>
                          ) : (
                            <Badge variant="success">User-Provided</Badge>
                          )}
                          {app && <Badge variant="default">{app.status}</Badge>}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOpp(opp);
                              setAddOpen(true);
                            }}
                            aria-label={`Edit ${opp.title}`}
                            className="p-1.5 rounded-md text-[var(--muted-foreground)] hover:text-[#246B50] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDeleteOpp({ id: opp.id, title: opp.title })
                            }
                            aria-label={`Delete ${opp.title}`}
                            className="p-1.5 rounded-md text-[var(--muted-foreground)] hover:text-[#D77B58] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <CardTitle className="font-editorial text-xl pt-1.5">
                        {opp.title}
                      </CardTitle>
                      <CardDescription>
                        {opp.organization} · {opp.location}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-3.5 flex-1">
                      {opp.description && (
                        <p className="text-xs text-[var(--foreground)] leading-relaxed">
                          {opp.description}
                        </p>
                      )}

                      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/60 p-3 text-xs space-y-1">
                        <p>
                          <span className="font-semibold">Eligibility:</span>{" "}
                          {opp.eligibility || "Not specified"}
                        </p>
                        <p>
                          <span className="font-semibold">Deadline:</span>{" "}
                          {opp.deadline}
                        </p>
                      </div>

                      {opp.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {opp.tags.map((tag) => (
                            <Badge key={tag} variant="outline">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {/* AI Fit Result */}
                      {fit && (
                        <div className="rounded-xl border border-[#246B50]/35 bg-[#246B50]/5 p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#246B50] dark:text-[#7CD3AF]">
                              AI Opportunity Fit: {fit.fitScore}%
                            </span>
                            <ModeBadge mode={fit.mode} />
                          </div>

                          {fit.matchingSkills.length > 0 && (
                            <p className="text-xs">
                              <strong>Matching:</strong>{" "}
                              {fit.matchingSkills.join(", ")}
                            </p>
                          )}

                          {fit.missingSkills.length > 0 && (
                            <p className="text-xs text-[#A54F30] dark:text-[#F09D7D]">
                              <strong>Missing / Gaps:</strong>{" "}
                              {fit.missingSkills.join(", ")}
                            </p>
                          )}

                          {fit.eligibilityConcerns.length > 0 && (
                            <div className="text-xs text-[#A54F30] dark:text-[#F09D7D] flex items-start gap-1.5">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                              <span>{fit.eligibilityConcerns.join(" ")}</span>
                            </div>
                          )}

                          <ul className="text-xs text-[var(--muted-foreground)] space-y-1">
                            {fit.recommendedPrepSteps.map((step, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#246B50] shrink-0 mt-0.5" />
                                <span>{step}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Action Footer Row */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isEvaluating}
                          onClick={() => void handleEvaluateFit(opp)}
                        >
                          {isEvaluating ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Evaluating...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5 text-[#246B50]" />
                              Evaluate AI Fit
                            </>
                          )}
                        </Button>

                        <Select
                          value={app?.status ?? "none"}
                          onValueChange={(val) => {
                            if (val === "none") return;
                            updateApplicationStatus(
                              opp.id,
                              val as ApplicationStatus
                            );
                          }}
                        >
                          <SelectTrigger className="h-8 w-36 text-xs">
                            <SelectValue placeholder="Track Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Track Status…</SelectItem>
                            {APPLICATION_STATUSES.map((st) => (
                              <SelectItem key={st} value={st}>
                                {st}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {opp.applyUrl && (
                          <a
                            href={opp.applyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#246B50] hover:underline"
                          >
                            Apply Link <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Full Application Tracker */}
        <TabsContent value="tracker" className="space-y-4">
          {trackedEntries.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="h-5 w-5" />}
              title="No tracked applications yet"
              description="Set any opportunity's status to Saved, Interested, or Applied in Discover to manage follow-ups and notes here."
              action={
                <Button onClick={() => setTab("discover")}>
                  Browse Opportunities
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {trackedEntries.map(({ app, opp }) => (
                <Card key={opp.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">
                            {formatCategoryLabel(opp.category)}
                          </Badge>
                          {opp.isSampleData ? (
                            <Badge variant="terracotta">SAMPLE</Badge>
                          ) : (
                            <Badge variant="success">User-Provided</Badge>
                          )}
                        </div>
                        <h3 className="font-editorial text-lg font-semibold">
                          {opp.title}
                        </h3>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {opp.organization} · Deadline: {opp.deadline}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Select
                          value={app.status}
                          onValueChange={(val) =>
                            updateApplicationStatus(
                              opp.id,
                              val as ApplicationStatus
                            )
                          }
                        >
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {APPLICATION_STATUSES.map((st) => (
                              <SelectItem key={st} value={st}>
                                {st}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {opp.applyUrl && (
                          <a
                            href={opp.applyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open application link for ${opp.title}`}
                          >
                            <Button type="button" size="icon" variant="outline">
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 pt-1">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[var(--muted-foreground)]">
                          Application Date
                        </label>
                        <Input
                          type="date"
                          value={app.appliedDate ?? ""}
                          onChange={(e) =>
                            updateApplicationStatus(opp.id, app.status, {
                              appliedDate: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[var(--muted-foreground)]">
                          Next Follow-Up Date
                        </label>
                        <Input
                          type="date"
                          value={app.followUpDate ?? ""}
                          onChange={(e) =>
                            updateApplicationStatus(opp.id, app.status, {
                              followUpDate: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[var(--muted-foreground)]">
                          Application Notes
                        </label>
                        <Input
                          value={app.notes ?? ""}
                          placeholder="Recruiter contact, assessment link, prep notes..."
                          onChange={(e) =>
                            updateApplicationStatus(opp.id, app.status, {
                              notes: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add / Edit Opportunity Dialog */}
      <OpportunityFormDialog
        key={editingOpp?.id ?? (addOpen ? "new-open" : "closed")}
        open={addOpen}
        onOpenChange={(next) => {
          if (!next) setEditingOpp(null);
          setAddOpen(next);
        }}
        initialItem={editingOpp}
        onSubmit={(data) => {
          if (editingOpp) {
            editOpportunity(editingOpp.id, data);
          } else {
            const newId = addOpportunity(data);
            updateApplicationStatus(newId, "Saved");
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteOpp)}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteOpp(null);
        }}
        title="Delete opportunity?"
        description={
          pendingDeleteOpp
            ? `Remove "${pendingDeleteOpp.title}" and any linked tracker status?`
            : ""
        }
        confirmLabel="Delete Opportunity"
        onConfirm={() => {
          if (pendingDeleteOpp) {
            deleteOpportunity(pendingDeleteOpp.id);
            setPendingDeleteOpp(null);
          }
        }}
      />
    </div>
  );
}
