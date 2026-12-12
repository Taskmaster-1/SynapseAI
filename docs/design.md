# Design

SynapseAI's UI is an **agent workspace**: you hand off tasks, watch them happen, and
decide on anything that acts in the world. Two ideas drive every screen:

1. **Approvals are the hero.** The most important moment in the product is "the agent
   wants to send/change/delete something — yes or no?" It must be instantly legible: what
   exactly will happen, where, and why we're asking.
2. **Calm transparency.** Everything the agent did is visible (activity timeline, cost,
   which tools, whether it read untrusted content) but quiet until you look.

## Visual language

- **Colour and hierarchy.** Use white space and dark navy text for legibility. Cobalt
  identifies primary actions, links and focus. Amber marks pending decisions, green
  confirms success and red marks errors or destructive actions. Pair colour with a label
  or icon. Approval slips retain their dashed rules and signature line.
- **Type.** Use Geist for controls, titles and reading, Instrument Serif for the name in
  the greeting, editorial emphasis and draft text, and Geist Mono for technical details.
  Use tabular numbers for spending and counts.
- **Themes.** The workspace starts in light mode. The account menu and Settings →
  Appearance offer light, dark and system modes. `lib/theme-boot.ts` applies the saved
  preference before paint. Marketing and authentication use a consistent light palette.
- **Tokens.** `apps/web/app/globals.css` defines the full palette, including tinted
  backgrounds and the foreground colour to use on a primary button.

  | Token | Light | Dark | Use |
  |---|---|---|---|
  | `--canvas` | `#FFFFFF` | `#101521` | App background |
  | `--rail` | `#F7F9FC` | `#141B29` | Navigation |
  | `--surface` | `#FFFFFF` | `#181F2E` | Cards and panels |
  | `--sunken` | `#F2F5FA` | `#202A3D` | Wells and code |
  | `--line` | `#E5E9F1` | `#2A3549` | Dividers |
  | `--line-strong` | `#D3DAE6` | `#404E66` | Input borders |
  | `--fg` | `#131E34` | `#EDF2FC` | Text |
  | `--fg-muted` | `#516078` | `#B2BED1` | Secondary text |
  | `--fg-faint` | `#707E96` | `#91A1BC` | Metadata |
  | `--accent` | `#315DE3` | `#8AABFF` | Primary actions and focus |
  | `--attention` | `#AD5707` | `#FFBD62` | Pending approvals |
  | `--danger` | `#B42318` | `#F97066` | Denials and errors |
  | `--ok` | `#117957` | `#4CC38A` | Success |

- **Brand and motion.** Two connected points form a check mark on a rounded tile.
  `Horizon` draws the layered landscape in SVG. Birds drift above the sun, and the
  workspace switches to a moon and stars in dark mode. Section headers pair two
  colourful icons. Tool tiles fall back to an initial. Keep controls responsive during
  animation and support `prefers-reduced-motion` in CSS and timed interactions.
- **Landing page.** Signed-out visitors can edit and approve a sample email, calendar
  event or Slack post. Each example changes the landscape colour. The demo runs
  entirely in the browser. The product tour uses screenshots from the seeded workspace.

## Layout

- **Rail.** The desktop navigation ranges from 214 to 256 px. It groups task creation
  and search above Home, Inbox, Automations, Skills, Knowledge and Connections. Recent
  tasks have a filter. Activity, Settings and the account menu sit at the bottom.
- **Content.** Centre standard pages within 980 px and wide pages within 1152 px.
  Task conversations use an 800 px column.
- **Run panel** (task view only): tabs **Activity** and **Details**. Collapsible; below
  1200 px it becomes a slide-over toggled from the task header; on mobile a bottom sheet.
- **Mobile (< 768 px):** rail becomes a top bar with a menu drawer plus a bottom tab bar
  (Home, Inbox, Tasks, More). Suggestion chips scroll horizontally within the page.

## Screens

### Home `/`
- Show the date, a personalised greeting and a summary of pending approvals, active
  tasks and spending above the composer.
- Suggestions use active connections. Selecting one fills an editable draft. Press
  Enter or select Start task to submit.
- **Needs approval** shows up to three compact previews with Review and Approve actions
  and a link to the full inbox.
- **Recent tasks:** rows with status, title, snippet (markdown stripped), time, cost.
- **Scheduled:** automations with next run ("Weekdays 9:00 · in 14h").
- Empty states teach: no connections → "Connect GitHub, Linear or any MCP server".

### Task `/t/[id]` (old `/c/[id]` redirects)
- Header: editable title, status pill (Running / Needs you / Done / Failed / Stopped),
  taint shield (amber shield icon + tooltip "Read outside content — actions need
  approval") when `tainted`, Stop button while active, run-panel toggle, ⋯ menu (rename,
  delete).
- Conversation: user messages are right-aligned soft bubbles; agent messages are full
  width with no bubble. Tool calls render as a compact **step group** inline ("Used 2
  tools · gmail, linear ▸") that expands to rows; the full story lives in the Activity tab.
  Handover rows render as a divider "Earlier conversation summarised".
- **Approval card** (inline, and identical in Inbox): a paper slip.
  - Header over a dashed rule: pulsing amber dot + "Needs your sign-off", with the
    connection monogram and effect pill on the right.
  - Title: the tool's `preview` ("Email bob@acme.com — “Re: Sync tomorrow?”"), falling back
    to a humanised tool name ("gmail · Send email").
  - Meta row: connection monogram + name, effect pill, the `reason` sentence. If the run is
    tainted, the shield and the taint sentence lead.
  - **Payload, not JSON:** render the input as labelled fields. Strings with newlines
    render as preserved-whitespace text blocks; recognise email-like shapes
    (`to`/`cc`/`subject`/`body`) and render them like an email; arrays as chips; nested
    objects as indented groups; a "View raw" toggle shows pretty JSON.
  - **Edit** turns fields into inputs/textareas in place (raw JSON editor for anything
    nested), with "Edited" badge; Approve sends the edited input.
  - Footer is a signature line ("Your signature"): **Approve** (accent, ⌘↵), **Edit**,
    **Deny** (opens an inline reason field, Enter to send), and a quiet "Always allow…"
    link to Settings → Approval rules prefilled with the tool name.
  - After the decision an APPROVED (green) or DENIED (red) stamp lands on the slip, then
    it collapses to a one-line receipt ("Approved by you · sent" / "Denied: <reason>").
- **Run receipt:** when a run completes with nothing waiting, a small printed receipt
  (perforated edges, mono) lists the steps, model, tools, tokens, time and total cost.
- Composer pinned at the bottom: auto-growing textarea, Enter to send, Shift+Enter newline;
  while a run is active the button reads "Queue" with hint "The agent will read this at
  its next step".
- **Activity tab:** vertical timeline of steps: icon (connection monogram or built-in
  icon), preview/humanised name, effect pill, status (spinner / check / amber / x /
  question mark for `unknown`), duration; click expands input and output (output
  truncated with "Show all"). Taint event marked ("Read outside content here").
- **Details tab:** model, steps, tokens in/out, cost, started/finished, trigger, policy
  decisions summary (n allowed automatically, n approved, n denied).

### Inbox `/inbox`
Two-pane: list on the left (grouped by task, newest first, preview + effect + age),
selected approval on the right (full approval card + the task's last agent message for
context + "Open task"). Keyboard: `j`/`k` move, `a` approve, `d` deny, `e` edit. Empty
state in serif: "All clear." with a muted line about what lands here.

### Automations `/automations`
Cards: name, prompt excerpt, human schedule ("Weekdays at 9:00 (UTC)") with the cron in
mono beside it, next/last run, enabled switch, Run now, Edit. Editor in a side sheet with
schedule presets and a live "Next 3 runs" preview computed client-side for presets.

### Skills `/skills`
Create or import instructions, manage custom skills and toggle built-in skills. A
side panel collects the name, description and instructions.

### Knowledge `/knowledge`
Tabs **Documents** (drop zone, list, search with highlighted passages) and **Memory**
(notes list with source "You"/"Agent", inline edit, add).

### Connections `/connections`
Grid of connection cards (tool icon, name, URL host, status pill, tools count) → detail
sheet listing tools with effect selector per tool and a short explainer of effects.
App directory below: search, category chips, one-click Connect per app (starter ask quoted
on each card). "Add custom server" sheet: URL/token form. OAuth "Authorize" flow and
`?connected=` / `?error=` toasts.

### Settings `/settings`
Sections cover General, Notifications, Models & keys, Budgets, Approval rules, Team and
Appearance. **Approval rules** reads like sentences: "When **gmail · send email**
and **to** ends with **@acme.com** → **Allow**", drag to reorder, defaults per effect as a
segmented control.

### Activity `/activity`
Usage summary (today, 7 days, 30 days spend; small bar chart of daily spend), runs table
(status, task, trigger, model, steps, tokens, cost, time) with a detail sheet showing the
tool-call audit trail (who decided, when, reason).

### Sign in / Sign up
The desktop view pairs an animated approval slip over a sunrise with a focused form.
On smaller screens the form takes priority, with the landscape below it. Team invites,
missing pages and recovery screens reuse the same visual language.

## Interaction details

- Command palette (⌘K / Ctrl+K): New task, go to any page, search tasks by title.
- Toasts bottom-right (bottom-center on mobile), auto-dismiss 4 s, never for errors that
  need action.
- Focus rings: 2 px accent outline with 2 px offset. Everything reachable by keyboard.
- Numbers: money `$0.04` (under $0.01 → "<$0.01"), tokens `12.3k`, times relative ("2m
  ago") with absolute on hover.
- Loading: skeletons that match the final layout; never spinners for whole pages.
