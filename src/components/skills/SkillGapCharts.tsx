"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SkillGapItem } from "@/types/career";
import { levelToRating } from "@/utils/metrics";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

function truncateLabel(name: string, max = 15): string {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

export function SkillRadarChart({ items }: { items: SkillGapItem[] }) {
  const data = items.slice(0, 8).map((item) => ({
    subject: truncateLabel(item.skill, 16),
    fullName: item.skill,
    current: item.currentRating ?? levelToRating(item.currentLevel),
    required: item.requiredRating ?? levelToRating(item.requiredLevel),
  }));

  if (data.length < 3) {
    return (
      <div className="h-72 flex items-center justify-center text-sm text-[var(--muted-foreground)] text-center px-4">
        Add at least 3 skills or run Skill Gap Analysis to render the proficiency radar.
      </div>
    );
  }

  const radarSummary = data
    .map((d) => `${d.fullName}: ${d.current}/5 vs ${d.required}/5`)
    .join("; ");

  return (
    <div
      className="h-72 w-full"
      role="region"
      aria-label="Proficiency Radar Chart (1 to 5 Scale)"
    >
      <p className="sr-only">{radarSummary}</p>
      <ResponsiveContainer width="100%" height={288} minWidth={0}>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="var(--border)" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fontSize: 11, fill: "var(--foreground)" }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 5]}
            tickCount={6}
            tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
          />
          <Radar
            name="Target Required (1-5)"
            dataKey="required"
            stroke="#D77B58"
            fill="#D77B58"
            fillOpacity={0.18}
            strokeWidth={2}
          />
          <Radar
            name="Current Proficiency (1-5)"
            dataKey="current"
            stroke="#246B50"
            fill="#246B50"
            fillOpacity={0.35}
            strokeWidth={2}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--popover)",
              borderColor: "var(--border)",
              borderRadius: "8px",
              fontSize: "12px",
              color: "var(--foreground)",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SkillComparisonBarChart({ items }: { items: SkillGapItem[] }) {
  const data = items.slice(0, 8).map((item) => ({
    name: truncateLabel(item.skill, 18),
    current: item.currentRating ?? levelToRating(item.currentLevel),
    required: item.requiredRating ?? levelToRating(item.requiredLevel),
  }));

  if (data.length === 0) {
    return (
      <div className="h-72 flex items-center justify-center text-sm text-[var(--muted-foreground)]">
        No skills tracked yet.
      </div>
    );
  }

  const barSummary = data
    .map((d) => `${d.name}: ${d.current}/5 vs ${d.required}/5 required`)
    .join("; ");

  return (
    <div
      className="h-72 w-full"
      role="region"
      aria-label="Current vs Required Skill Bars Chart"
    >
      <p className="sr-only">{barSummary}</p>
      <ResponsiveContainer width="100%" height={288} minWidth={0}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 6, right: 16, left: 6, bottom: 6 }}
          barGap={4}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="var(--border)"
          />
          <XAxis
            type="number"
            domain={[0, 5]}
            ticks={[0, 1, 2, 3, 4, 5]}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={130}
            tick={{ fontSize: 11, fill: "var(--foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--secondary)", opacity: 0.45 }}
            contentStyle={{
              backgroundColor: "var(--popover)",
              borderColor: "var(--border)",
              borderRadius: "8px",
              fontSize: "12px",
              color: "var(--foreground)",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar
            dataKey="current"
            name="Current (1-5)"
            fill="#246B50"
            radius={[0, 4, 4, 0]}
            barSize={9}
          />
          <Bar
            dataKey="required"
            name="Required (1-5)"
            fill="#D77B58"
            radius={[0, 4, 4, 0]}
            barSize={7}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SkillCategoryBreakdown({ items }: { items: SkillGapItem[] }) {
  const categories: { label: string; key: "technical" | "soft" }[] = [
    { label: "Technical Skills", key: "technical" },
    { label: "Soft & Leadership Skills", key: "soft" },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="font-editorial text-xl">
          Skill Category Breakdown
        </CardTitle>
        <CardDescription>
          Balance between core engineering capabilities and communication/product skills.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        {categories.map((cat) => {
          const group = items.filter((i) => i.category === cat.key);
          const count = group.length;
          const mastered = group.filter((i) => i.status === "mastered").length;
          const avgCurrent =
            count === 0
              ? 0
              : Number(
                  (
                    group.reduce(
                      (s, i) =>
                        s + (i.currentRating ?? levelToRating(i.currentLevel)),
                      0
                    ) / count
                  ).toFixed(1)
                );
          const avgRequired =
            count === 0
              ? 0
              : Number(
                  (
                    group.reduce(
                      (s, i) =>
                        s + (i.requiredRating ?? levelToRating(i.requiredLevel)),
                      0
                    ) / count
                  ).toFixed(1)
                );
          const readinessPct =
            count === 0
              ? 0
              : Math.round(
                  (group.reduce(
                    (s, i) =>
                      s + Math.min(1, i.currentLevel / Math.max(1, i.requiredLevel)),
                    0
                  ) /
                    count) *
                    100
                );

          return (
            <div
              key={cat.key}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/55 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">{cat.label}</h4>
                <span className="text-xs font-semibold tabular-nums text-[#246B50] dark:text-[#7CD3AF]">
                  {readinessPct}% ready
                </span>
              </div>
              <Progress value={readinessPct} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-foreground)] tabular-nums">
                <span>
                  {mastered}/{count} mastered
                </span>
                <span>
                  Avg {avgCurrent}/5 vs {avgRequired}/5 target
                </span>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
