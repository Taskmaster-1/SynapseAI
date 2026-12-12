"use client";

import { CalendarDays, Check, Mail, MessageSquare, Pencil, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { cx } from "@/lib/format";

const examples = [
  {
    name: "Gmail",
    icon: Mail,
    task: "Reply to Sam about tomorrow’s sync",
    target: "To Sam Chen · Re: Product sync",
    text: "Hi Sam, 3 pm works for me. I’ll bring the updated launch plan.",
    result: "Reply approved",
    tone: "bg-blush/55 text-[#b44823]",
  },
  {
    name: "Calendar",
    icon: CalendarDays,
    task: "Find a time for a design review",
    target: "Tomorrow · 10:00 – 10:30 am · 3 guests",
    text: "Design review with Maya and Leo",
    result: "Event approved",
    tone: "bg-ok-soft text-ok",
  },
  {
    name: "Slack",
    icon: MessageSquare,
    task: "Share the release notes with the team",
    target: "Post to #product",
    text: "The new dashboard is live. Thanks to everyone who tested it this week!",
    result: "Update approved",
    tone: "bg-[#f2ebff] text-[#753bb7]",
  },
];

export function ActionDemo() {
  const [index, setIndex] = useState(0);
  const example = examples[index]!;
  const lastSaved = useRef(example.text);
  const [draft, setDraft] = useState(example.text);
  const [mode, setMode] = useState<"preview" | "edit" | "approved">("preview");
  const reset = (n: number) => {
    setIndex(n);
    lastSaved.current = examples[n]!.text;
    setDraft(lastSaved.current);
    setMode("preview");
  };
  const Icon = example.icon;
  return (
    <div
      data-example={example.name}
      data-mode={mode}
      className="action-demo landing-rise mx-auto w-full max-w-[570px] text-left"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5 sm:px-4">
        <fieldset className="flex gap-0.5" aria-label="Choose a demo">
          {examples.map((ex, n) => (
            <button
              key={ex.name}
              onClick={() => {
                if (index !== n) reset(n);
              }}
              type="button"
              aria-pressed={n === index}
              className={cx(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                n === index ? "bg-accent-soft text-accent" : "text-fg-muted hover:bg-sunken",
              )}
            >
              <ex.icon className="size-4" />
              {ex.name}
            </button>
          ))}
        </fieldset>
        <span className="hidden items-center gap-1.5 text-12 text-fg-faint sm:flex">
          <span className="size-1.5 rounded-full bg-ok" />
          Interactive demo
        </span>
      </div>
      <div className="demo-content p-4 sm:px-6 sm:py-5" key={example.name}>
        <div className="flex items-center gap-3">
          <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", example.tone)}>
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold leading-snug tracking-[-.02em] sm:text-16">
              {example.task}
            </h2>
            <p className="mt-1 text-12 text-fg-muted">{example.target}</p>
          </div>
        </div>
        {mode === "edit" ? (
          <textarea
            value={draft}
            aria-label="Edit example"
            onChange={(e) => setDraft(e.target.value)}
            className="input my-4 block min-h-[76px] resize-y text-13"
            rows={2}
          />
        ) : (
          <p className="demo-copy my-4 min-h-[76px] rounded-xl bg-sunken/80 px-4 py-3 text-13 leading-relaxed whitespace-pre-wrap wrap-anywhere text-fg-muted">
            {draft}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {mode === "approved" ? (
            <>
              <span
                className="demo-approved inline-flex items-center gap-2 text-13 font-medium text-ok"
                role="status"
              >
                <Check className="confirmation-icon size-5" />
                {example.result} · Demo only
              </span>
              <button type="button" className="btn" onClick={() => reset(index)}>
                <RotateCcw className="size-3.5" />
                Replay
              </button>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-2 text-12 font-medium text-attention">
                <span className="signal size-1.5 rounded-full bg-attention" />{" "}
                {mode === "edit" ? "Editing draft" : "Needs approval"}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (mode === "edit") setDraft(lastSaved.current);
                    setMode(mode === "edit" ? "preview" : "edit");
                  }}
                  className="btn btn-ghost px-2"
                >
                  <Pencil className="size-3.5" />
                  {mode === "edit" ? "Cancel" : "Edit"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary px-3"
                  disabled={!draft.trim()}
                  onClick={() => {
                    if (mode === "edit") lastSaved.current = draft;
                    setMode(mode === "edit" ? "preview" : "approved");
                  }}
                >
                  <Check className="size-4" />
                  {mode === "edit" ? "Save" : "Approve"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
