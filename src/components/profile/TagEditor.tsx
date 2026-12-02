"use client";

import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface TagEditorProps {
  label: string;
  placeholder: string;
  items: string[];
  onChange: (items: string[]) => void;
  helperText?: string;
}

export function TagEditor({
  label,
  placeholder,
  items,
  onChange,
  helperText,
}: TagEditorProps) {
  const [draft, setDraft] = useState("");

  function handleAdd() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (items.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      setDraft("");
      return;
    }
    onChange([...items, trimmed]);
    setDraft("");
  }

  function handleRemove(target: string) {
    onChange(items.filter((i) => i !== target));
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-[var(--foreground)]">
        {label}
      </label>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
        />
        <Button type="button" variant="secondary" onClick={handleAdd}>
          <Plus className="h-4 w-4" />
          Add
        </Button>
      </div>
      {helperText && (
        <p className="text-xs text-[var(--muted-foreground)]">{helperText}</p>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        {items.length === 0 ? (
          <span className="text-xs text-[var(--muted-foreground)] italic">
            None added yet.
          </span>
        ) : (
          items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--foreground)]"
            >
              {item}
              <button
                type="button"
                onClick={() => handleRemove(item)}
                aria-label={`Remove ${item}`}
                className="text-[var(--muted-foreground)] hover:text-[#D77B58] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))
        )}
      </div>
    </div>
  );
}
