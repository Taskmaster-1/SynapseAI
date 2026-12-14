"use client";

import { type Attachment, withAttachments } from "@synapse/core/ui";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Check,
  Cpu,
  GitPullRequest,
  History,
  ListTodo,
  Mail,
  Repeat,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ApprovalCompact } from "@/components/approval/approval-compact";
import { Horizon } from "@/components/horizon";
import { Composer, type ComposerHandle } from "@/components/task/composer";
import { useAttachments } from "@/components/task/files";
import { useToast } from "@/components/toast";
import {
  Monogram,
  Page,
  SectionTitle,
  Skeleton,
  StatusDot,
  statusLabel,
  TaintShield,
  taskStatus,
} from "@/components/ui";
import {
  type Approval,
  type Automation,
  api,
  type ChatSummary,
  type Connection,
  errorMessage,
  type Onboarding,
} from "@/lib/api";
import { describeCron } from "@/lib/cron";
import {
  cx,
  firstName,
  formatCost,
  formatDateTime,
  formatRelative,
  greeting,
  plural,
  stripMarkdown,
} from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useWorkspace } from "@/lib/workspace";

const SUGGESTIONS: Record<string, string[]> = {
  github: ["Triage my open PRs", "Summarise new issues in my repos"],
  linear: ["What's on my plate this week?", "Draft a weekly update from Linear"],
  gmail: ["Draft replies to anything urgent in my inbox"],
  google: ["What's on my calendar tomorrow?"],
  notion: ["Find my latest meeting notes in Notion"],
  slack: ["Catch me up on Slack since yesterday"],
  sentry: ["What new errors showed up this week?"],
};
const GENERAL = [
  "Search my knowledge base for our refund policy",
  "What do you remember about me?",
];

function suggestionsFor(conns: Connection[] | undefined): string[] {
  const out: string[] = [];
  for (const c of conns ?? []) {
    if (c.status !== "active") continue;
    // Directory apps bring their own starter asks; one each, so several apps all get a turn.
    if (c.examples[0]) {
      out.push(c.examples[0]);
      continue;
    }
    const key = Object.keys(SUGGESTIONS).find((k) => c.name.toLowerCase().includes(k));
    if (key) out.push(...SUGGESTIONS[key]!);
  }
  return [...new Set([...out, ...GENERAL])].slice(0, 4);
}

const MODEL_SETTINGS = "/settings?section=models";
const MEETING_PROMPT =
  "Schedule a 30-minute meeting called Design review for tomorrow at 3 pm. Do not invite anyone.";

export default function HomePage() {
  const router = useRouter();
  const toast = useToast();
  const { tasks, approvals, user, todaySpend, reload } = useWorkspace();
  const conns = useApi(() => api.connections());
  const autos = useApi(() => api.automations());
  const onboarding = useApi(() => api.onboarding());
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [guideHidden, setGuideHidden] = useState(true);
  const hiddenKey = user ? `synapse-guide-hidden:${user.id}` : null;
  const modelMissing = onboarding.data?.model === null;
  const refreshSetup = onboarding.reload;
  const refreshConnections = conns.reload;
  useEffect(() => {
    const refresh = () => {
      void refreshSetup();
      void refreshConnections();
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refreshSetup, refreshConnections]);
  const composer = useRef<ComposerHandle>(null);
  const attach = useAttachments();

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("new")) {
      composer.current?.focus();
      router.replace("/");
    }
  }, [router]);

  useEffect(() => {
    if (!hiddenKey) return;
    try {
      setGuideHidden(localStorage.getItem(hiddenKey) === "1");
    } catch {
      setGuideHidden(false);
    }
  }, [hiddenKey]);

  async function start(content: string, files: Attachment[] = []) {
    const text = withAttachments(content.trim(), files);
    if (!text || sending || attach.uploading) return;
    setSending(true);
    try {
      const { chat } = await api.createChat(text);
      attach.clear();
      void reload();
      router.push(`/t/${chat.id}`);
    } catch (err) {
      toast(errorMessage(err), "error");
      setSending(false);
    }
  }

  const running = (tasks ?? []).filter((t) => taskStatus(t.status) === "running").length;
  const needs = approvals?.length ?? 0;
  // Rows approved here stay while their undo window runs, even after a reload drops them.
  const [held, setHeld] = useState<Record<string, Approval>>({});
  const rows = useMemo(() => {
    if (!approvals) return approvals;
    const live = new Set(approvals.map((a) => a.toolCallId));
    const kept = Object.values(held).filter((a) => !live.has(a.toolCallId));
    return [...kept, ...approvals].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [approvals, held]);
  const listed = rows?.length ?? 0;
  const name = firstName(user?.name);
  const suggestions = useMemo(() => suggestionsFor(conns.data?.connections), [conns.data]);

  // First-run guide: shown to new accounts until every step is done (or it's hidden).
  const hasTask = (tasks?.length ?? 0) > 0;
  const setup = onboarding.data;
  const connected =
    setup?.hasIntegration || conns.data?.connections.some((c) => c.status === "active");
  const showGuide =
    !guideHidden &&
    setup &&
    conns.data !== undefined &&
    tasks !== null &&
    tasks.length < 5 &&
    !setup.steps.approved;

  function hideGuide() {
    setGuideHidden(true);
    try {
      if (hiddenKey) localStorage.setItem(hiddenKey, "1");
    } catch {
      // storage unavailable: hidden for this visit only
    }
  }

  const list = autos.data?.automations;

  return (
    <Page>
      <section className="briefing">
        <Horizon compact />
        <div className="relative">
          <p
            className="flex items-center gap-2 text-13 font-medium text-fg-muted"
            suppressHydrationWarning
          >
            <CalendarDays className="size-4 text-accent" />
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
          <h1
            className="mt-3 text-[clamp(32px,3.6vw,52px)] font-medium leading-[1.06] tracking-[-0.055em] text-fg"
            suppressHydrationWarning
          >
            {greeting()}
            {name ? (
              <>
                ,{" "}
                <span className="ml-1 font-serif text-[1.18em] font-normal tracking-[-0.035em] text-accent italic">
                  {name}
                </span>
              </>
            ) : null}
            .
          </h1>
          <div className="mt-2.5 text-13 text-fg-muted">
            {tasks === null ? (
              <Skeleton className="h-4 w-64" />
            ) : (
              <Summary needs={needs} running={running} spend={todaySpend} />
            )}
          </div>
        </div>
      </section>

      <section className="relative">
        <Composer
          id="home-composer"
          handle={composer}
          size="lg"
          label="New task"
          value={draft}
          onChange={setDraft}
          onSend={() => void start(draft, attach.ready)}
          attach={attach}
          sending={sending}
          sendDisabled={modelMissing || (!setup && onboarding.loading)}
          placeholder="What would you like to get done?"
          autoFocus
          footer={
            modelMissing ? (
              <Link
                className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline"
                href={MODEL_SETTINGS}
                target={draft || attach.items.length ? "_blank" : undefined}
              >
                <Cpu className="size-4" /> Set up a model to start tasks{" "}
                <ArrowUpRight className="size-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-accent" />
                Approval rules apply
              </span>
            )
          }
        />
        <fieldset
          key={conns.data ? "personalized" : "general"}
          className="suggestions mt-4 flex min-w-0 flex-wrap gap-2"
          aria-label="Suggested tasks"
        >
          {suggestions.map((s) => {
            const [Icon, tone] = suggestionIcon(s);
            return (
              <button
                key={s}
                type="button"
                disabled={sending}
                onClick={() => {
                  setDraft(s);
                  composer.current?.focus();
                }}
                title={s}
                aria-pressed={draft === s}
                className="prompt-chip inline-flex min-h-9 max-w-full items-center gap-2 rounded-[10px] border border-line bg-surface px-3 py-1.5 text-left text-12 text-fg-muted disabled:opacity-50"
              >
                <Icon className={cx("size-4 shrink-0", tone)} />
                <span className="truncate">{s}</span>
                <ArrowUpRight className="suggestion-arrow size-3.5 shrink-0" />
              </button>
            );
          })}
        </fieldset>
      </section>

      {showGuide ? (
        <FirstRunGuide
          setup={setup}
          connected={Boolean(connected)}
          waiting={needs}
          onWrite={() => {
            if (setup.steps.google && !draft.trim() && !attach.items.length)
              setDraft(MEETING_PROMPT);
            composer.current?.focus();
          }}
          hasDraft={Boolean(draft.trim() || attach.items.length)}
          onHide={hideGuide}
        />
      ) : null}

      {listed > 0 || !showGuide ? (
        <section className="mt-10" aria-labelledby="needs-you">
          <SectionTitle
            action={
              needs > 0 ? (
                <Link
                  href="/inbox"
                  className="inline-flex items-center gap-1 text-13 text-fg-muted hover:text-fg"
                >
                  Open inbox <ArrowRight className="size-3.5" />
                </Link>
              ) : undefined
            }
          >
            <span id="needs-you" className="inline-flex items-center gap-2.5">
              Needs approval
              {needs > 0 ? (
                <span className="tabular rounded-full bg-attention-soft px-2 py-0.5 font-sans text-12 font-medium text-attention">
                  {needs}
                </span>
              ) : null}
            </span>
          </SectionTitle>
          {approvals === null ? (
            <Skeleton className="h-16 rounded-card" />
          ) : listed === 0 ? (
            <p className="flex items-center gap-2.5 text-14 text-fg-muted">
              <span className="grid size-5 place-items-center rounded-full bg-ok-soft text-ok">
                <Check className="size-3" strokeWidth={2.5} />
              </span>
              All clear. Requests for approval will appear here.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {rows!.slice(0, 3).map((a) => (
                <li key={a.toolCallId}>
                  <ApprovalCompact
                    approval={a}
                    onHold={() => setHeld((h) => ({ ...h, [a.toolCallId]: a }))}
                    onDone={() => {
                      setHeld((h) => {
                        const { [a.toolCallId]: _gone, ...rest } = h;
                        return rest;
                      });
                      void reload();
                      void refreshSetup();
                    }}
                  />
                </li>
              ))}
              {listed > 3 ? (
                <li>
                  <Link href="/inbox" className="text-13 text-fg-muted hover:text-fg">
                    and {plural(listed - 3, "more")} in the inbox
                  </Link>
                </li>
              ) : null}
            </ul>
          )}
        </section>
      ) : null}

      {hasTask || tasks === null || !showGuide ? (
        <section className="mt-10" aria-labelledby="recent">
          <SectionTitle
            action={
              hasTask ? (
                <Link
                  href="/activity"
                  className="inline-flex items-center gap-1 text-13 text-fg-muted hover:text-fg"
                >
                  Activity <ArrowRight className="size-3.5" />
                </Link>
              ) : undefined
            }
          >
            <span id="recent" className="flex items-center gap-2">
              <History className="size-[17px] text-fg-faint" /> Recent tasks
            </span>
          </SectionTitle>
          {tasks === null ? (
            <TaskRowsSkeleton />
          ) : tasks.length === 0 ? (
            <p className="text-14 text-fg-muted">
              Nothing yet. Your tasks will collect here, newest first.
            </p>
          ) : (
            <ul className="recent-list divide-y divide-line overflow-hidden rounded-[16px] border border-line bg-surface">
              {tasks.slice(0, 6).map((t) => (
                <li key={t.id}>
                  <TaskRow task={t} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {(list && list.length > 0) || !showGuide ? (
        <section className="mt-10" aria-labelledby="scheduled">
          <SectionTitle
            action={
              <Link
                href="/automations"
                className="inline-flex items-center gap-1 text-13 text-fg-muted hover:text-fg"
              >
                All automations <ArrowRight className="size-3.5" />
              </Link>
            }
          >
            <span id="scheduled" className="flex items-center gap-2">
              <CalendarClock className="size-[17px] text-fg-faint" />
              Scheduled
            </span>
          </SectionTitle>
          {!list ? (
            <TaskRowsSkeleton rows={1} />
          ) : list.length === 0 ? (
            <ScheduleInvite />
          ) : (
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {list.map((a) => (
                <li key={a.id}>
                  <ScheduleTicket automation={a} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </Page>
  );
}

function suggestionIcon(text: string): [typeof Mail, string] {
  if (/PRs|repo|github/i.test(text)) return [GitPullRequest, "text-[light-dark(#7552cf,#bba1ff)]"];
  if (/calendar|meet/i.test(text)) return [CalendarRange, "text-accent"];
  if (/inbox|mail|replies/.test(text)) return [Mail, "text-attention"];
  if (/knowledge|policy/.test(text)) return [BookOpen, "text-ok"];
  if (/plate|issue|task/.test(text)) return [ListTodo, "text-accent"];
  return [Sparkles, "text-[light-dark(#bb4882,#ff99c6)]"];
}

function Summary({
  needs,
  running,
  spend,
}: {
  needs: number;
  running: number;
  spend: number | null;
}) {
  const parts: { key: string; node: ReactNode }[] = [
    {
      key: "needs",
      node: needs ? (
        <Link
          href="/inbox"
          className="inline-flex items-center gap-1.5 font-medium text-attention hover:underline"
        >
          <span className="size-1.5 rounded-full bg-attention" />
          {plural(needs, "action")} awaiting approval
        </Link>
      ) : (
        "All caught up"
      ),
    },
  ];
  if (running)
    parts.push({
      key: "running",
      node: (
        <span className="inline-flex items-center gap-1.5">
          <span className="anim-pulse size-1.5 rounded-full bg-accent" />
          {plural(running, "task")} running
        </span>
      ),
    });
  if (spend != null)
    parts.push({
      key: "spend",
      node: (
        <Link href="/activity" className="tabular hover:text-accent">
          {formatCost(spend)} spent today
        </Link>
      ),
    });
  return (
    <p className="flex flex-col flex-wrap items-start gap-x-2.5 gap-y-1 sm:flex-row sm:items-center">
      {parts.map((p, i) => (
        <span key={p.key} className="inline-flex items-center gap-2.5">
          {i > 0 ? <span className="hidden text-fg-faint sm:inline">·</span> : null}
          {p.node}
        </span>
      ))}
    </p>
  );
}

// ---------- First run ----------

const ink = { color: "var(--ink)" } as CSSProperties;
/** Fields stay paper-coloured in both themes, so shared bits inside render the light way. */
const lightScope = {
  "--surface": "#ffffff",
  "--fg": "#131e34",
  "--mono-mix": "22%",
} as CSSProperties;

function FirstRunGuide({
  setup,
  connected,
  waiting,
  onWrite,
  hasDraft,
  onHide,
}: {
  setup: Onboarding;
  connected: boolean;
  waiting: number;
  onWrite: () => void;
  hasDraft: boolean;
  onHide: () => void;
}) {
  const { model, steps } = setup;
  const showGoogle = steps.google || (setup.googleAvailable && !connected);
  const count = Number(Boolean(model)) + Number(connected);
  const next = !model ? 1 : !connected ? 2 : 3;

  return (
    <section className="mt-6 md:mt-10" aria-labelledby="guide-h">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <p className="eyebrow">Getting started · {count} of 3 done</p>
          <h2
            id="guide-h"
            className="mt-2 text-[23px] font-semibold leading-tight tracking-[-0.035em] text-fg"
          >
            Your first approval
          </h2>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onHide}>
          Hide guide
        </button>
      </div>
      <ol className="guide-list grid gap-2 md:grid-cols-3 md:gap-3">
        <GuideStep
          n={1}
          field="var(--lilac)"
          done={Boolean(model)}
          next={next === 1}
          title="Choose a model"
          body={
            model
              ? "Your first available model will handle new tasks. You can change it in Settings."
              : "Add a provider key and choose a model, or use one configured on your server."
          }
          art={
            <span className="grid size-10 place-items-center rounded-xl bg-white/90 shadow-sm">
              <Cpu className="size-6 text-[#315de3]" />
            </span>
          }
          action={
            model ? (
              <DoneLine>{model.slice(model.indexOf(":") + 1)}</DoneLine>
            ) : (
              <InkLink href={MODEL_SETTINGS} newTab={hasDraft}>
                Set up a model
              </InkLink>
            )
          }
        />
        <GuideStep
          n={2}
          field="var(--sage)"
          done={connected}
          next={next === 2}
          title={showGoogle ? "Connect Google" : "Connect an app"}
          body={
            showGoogle
              ? "Use Gmail and Calendar to draft replies, find free time and schedule meetings."
              : "Connect a work account or choose an app from the directory."
          }
          art={
            <div className="flex -space-x-1">
              {(showGoogle ? ["Gmail", "Calendar"] : ["GitHub", "Linear", "Notion"]).map((name) => (
                <Monogram key={name} name={name} size={34} round />
              ))}
            </div>
          }
          action={
            connected ? (
              <DoneLine>{steps.google ? "Google connected" : "App connected"}</DoneLine>
            ) : (
              <InkLink href="/connections" newTab={hasDraft}>
                {showGoogle ? "Connect Google" : "Browse apps"}
              </InkLink>
            )
          }
        />
        <GuideStep
          n={3}
          field="var(--field-amber)"
          done={false}
          next={next === 3}
          title={
            waiting
              ? "Review your request"
              : steps.google
                ? "Schedule a meeting"
                : "Review an action"
          }
          body={
            waiting
              ? "Check the details before you approve, edit or deny the request."
              : steps.google
                ? "Start with a 30-minute calendar event for yourself. Edit the prompt before sending."
                : "Ask for a change in a connected app. You can review the details from your inbox."
          }
          art={
            <span className="stamp text-[13px]" style={ink}>
              Approved
            </span>
          }
          action={
            waiting ? (
              <InkLink href="/inbox">
                Review {waiting === 1 ? "request" : plural(waiting, "request")}
              </InkLink>
            ) : (
              <button
                type="button"
                className={cx(inkPill, "disabled:opacity-45")}
                disabled={!model || !connected}
                onClick={onWrite}
              >
                {hasDraft ? "Continue draft" : steps.google ? "Try a meeting" : "Write a task"}
                <ArrowUpRight className="size-4" />
              </button>
            )
          }
        />
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-13 text-fg-muted">
        {steps.google && !steps.writingStyle ? (
          <Link className="hover:text-accent hover:underline" href="/knowledge?tab=memory">
            Learn your writing style
          </Link>
        ) : null}
        {!steps.automation ? (
          <Link
            className="inline-flex items-center gap-1.5 hover:text-accent hover:underline"
            href="/automations"
          >
            <Repeat className="size-4" /> Explore automation templates
          </Link>
        ) : null}
      </div>
    </section>
  );
}

function GuideStep({
  n,
  field,
  done,
  next,
  title,
  body,
  art,
  action,
}: {
  n: number;
  field: string;
  done: boolean;
  next: boolean;
  title: string;
  body: string;
  art: ReactNode;
  action: ReactNode;
}) {
  return (
    <li
      className={cx(
        "guide-step relative flex flex-col overflow-hidden rounded-[18px] p-5 transition-[opacity,box-shadow] duration-200",
        next && "shadow-[var(--slip-shadow)]",
        done ? "max-md:py-2 max-md:pr-24" : "max-md:p-4",
      )}
      style={{ background: field, ...ink, ...lightScope }}
      aria-current={next ? "step" : undefined}
    >
      <div className="hidden items-start justify-between gap-3 md:flex">
        <span className="text-[30px] font-medium leading-none tracking-tight">{n}</span>
        <span
          className="mt-1 font-mono text-[10.5px] font-medium tracking-[0.14em] uppercase"
          style={{ opacity: 0.65 }}
        >
          {/* Done steps carry a stamp in this corner instead. */}
          {done ? null : next ? "Up next" : `Step ${n}`}
        </span>
      </div>
      <div aria-hidden="true" className="my-5 hidden h-10 items-center md:flex">
        {art}
      </div>
      <h3
        className={cx(
          "text-[19px] font-semibold leading-tight tracking-[-0.025em]",
          done && "max-md:sr-only",
        )}
      >
        {done ? (
          <span className="sr-only">Done: </span>
        ) : (
          <span
            aria-hidden="true"
            className="mr-2 inline-grid size-6 place-items-center rounded-full bg-white/65 text-13 align-top md:hidden"
          >
            {n}
          </span>
        )}
        {title}
      </h3>
      <p className={cx("mt-1.5 flex-1 text-13", done && "max-md:hidden")} style={{ opacity: 0.72 }}>
        {body}
      </p>
      <div className={cx("flex min-h-9 items-center md:mt-5", !done && "mt-3")}>{action}</div>
      {done ? (
        <span
          aria-hidden="true"
          className="stamp pointer-events-none absolute top-3.5 right-4 md:top-5 bg-[color-mix(in_srgb,var(--paper)_35%,transparent)] text-[12px]"
          style={{ color: "#18794e", rotate: "6deg" }}
        >
          Done
        </span>
      ) : null}
    </li>
  );
}

function DoneLine({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 text-13 font-medium">
      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#131e34] text-[#ffffff]">
        <Check className="size-3" strokeWidth={2.75} />
      </span>
      <span className="truncate">{children}</span>
    </span>
  );
}

const inkPill =
  "group inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[#131e34] px-4 text-13 font-medium text-white transition-colors duration-150 hover:bg-[#2b36b8]";

function InkLink({
  href,
  children,
  newTab,
}: {
  href: string;
  children: ReactNode;
  newTab?: boolean;
}) {
  return (
    <Link href={href} className={inkPill} target={newTab ? "_blank" : undefined}>
      {children}
      <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}

// ---------- Rows ----------

function TaskRow({ task: t }: { task: ChatSummary }) {
  const status = t.pendingApprovals > 0 ? "needs" : taskStatus(t.status);
  const snippet = stripMarkdown(t.snippet);
  const loud = status === "needs" || status === "running" || status === "failed";
  return (
    <Link
      href={`/t/${t.id}`}
      className="flex items-start gap-3.5 px-4 py-3.5 transition-colors duration-150 hover:bg-hover md:px-5"
    >
      <span className="pt-[8px]">
        <StatusDot status={status} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-14 font-medium text-fg">{t.title || "Untitled"}</span>
          {t.tainted ? <TaintShield interactive={false} /> : null}
        </span>
        {snippet ? (
          <span className="mt-0.5 line-clamp-1 text-13 text-fg-muted">{snippet}</span>
        ) : null}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5 pt-px">
        <span className="text-12 text-fg-faint" title={formatDateTime(t.updatedAt)}>
          {loud ? (
            <span
              className={cx(
                "font-medium",
                status === "needs" && "text-attention",
                status === "running" && "text-accent",
                status === "failed" && "text-danger",
              )}
            >
              {statusLabel(status)}
            </span>
          ) : (
            formatRelative(t.updatedAt)
          )}
        </span>
        <span className={cx("tabular text-12", t.costUsd ? "text-fg-muted" : "text-fg-faint")}>
          {formatCost(t.costUsd)}
        </span>
      </span>
    </Link>
  );
}

function splitSchedule(cron: string): [string, string | null] {
  const d = describeCron(cron);
  if (!d) return [cron, null];
  const [when, at] = d.split(" at ");
  return at ? [when!, at] : [d, null];
}

function ScheduleTicket({ automation: a }: { automation: Automation }) {
  const [when, at] = splitSchedule(a.schedule);
  return (
    <Link
      href={a.chatId ? `/t/${a.chatId}` : "/automations"}
      className={cx(
        "flex h-full items-stretch overflow-hidden rounded-[14px] border border-line bg-surface transition-colors duration-150 hover:border-line-strong",
        !a.enabled && "opacity-70",
      )}
    >
      <span className="flex w-[86px] shrink-0 flex-col justify-center border-r border-dashed border-line-strong bg-sunken/60 px-3 py-3 text-center">
        <span className="tabular text-[19px] font-semibold tracking-tight text-fg">
          {at ?? "—"}
        </span>
        <span className="mt-1 truncate font-mono text-[10px] tracking-[0.1em] text-fg-faint uppercase">
          {at ? when : "Custom"}
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center px-4 py-3">
        <span className="truncate text-14 font-medium text-fg">{a.name}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-12 text-fg-muted">
          <Repeat className={cx("size-3", a.enabled ? "text-accent" : "text-fg-faint")} />
          <span className="truncate" title={formatDateTime(a.nextRunAt)}>
            {a.enabled
              ? at
                ? `Next ${formatRelative(a.nextRunAt)}`
                : `${when} · next ${formatRelative(a.nextRunAt)}`
              : "Paused"}
          </span>
        </span>
      </span>
    </Link>
  );
}

function ScheduleInvite() {
  return (
    <Link
      href="/automations?new=1"
      className="group flex items-center gap-4 rounded-[14px] border border-line bg-surface p-3 pr-4 transition-colors duration-150 hover:border-line-strong"
    >
      <span
        aria-hidden="true"
        className="flex w-[86px] shrink-0 flex-col items-center rounded-[10px] border border-dashed border-line-strong px-2 py-2.5 text-fg-faint"
      >
        <span className="tabular font-serif text-[22px] leading-none">8:00</span>
        <span className="mt-1 font-mono text-[9.5px] tracking-[0.1em] uppercase">Weekdays</span>
      </span>
      <span className="min-w-0 flex-1 text-13 text-fg-muted">
        <span className="block text-14 font-medium text-fg">Put something on a schedule</span>A
        morning brief every weekday, a Friday wrap-up. Set it once.
      </span>
      <ArrowRight className="size-4 shrink-0 text-fg-faint transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-fg" />
    </Link>
  );
}

function TaskRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="divide-y divide-line rounded-[16px] border border-line bg-surface">
      {Array.from({ length: rows }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows
        <div key={i} className="flex items-center gap-3 px-4 py-3.5">
          <Skeleton className="size-2 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
