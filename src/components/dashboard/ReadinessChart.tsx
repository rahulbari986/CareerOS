"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SkillGapItem } from "@/types/career";

interface ReadinessChartProps {
  items: SkillGapItem[];
}

export function ReadinessChart({ items }: ReadinessChartProps) {
  const data = items.slice(0, 6).map((item) => ({
    name:
      item.skill.length > 18 ? `${item.skill.slice(0, 17)}…` : item.skill,
    fullName: item.skill,
    current: item.currentLevel,
    required: item.requiredLevel,
    gap: Math.max(0, item.requiredLevel - item.currentLevel),
  }));

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-[var(--muted-foreground)]">
        No skill gap telemetry yet. Run Skill Gap Analysis to populate this chart.
      </div>
    );
  }

  const summaryText = data
    .map((d) => `${d.fullName}: ${d.current}% vs ${d.required}% target`)
    .join("; ");

  return (
    <div
      className="h-60 w-full"
      role="region"
      aria-label="Skill Readiness vs. Target Benchmark Chart"
    >
      <p className="sr-only">{summaryText}</p>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 18, left: 4, bottom: 4 }}
          barGap={4}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="var(--border)"
          />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={132}
            tick={{ fontSize: 11, fill: "var(--foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--secondary)", opacity: 0.5 }}
            contentStyle={{
              backgroundColor: "var(--popover)",
              borderColor: "var(--border)",
              borderRadius: "8px",
              fontSize: "12px",
              color: "var(--foreground)",
            }}
            formatter={(value: number, key: string) => [
              `${value}%`,
              key === "current" ? "Current Proficiency" : "Target Benchmark",
            ]}
          />
          <Bar dataKey="current" radius={[0, 4, 4, 0]} barSize={10}>
            {data.map((entry, idx) => (
              <Cell
                key={idx}
                fill={
                  entry.current >= entry.required
                    ? "#246B50"
                    : entry.gap >= 25
                      ? "#D77B58"
                      : "#5B5E57"
                }
              />
            ))}
          </Bar>
          <Bar
            dataKey="required"
            fill="#C8D98A"
            radius={[0, 4, 4, 0]}
            barSize={6}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
