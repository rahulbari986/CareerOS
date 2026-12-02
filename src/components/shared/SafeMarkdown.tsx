"use client";

import React from "react";

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded bg-[var(--secondary)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--foreground)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--foreground)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function SafeMarkdown({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2.5 text-sm leading-relaxed">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, "");
          return (
            <pre
              key={segIdx}
              className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[#252923] p-3 font-mono text-xs text-[#F7F6F2]"
            >
              <code>{inner.trim()}</code>
            </pre>
          );
        }

        const lines = segment.split("\n");
        const blocks: React.ReactNode[] = [];
        let listBuffer: { ordered: boolean; items: string[] } | null = null;

        const flushList = (keyPrefix: string) => {
          if (!listBuffer) return;
          if (listBuffer.ordered) {
            blocks.push(
              <ol
                key={`${keyPrefix}-ol`}
                className="list-decimal pl-5 space-y-1 text-sm"
              >
                {listBuffer.items.map((item, i) => (
                  <li key={i}>{renderInlineFormatting(item)}</li>
                ))}
              </ol>
            );
          } else {
            blocks.push(
              <ul
                key={`${keyPrefix}-ul`}
                className="list-disc pl-5 space-y-1 text-sm"
              >
                {listBuffer.items.map((item, i) => (
                  <li key={i}>{renderInlineFormatting(item)}</li>
                ))}
              </ul>
            );
          }
          listBuffer = null;
        };

        lines.forEach((line, lineIdx) => {
          const trimmed = line.trim();
          const key = `${segIdx}-${lineIdx}`;

          if (!trimmed) {
            flushList(key);
            return;
          }

          if (trimmed.startsWith("### ")) {
            flushList(key);
            blocks.push(
              <h4 key={key} className="font-semibold text-sm pt-1">
                {renderInlineFormatting(trimmed.slice(4))}
              </h4>
            );
            return;
          }

          if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
            flushList(key);
            const titleText = trimmed.replace(/^#{1,2}\s+/, "");
            blocks.push(
              <h3 key={key} className="font-editorial text-base font-semibold pt-1">
                {renderInlineFormatting(titleText)}
              </h3>
            );
            return;
          }

          const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
          if (ulMatch && ulMatch[1]) {
            if (listBuffer && listBuffer.ordered) flushList(key);
            if (!listBuffer) listBuffer = { ordered: false, items: [] };
            listBuffer.items.push(ulMatch[1]);
            return;
          }

          const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
          if (olMatch && olMatch[1]) {
            if (listBuffer && !listBuffer.ordered) flushList(key);
            if (!listBuffer) listBuffer = { ordered: true, items: [] };
            listBuffer.items.push(olMatch[1]);
            return;
          }

          flushList(key);
          blocks.push(<p key={key}>{renderInlineFormatting(trimmed)}</p>);
        });

        flushList(`${segIdx}-end`);
        return <React.Fragment key={segIdx}>{blocks}</React.Fragment>;
      })}
    </div>
  );
}
