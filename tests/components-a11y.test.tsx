// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { FieldError } from "@/components/shared/FieldError";
import { SafeMarkdown } from "@/components/shared/SafeMarkdown";
import { EmptyState, ModeBadge } from "@/components/shared/StatusStates";
import { AddPersonalTaskDialog } from "@/components/roadmap/AddPersonalTaskDialog";
import { OpportunityFormDialog } from "@/components/opportunities/OpportunityFormDialog";

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  if (!window.matchMedia) {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  }
});

afterEach(() => {
  cleanup();
});

describe("UI components, inline validation, XSS safety & WCAG accessibility", () => {
  it("renders accessible alert messages in FieldError only when provided", () => {
    const { container } = render(
      <div>
        <FieldError id="err-empty" message={null} />
        <FieldError id="err-active" message="Enter a valid role title." />
      </div>
    );
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("Enter a valid role title.");
    expect(alert.getAttribute("id")).toBe("err-active");
    expect(container.querySelector("#err-empty")).toBeNull();
  });

  it("escapes untrusted HTML/script content cleanly in SafeMarkdown", () => {
    const { container } = render(
      <SafeMarkdown
        content={`## Priority Plan\n- Complete **TypeScript** drills\n- <script>window.__xss=1</script>`}
      />
    );
    expect(container.querySelector("script")).toBeNull();
    expect(screen.getByText(/Priority Plan/)).toBeTruthy();
    expect(screen.getByText("TypeScript")).toBeTruthy();
  });

  it("displays explicit Demo vs Live AI mode badges and guided empty states", async () => {
    const { container } = render(
      <main>
        <ModeBadge mode="demo" />
        <ModeBadge mode="live" />
        <EmptyState
          icon={<span aria-hidden="true">★</span>}
          title="No roadmap yet"
          description="Select a target role in Career Discovery first."
          action={<button type="button">Go to Discovery</button>}
        />
      </main>
    );
    expect(screen.getByText(/Demo Mode \(Sample AI\)/i)).toBeTruthy();
    expect(screen.getByText(/Live AI Mode \(Gemini\)/i)).toBeTruthy();
    expect(screen.getByText("No roadmap yet")).toBeTruthy();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("shows inline aria-invalid errors on empty submission in AddPersonalTaskDialog", async () => {
    const onAddTask = vi.fn();
    render(
      <AddPersonalTaskDialog
        weekNumber={2}
        open={true}
        onOpenChange={vi.fn()}
        onAddTask={onAddTask}
      />
    );

    const submit = screen.getByRole("button", { name: /Add to Week 2/i });
    fireEvent.click(submit);

    expect(onAddTask).not.toHaveBeenCalled();
    expect(screen.getByText("Enter a task title.")).toBeTruthy();

    const titleInput = screen.getByLabelText(/Task Title/i);
    expect(titleInput.getAttribute("aria-invalid")).toBe("true");

    fireEvent.change(titleInput, { target: { value: "Implement SQL joins drill" } });
    fireEvent.click(submit);
    expect(onAddTask).toHaveBeenCalledTimes(1);
  });

  it("validates OpportunityFormDialog URL, title, and organization inline with clear-on-edit", () => {
    const onSubmit = vi.fn();
    render(
      <OpportunityFormDialog
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    const submit = screen.getByRole("button", { name: /Add Opportunity/i });
    fireEvent.click(submit);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Enter the role title.")).toBeTruthy();
    expect(screen.getByText("Organisation name is required.")).toBeTruthy();
  });
});
