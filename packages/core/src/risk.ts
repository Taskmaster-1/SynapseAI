import type { JSONValue } from "ai";
import { emailsIn } from "./policy";
import type { Effect } from "./types";

/**
 * Plain-language risk facts for an action waiting on a person: one to three short lines
 * ("Sends to 2 people outside acme.com", "Can't be undone") shown as chips on approval
 * cards and in push, Slack and email text. Pure and dependency-free, so the web app
 * imports it directly (`@synapse/core/risk`). The tool's own `preview` stays as it is;
 * these are about consequences, not content.
 */
export interface RiskInput {
  name: string;
  effect: Effect;
  input: unknown;
  /** The task had read outside content (an email, a web page) when this was proposed. */
  tainted?: boolean;
  /**
   * The organisation's email domain (e.g. "acme.com"), when known. Addresses outside it
   * are called out. Use `orgDomain` to derive it from an address.
   */
  domain?: string | null;
}

export const MAX_RISK_FACTS = 4;

/** Webmail domains say nothing about who is "inside": everyone is at gmail.com. */
const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "pm.me",
  "gmx.com",
  "gmx.de",
  "web.de",
  "yandex.ru",
  "mail.ru",
  "qq.com",
  "163.com",
  "zoho.com",
  "fastmail.com",
  "hey.com",
  "example.com",
]);

/** The organisation domain of an address, or null for webmail and unparseable input. */
export function orgDomain(email: string | null | undefined): string | null {
  const at = email?.lastIndexOf("@") ?? -1;
  if (!email || at < 0) return null;
  const domain = email
    .slice(at + 1)
    .trim()
    .toLowerCase();
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return null;
  return PERSONAL_DOMAINS.has(domain) ? null : domain;
}

/** Input fields that name who an action reaches. Body text is not a recipient list. */
const RECIPIENT_KEY =
  /^(to|cc|bcc|recipients?|attendees|guests|invitees|participants|emails?|addresses|share_?with|users?)$/i;

/** Distinct addresses in recipient-like fields, at any depth (e.g. attendees[].email). */
export function recipientsIn(input: unknown): string[] {
  const found = new Set<string>();
  const walk = (v: unknown, inRecipients: boolean) => {
    if (typeof v === "string") {
      if (inRecipients) for (const e of emailsIn(v)) found.add(e);
    } else if (Array.isArray(v)) {
      for (const x of v) walk(x, inRecipients);
    } else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) walk(x, inRecipients || RECIPIENT_KEY.test(k));
    }
  };
  walk(input, false);
  return [...found];
}

function inside(email: string, domain: string) {
  const d = email.slice(email.lastIndexOf("@") + 1);
  return d === domain || d.endsWith(`.${domain}`);
}

const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);

const IRREVERSIBLE = /delete|remove|trash|purge|destroy|drop|erase|archive|cancel|revoke/i;

/** Where a Slack post lands, said plainly: it goes out under the person's own name. */
function slackFact(input: unknown): string {
  const raw = (input as { channel?: unknown } | null)?.channel;
  const v = typeof raw === "string" ? raw.trim().slice(0, 80) : "";
  if (/^[UW][A-Z0-9]{6,}$/.test(v) || /^D[A-Z0-9]{6,}$/.test(v))
    return "Sends a direct message as you";
  const where = /^[CG][A-Z0-9]{6,}$/.test(v) ? v : `#${v.replace(/^#/, "")}`;
  return `Posts as you in ${where}`;
}

const GITHUB_WRITES = new Set(["github_comment", "github_create_issue", "github_update_issue"]);

/** A GitHub write goes out under the person's own account; @mentions notify people. */
function githubFacts(call: RiskInput): string[] {
  const i = (call.input ?? {}) as {
    repo?: unknown;
    number?: unknown;
    body?: unknown;
    state?: unknown;
  };
  const repo =
    typeof i.repo === "string" && i.repo.trim() ? i.repo.trim().slice(0, 100) : "a repository";
  const where = typeof i.number === "number" ? `${repo}#${i.number}` : repo;
  const out = [
    call.name === "github_comment"
      ? `Comments as you on ${where}`
      : call.name === "github_create_issue"
        ? `Opens an issue as you in ${repo}`
        : i.state === "closed"
          ? `Closes ${where} as you`
          : `Changes ${where} as you`,
  ];
  const body = typeof i.body === "string" ? i.body.slice(0, 20_000) : "";
  const mentions = new Set(
    [...body.matchAll(/(?:^|[^\w`])@([A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\/[\w.-]+)?)/g)].map((m) =>
      m[1]!.toLowerCase(),
    ),
  );
  if (mentions.size > 0) out.push(`Notifies ${people(mentions.size)} by @mention`);
  return out;
}

/** A Linear comment or new issue goes out under the person's name, to everyone following. */
function linearFact(call: RiskInput): string | null {
  const i = (call.input ?? {}) as { issue?: unknown; team?: unknown };
  const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 200) : "");
  if (call.name === "linear_comment") {
    // "ENG-123", also out of a link to the issue.
    const ref = /\b[A-Za-z][A-Za-z0-9_]{0,9}-\d+\b/.exec(text(i.issue))?.[0];
    return `Comments as you on ${ref?.toUpperCase() ?? "a Linear issue"}`;
  }
  if (call.name === "linear_create_issue") {
    const team = text(i.team);
    return `Files an issue as you in ${/^[A-Za-z0-9_]{1,10}$/.test(team) ? team.toUpperCase() : "Linear"}`;
  }
  return null;
}

/**
 * A spreadsheet write: how many cells an overwrite replaces, and whether any cell is a
 * formula (cells are entered as typed, so `=IMPORTDATA("https://…")` would fetch, and could
 * leak the sheet, when someone opens it).
 */
function sheetFacts(call: RiskInput): string[] {
  const i = (call.input ?? {}) as { values?: unknown; rows?: unknown; header?: unknown };
  const rows = [i.values, i.rows, i.header ? [i.header] : undefined].flatMap((r) =>
    Array.isArray(r) ? r.filter(Array.isArray) : [],
  ) as unknown[][];
  const out: string[] = [];
  if (call.name === "sheets_update") {
    const n = rows.reduce((sum, r) => sum + r.length, 0);
    out.push(`Overwrites ${n === 1 ? "1 cell" : `${n} cells`}`);
  }
  if (rows.some((r) => r.some((c) => typeof c === "string" && c.trimStart().startsWith("="))))
    out.push("Includes formulas");
  return out;
}

/** Up to four short facts about what approving this would do. */
export function riskFacts(call: RiskInput): string[] {
  const facts: string[] = [];
  const domain = call.domain?.toLowerCase() || null;
  const recipients = recipientsIn(call.input as JSONValue);
  const attendees = (call.input as { attendees?: unknown } | null)?.attendees;
  const noInvites =
    call.name === "calendar_create_event" &&
    call.effect === "send" &&
    !!call.input &&
    typeof call.input === "object" &&
    !Array.isArray(call.input) &&
    (attendees === undefined || (Array.isArray(attendees) && attendees.length === 0)) &&
    recipients.length === 0;
  const linear = call.name.startsWith("linear_") ? linearFact(call) : null;

  if (recipients.length > 0 && (call.effect === "send" || call.effect === "write")) {
    if (domain) {
      const outside = recipients.filter((e) => !inside(e, domain));
      if (outside.length > 0) facts.push(`Sends to ${people(outside.length)} outside ${domain}`);
      else facts.push(`Only people at ${domain}`);
    } else {
      facts.push(`Reaches ${people(recipients.length)}`);
    }
  } else if (noInvites) {
    facts.push("No guests will be invited");
  } else if (call.name === "slack_post_message") {
    facts.push(slackFact(call.input));
  } else if (GITHUB_WRITES.has(call.name)) {
    facts.push(...githubFacts(call));
  } else if (linear) {
    facts.push(linear);
  } else if (call.effect === "send") {
    facts.push("Reaches other people");
  }

  const attached = (call.input as { attachments?: unknown } | null)?.attachments;
  if (Array.isArray(attached) && attached.length > 0 && call.effect !== "read")
    facts.push(`Attaches ${attached.length === 1 ? "1 file" : `${attached.length} files`}`);

  if (call.name.startsWith("sheets_") && call.effect !== "read") facts.push(...sheetFacts(call));

  if (call.effect === "destructive") facts.push("Can't be undone");
  else if (call.effect === "send" && !noInvites) facts.push("Can't be unsent once it goes");
  else if (call.effect === "write" && IRREVERSIBLE.test(call.name))
    facts.push("May not be reversible");

  if (call.tainted) facts.push("After reading outside content");

  return facts.slice(0, MAX_RISK_FACTS);
}
