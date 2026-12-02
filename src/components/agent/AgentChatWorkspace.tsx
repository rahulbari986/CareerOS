"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  MessageSquarePlus,
  Pencil,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type {
  AIMode,
  AgentActionLink,
  AgentMessage,
  AgentProposedAction,
} from "@/types/career";
import { levelToRating } from "@/utils/metrics";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ModeBadge } from "@/components/shared/StatusStates";
import { SafeMarkdown } from "@/components/shared/SafeMarkdown";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { cn } from "@/lib/utils";

const SUGGESTED_PROMPTS = [
  "What should I learn today?",
  "Analyse my skill gaps.",
  "Review my roadmap.",
  "Suggest a project for my career.",
  "Help me prepare for an interview.",
  "Review my resume.",
];

function createAgentMessage(
  role: "user" | "assistant",
  content: string,
  extra?: Partial<Omit<AgentMessage, "id" | "role" | "content" | "timestamp">>
): AgentMessage {
  return {
    id: `${role}-${Date.now()}`,
    role,
    content,
    timestamp: new Date().toISOString(),
    ...extra,
  };
}

export function AgentChatWorkspace({
  onSwitchTab,
}: {
  onSwitchTab: (tab: "coach" | "weekly" | "resume" | "interview") => void;
}) {
  const {
    state,
    metrics,
    nextBestAction,
    aiMode,
    createAgentConversation,
    selectAgentConversation,
    renameAgentConversation,
    deleteAgentConversation,
    appendMessageToConversation,
    replaceLastAssistantMessage,
    resolveProposedAction,
  } = useCareerOS();

  const conversations = useMemo(
    () => state.agentConversations ?? [],
    [state.agentConversations]
  );

  const activeConversation = useMemo(() => {
    return (
      conversations.find((c) => c.id === state.activeConversationId) ??
      conversations[0] ??
      null
    );
  }, [conversations, state.activeConversationId]);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [contextExpanded, setContextExpanded] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [pendingDeleteConv, setPendingDeleteConv] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const topGaps = useMemo(
    () =>
      [...(state.skillGap?.items ?? [])]
        .filter((i) => i.status !== "mastered")
        .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0))
        .slice(0, 3),
    [state.skillGap]
  );

  const activeProjects = useMemo(
    () => state.projects.filter((p) => p.saved),
    [state.projects]
  );

  const upcomingDeadlines = useMemo(() => {
    const oppMap = new Map(state.opportunities.map((o) => [o.id, o]));
    return state.applications
      .map((a) => ({
        app: a,
        opp: oppMap.get(a.opportunityId),
      }))
      .filter((x) => Boolean(x.opp))
      .slice(0, 3);
  }, [state.applications, state.opportunities]);

  async function sendChatMessage(
    promptText: string,
    regenerateMode = false
  ) {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    const convId =
      activeConversation?.id ?? createAgentConversation(trimmed.slice(0, 36));
    const currentMsgs = activeConversation?.messages ?? [];

    setSending(true);
    setError(null);
    setNotice(null);

    if (!regenerateMode) {
      const userMsg = createAgentMessage("user", trimmed);
      appendMessageToConversation(convId, [userMsg]);
      setInput("");
    }

    try {
      const historyPayload = currentMsgs
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          profile: state.profile,
          assessment: state.assessment,
          skillGap: state.skillGap,
          roadmap: state.roadmap,
          projects: state.projects,
          opportunities: state.opportunities,
          applications: state.applications,
          learningResources: state.learningResources,
          practiceActivities: state.practiceActivities,
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        reply?: string;
        suggestedActions?: AgentActionLink[];
        proposedActions?: AgentProposedAction[];
        notice?: string;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        throw new Error(data.error || "Failed to get response from AI Agent.");
      }

      const assistantMsg = createAgentMessage("assistant", data.reply, {
        mode: data.mode === "live" ? "live" : "demo",
        suggestedActions: data.suggestedActions,
        proposedActions: data.proposedActions,
      });

      if (regenerateMode) {
        replaceLastAssistantMessage(convId, assistantMsg);
      } else {
        appendMessageToConversation(convId, [assistantMsg]);
      }

      if (data.notice) {
        setNotice(data.notice);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reach Career Agent."
      );
    } finally {
      setSending(false);
    }
  }

  function handleSuggestedPrompt(prompt: string) {
    if (prompt === "Review my resume.") {
      onSwitchTab("resume");
      return;
    }
    if (prompt === "Help me prepare for an interview.") {
      onSwitchTab("interview");
      return;
    }
    void sendChatMessage(prompt);
  }

  function handleCopy(id: string, text: string) {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function handleRegenerate() {
    const msgs = activeConversation?.messages ?? [];
    const lastUser = [...msgs].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    void sendChatMessage(lastUser.content, true);
  }

  const messages = activeConversation?.messages ?? [];

  return (
    <div className="grid gap-5 lg:grid-cols-12 items-start">
      {/* Left Sidebar: Conversations + Collapsible Context Panel (4 cols) */}
      <div className="lg:col-span-4 space-y-4">
        {/* Conversation History */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Conversations ({conversations.length})
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => createAgentConversation("New Career Session")}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                New Chat
              </Button>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {conversations.map((conv) => {
                const isActive = conv.id === activeConversation?.id;
                return (
                  <div
                    key={conv.id}
                    className={cn(
                      "rounded-lg border px-2.5 py-2 transition-colors flex items-center justify-between gap-2",
                      isActive
                        ? "border-[#246B50] bg-[#246B50]/10"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[#246B50]/40"
                    )}
                  >
                    {renamingId === conv.id ? (
                      <div className="flex items-center gap-1 flex-1">
                        <Input
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          className="h-7 text-xs"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              renameAgentConversation(conv.id, renameDraft);
                              setRenamingId(null);
                            }
                          }}
                        />
                        <Button
                          type="button"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            renameAgentConversation(conv.id, renameDraft);
                            setRenamingId(null);
                          }}
                        >
                          <Check className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => selectAgentConversation(conv.id)}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <p className="text-xs font-medium truncate">
                            {conv.title}
                          </p>
                          <p className="text-[10px] text-[var(--muted-foreground)]">
                            {conv.messages.length} messages
                          </p>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(conv.id);
                              setRenameDraft(conv.title);
                            }}
                            aria-label={`Rename ${conv.title}`}
                            className="p-1 text-[var(--muted-foreground)] hover:text-[#246B50] cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDeleteConv({
                                id: conv.id,
                                title: conv.title,
                              })
                            }
                            aria-label={`Delete ${conv.title}`}
                            className="p-1 text-[var(--muted-foreground)] hover:text-[#D77B58] cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Next Best Action + Expandable Live Context Summary */}
        <Card tone="graphite">
          <CardContent className="p-4 space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C8D98A]">
                  Next Best Action
                </span>
                <span className="text-[11px] text-[#B6B9B0]">
                  {nextBestAction.estimatedTime}
                </span>
              </div>
              <p className="text-sm font-semibold text-[#F7F6F2]">
                {nextBestAction.title}
              </p>
              <p className="text-xs text-[#B6B9B0] leading-relaxed">
                {nextBestAction.whyItMatters}
              </p>
              <Link
                href={nextBestAction.route}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C8D98A] hover:underline"
              >
                Go to {nextBestAction.moduleLabel}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setContextExpanded((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-medium text-[#F7F6F2] cursor-pointer"
              >
                <span>Live Student Context Summary</span>
                {contextExpanded ? (
                  <ChevronUp className="h-4 w-4 text-[#C8D98A]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#C8D98A]" />
                )}
              </button>

              <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white/5 px-2.5 py-1.5">
                  <span className="text-[10px] text-[#B6B9B0] block">
                    Target Goal
                  </span>
                  <span className="text-[#F7F6F2] font-medium truncate block">
                    {state.profile.careerGoal}
                  </span>
                </div>
                <div className="rounded-lg bg-white/5 px-2.5 py-1.5">
                  <span className="text-[10px] text-[#B6B9B0] block">
                    Readiness · Week
                  </span>
                  <span className="text-[#C8D98A] font-medium tabular-nums">
                    {metrics.overallReadiness}% · W{metrics.currentWeekNumber}
                  </span>
                </div>
              </div>

              {contextExpanded && (
                <div className="mt-3 space-y-2.5 text-xs text-[#B6B9B0]">
                  <div>
                    <p className="text-[11px] font-semibold text-[#F7F6F2] mb-1">
                      Top Skill Gaps
                    </p>
                    {topGaps.length === 0 ? (
                      <p>No major gaps recorded.</p>
                    ) : (
                      <ul className="space-y-0.5">
                        {topGaps.map((g) => (
                          <li key={g.skill}>
                            • {g.skill} (
                            {g.currentRating ?? levelToRating(g.currentLevel)}/5
                            vs{" "}
                            {g.requiredRating ?? levelToRating(g.requiredLevel)}
                            /5)
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-[#F7F6F2] mb-1">
                      Saved Projects ({activeProjects.length})
                    </p>
                    {activeProjects.length === 0 ? (
                      <p>None saved yet.</p>
                    ) : (
                      <ul className="space-y-0.5">
                        {activeProjects.slice(0, 3).map((p) => (
                          <li key={p.id}>
                            • {p.title} ({p.status.replace("_", " ")})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-[#F7F6F2] mb-1">
                      Tracked Opportunities ({upcomingDeadlines.length})
                    </p>
                    {upcomingDeadlines.length === 0 ? (
                      <p>No tracked applications yet.</p>
                    ) : (
                      <ul className="space-y-0.5">
                        {upcomingDeadlines.map(({ app, opp }) => (
                          <li key={app.opportunityId}>
                            • {opp?.title} ({app.status}
                            {app.followUpDate
                              ? `, follow-up ${app.followUpDate}`
                              : ""}
                            )
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-[#F7F6F2] mb-1">
                      Learning Hub ({metrics.learningCompletedCount} done · {metrics.learningInProgressCount + metrics.learningSavedCount} active · {metrics.totalLearningMinutes}m logged)
                    </p>
                    <p>
                      {metrics.practiceCompletedCount} practice evaluation(s) completed
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Column: Main Conversation Workspace (8 cols) */}
      <Card className="lg:col-span-8 flex flex-col min-h-[560px]">
        <div className="p-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#246B50] text-[#F7F6F2] flex items-center justify-center">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">
                {activeConversation?.title ?? "CareerOS AI Agent"}
              </h2>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                Connected to {state.profile.name}&apos;s live profile, skill gaps, roadmap, projects &amp; opportunities
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ModeBadge mode={aiMode} />
            {messages.some((m) => m.role === "user") && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleRegenerate}
                disabled={sending}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </Button>
            )}
          </div>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 p-4 sm:p-5 space-y-4 max-h-[520px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="py-8 text-center space-y-4">
              <div className="h-11 w-11 mx-auto rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[#246B50]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="font-editorial text-xl font-semibold">
                  How can I help your {state.profile.careerGoal} journey?
                </h3>
                <p className="text-xs text-[var(--muted-foreground)]">
                  I read your live saved profile, skill gaps, roadmap tasks, projects, and applications — never generic advice.
                </p>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col gap-1.5",
                    isUser ? "items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[92%] sm:max-w-[85%] rounded-xl px-4 py-3 space-y-3",
                      isUser
                        ? "bg-[#246B50] text-[#F7F6F2]"
                        : "border border-[var(--border)] bg-[var(--surface-subtle)]/70 text-[var(--foreground)]"
                    )}
                  >
                    {isUser ? (
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </p>
                    ) : (
                      <>
                        <SafeMarkdown content={msg.content} />

                        {msg.suggestedActions &&
                          msg.suggestedActions.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {msg.suggestedActions.map((act) => (
                                <Link key={act.route + act.label} href={act.route}>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs bg-[var(--surface)]"
                                  >
                                    {act.label}
                                    <ArrowRight className="h-3 w-3" />
                                  </Button>
                                </Link>
                              ))}
                            </div>
                          )}

                        {/* Confirmation-Gated Proposed Actions */}
                        {msg.proposedActions &&
                          msg.proposedActions.length > 0 &&
                          activeConversation && (
                            <div className="space-y-2 pt-1">
                              {msg.proposedActions.map((pa) => (
                                <div
                                  key={pa.id}
                                  className="rounded-lg border border-[#246B50]/35 bg-[var(--surface)] p-3 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold">
                                      {pa.title}
                                    </span>
                                    <Badge
                                      variant={
                                        pa.status === "approved"
                                          ? "success"
                                          : pa.status === "dismissed"
                                            ? "outline"
                                            : "lime"
                                      }
                                    >
                                      {pa.status === "pending"
                                        ? "Confirmation Required"
                                        : pa.status}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-[var(--muted-foreground)]">
                                    {pa.summary}
                                  </p>
                                  {pa.status === "pending" && (
                                    <div className="flex items-center gap-2">
                                      <Button
                                        type="button"
                                        size="sm"
                                        onClick={() =>
                                          resolveProposedAction(
                                            activeConversation.id,
                                            msg.id,
                                            pa.id,
                                            "approved"
                                          )
                                        }
                                      >
                                        <Check className="h-3.5 w-3.5" />
                                        Approve &amp; Apply
                                      </Button>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() =>
                                          resolveProposedAction(
                                            activeConversation.id,
                                            msg.id,
                                            pa.id,
                                            "dismissed"
                                          )
                                        }
                                      >
                                        <X className="h-3.5 w-3.5" />
                                        Dismiss
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 px-1 text-[11px] text-[var(--muted-foreground)]">
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {!isUser && msg.mode && (
                      <span>
                        · {msg.mode === "live" ? "Live Gemini" : "Sample AI"}
                      </span>
                    )}
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 hover:text-[var(--foreground)] cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        {copiedId === msg.id ? "Copied" : "Copy"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <Loader2 className="h-4 w-4 animate-spin text-[#246B50]" />
              <span>Consulting your live CareerOS context…</span>
            </div>
          )}
        </div>

        {/* Suggested Prompts + Input Composer */}
        <div className="p-4 border-t border-[var(--border)] space-y-3 bg-[var(--surface-subtle)]/35">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}
          {notice && (
            <p className="text-[11px] text-[var(--muted-foreground)]">
              {notice}
            </p>
          )}

          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => handleSuggestedPrompt(prompt)}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--foreground)] hover:border-[#246B50]/60 transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChatMessage(input);
            }}
            className="flex gap-2 items-end"
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendChatMessage(input);
                }
              }}
              placeholder="Ask about your career, skills, roadmap, projects, or applications… (Enter to send, Shift+Enter for new line)"
              className="min-h-[56px] max-h-36 resize-none"
              disabled={sending}
            />
            <Button
              type="submit"
              disabled={sending || !input.trim()}
              className="h-11 px-4 shrink-0"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Send
            </Button>
          </form>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(pendingDeleteConv)}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteConv(null);
        }}
        title="Delete conversation?"
        description={
          pendingDeleteConv
            ? `Delete "${pendingDeleteConv.title}" and all its messages from local storage?`
            : ""
        }
        confirmLabel="Delete Conversation"
        onConfirm={() => {
          if (pendingDeleteConv) {
            deleteAgentConversation(pendingDeleteConv.id);
            setPendingDeleteConv(null);
          }
        }}
      />
    </div>
  );
}
