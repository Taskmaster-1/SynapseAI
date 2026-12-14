<h1 align="center">
  <img src="apps/web/app/icon.svg" width="34" height="34" alt="" align="absmiddle">
  SynapseAI
</h1>

<p align="center">
  <strong>An AI agent that asks before it acts.</strong><br>
  Open source and self-hosted. Works with Gmail, Calendar, Slack, GitHub, Linear and MCP.
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="docs/api.md">API</a>
</p>

<picture>
  <source media="(max-width: 540px)" srcset="docs/screenshots/landing-mobile.webp">
  <img width="100%" src="docs/screenshots/landing.webp" alt="Synapse landing page with a sample Gmail reply ready to edit or approve, and tabs for Calendar and Slack">
</picture>

> Check whether I’m free at 3 pm tomorrow and draft a reply to Sam.

Synapse checks Google Calendar, finds the Gmail thread and writes a draft. Review the recipient and message, edit the reply or send it back with instructions. If you close the tab, the draft waits in your inbox for approval.

## Quick start

### Try it locally

With [Bun](https://bun.sh) 1.3 or later, you can explore the demo without Docker, a model key or connected accounts.

```sh
git clone https://github.com/Taskmaster-1/SynapseAI
cd SynapseAI
bun install --frozen-lockfile
bun run seed    # Optional sample account for local use only
bun run dev
```

- **Try the landing page** at [localhost:3000/welcome](http://localhost:3000/welcome). Switch between Gmail, Calendar and Slack, edit a sample, then approve and replay it. The demo runs in your browser and sends nothing.
- **Explore the workspace** by [signing in](http://localhost:3000/sign-in) with `demo@synapse.local` and `synapse-demo-password` after seeding. Open **Inbox** to inspect a pending email or **Activity** to see a completed run.
- **Run your own tasks** with a [new account](http://localhost:3000/sign-up). The Home guide helps you choose a model and connect an app. With [Google configured](docs/google.md), **Try a meeting** fills in an editable request for a 30-minute event with no guests. Check the time and guest list before approving.

The web app runs on port 3000 and proxies the API on port 8787. The local database uses [PGlite](https://pglite.dev) in `apps/server/.data/`. Stop the server before seeding an existing installation.

> [!TIP]
> For local development you can skip `.env` or copy `.env.example` to `.env`. Blank database and secret fields use the embedded database and a locally generated secret. Production requires an explicit `SYNAPSE_SECRET`.

<details>
<summary><strong>Self-host with Docker Compose and Postgres</strong></summary>

From the cloned repository, copy the configuration template and generate a secret.

```sh
cp .env.example .env
openssl rand -base64 32
```

Set `SYNAPSE_SECRET` in `.env` to the generated value. Add a model key such as `ANTHROPIC_API_KEY` or `AI_GATEWAY_API_KEY`. Set `PUBLIC_URL` to the address people will use if you serve the app outside localhost.

```sh
docker compose up -d
```

Open [localhost:3000](http://localhost:3000). Compose starts the web app, API, worker and Postgres with pgvector. See the [configuration template](.env.example) for model, integration and notification options.

</details>

## Screenshots

Follow a task from the home screen to the approval inbox. Select any screenshot to open the full image.

| Start a task | Review a draft |
| :---: | :---: |
| [![Home with suggested tasks, an email awaiting approval and recent runs](docs/screenshots/home.png)](docs/screenshots/home.png) | [![Task view with the full email draft and an activity timeline](docs/screenshots/task.png)](docs/screenshots/task.png) |
| **Approval inbox** | **Activity and spend** |
| [![Dark inbox showing the recipient, risk warnings and approval controls](docs/screenshots/inbox-dark.png)](docs/screenshots/inbox-dark.png) | [![Dark activity dashboard showing daily spend, run status, models and tokens](docs/screenshots/activity-dark.webp)](docs/screenshots/activity-dark.webp) |

### On your phone

Review pending work, approve an email and check the cost of a completed task.

<p align="center">
  <a href="docs/screenshots/mobile-home.webp"><img width="31%" src="docs/screenshots/mobile-home.webp" alt="Mobile home with one pending action"></a>
  <a href="docs/screenshots/mobile-approval.webp"><img width="31%" src="docs/screenshots/mobile-approval.webp" alt="Mobile inbox with the full draft and buttons to approve, edit or deny"></a>
  <a href="docs/screenshots/mobile-receipt.webp"><img width="31%" src="docs/screenshots/mobile-receipt.webp" alt="Morning brief receipt listing tools, token counts, elapsed time and cost"></a>
</p>

<details>
<summary><strong>More screenshots from the landing page</strong></summary>

### Approvals and notifications

| Plans, rules and the undo window | Phone, Slack, email and the app |
| --- | --- |
| [![A suggested rule, an editable action plan and the countdown to undo a send](docs/screenshots/landing-rules.webp)](docs/screenshots/landing-rules.webp) | [![A phone notification with an Undo button beside the available approval channels](docs/screenshots/landing-approvals.webp)](docs/screenshots/landing-approvals.webp) |

### Automations

[![Examples of automations triggered by a schedule, a new email or a webhook](docs/screenshots/landing-automations.webp)](docs/screenshots/landing-automations.webp)

</details>

## Features

[Integrations](#integrations) · [Approval policy](#approval-policy) · [Architecture](#architecture) · [Development](#development)

### Hand off a task

- **Follow live progress.** See each tool call and result as the task runs. Reconnect to resume the stream. A new instruction during a run takes effect at the next step. If an action is awaiting approval, the new instruction replaces it.
- **Schedule recurring work.** Start tasks on a schedule, when Gmail receives a matching message or when an app calls a webhook. Ask for a [reminder or follow-up](docs/api.md#scheduled-from-chat) in chat, such as “If Sam hasn’t replied by Friday, draft a follow-up in this thread.”
- **Reuse instructions.** Start with six [built-in skills](docs/skills.md), import a `SKILL.md` file or save a routine from a chat. Synapse loads each skill on demand and records which version it used. Skills grant no permissions.

### Review what changes

- **Inspect the full action.** Edit a draft, approve several pending actions together or deny a request with a reason. For a multi-step plan, remove individual steps before signing off. Approved sends and deletes have a configurable undo window of 10 seconds by default.
- **Choose where to respond.** Review in the inbox, from a [phone notification](docs/notifications.md) or in a [Slack DM](docs/slack.md). Email alerts link back to the waiting task.
- **Set limits.** The [policy engine](#approval-policy) evaluates tool arguments before execution. It flags new recipients found in outside content. Repeated approvals can suggest a rule for you to review and remove later.
- **Share oversight.** [Teams](docs/teams.md) can require admin review or two different approvers, set reminders and expiry, and export a CSV audit log. Tasks, connections and memory stay personal.

### Work with files and knowledge

- Attach files up to 25 MB each. Synapse can read text and PDFs, inspect supported images up to 5 MB, and show you which attachments will go out with an email.
- Search uploaded documents using full-text search and optional pgvector embeddings. Read and edit saved memories. Web search supports Tavily, Brave and Exa.
- Ask for calculations on CSV, JSON or text files. The `run_code` tool runs JavaScript in an isolated QuickJS WebAssembly environment with a five-second time limit, 64 MB of memory and no network or disk access.

### Track runs and costs

- Set per-run and daily budgets. Synapse checks limits before each model call and records the steps, model, tokens, decisions and cost in **Activity**.
- Choose Anthropic, OpenAI, Google, Vercel AI Gateway or an OpenAI-compatible endpoint such as Ollama or vLLM. Configure a fallback chain or let users supply their own keys.
- Postgres stores checkpoints and pending decisions. Workers can resume after a restart. If a worker loses contact during an external action, Synapse reports the outcome as `unknown` instead of automatically repeating it.

## Integrations

| Connect | What you can ask Synapse to do |
| --- | --- |
| [Gmail and Google Calendar](docs/google.md) | Find a thread, read attachments, draft a reply, check availability and move a meeting. |
| [Drive, Docs, Sheets and Contacts](docs/google.md) | Find a document, look up a contact or add invoice totals to a spreadsheet. Review proposed cell changes in a table. |
| [Slack](docs/slack.md) | Search messages, read a thread and draft a channel update or DM. |
| [GitHub](docs/github.md) | Review pull requests, inspect checks, comment on pull requests and manage issues. |
| [Linear](docs/linear.md) | Find assigned work, file an issue, update its status or add a comment. |
| [Model Context Protocol](https://modelcontextprotocol.io) | Browse 41 apps including Notion, Jira, Stripe and Sentry, or add a Streamable HTTP server with OAuth 2.1 and PKCE or a bearer token. |

| App directory | Skills library |
| --- | --- |
| [![Directory of apps with categories, example tasks and connection status](docs/screenshots/apps.webp)](docs/screenshots/apps.webp) | [![Skills library with custom skill creation, inbox triage and follow-up routines](docs/screenshots/skills.webp)](docs/screenshots/skills.webp) |

## Architecture

```
 Browser ──HTTP──▶ Next.js (apps/web) ──/api proxy──▶ API (apps/server, Hono)
    ▲                                                   │  writes runs, decisions
    └────────── SSE: replay from run_events, then tail ─┤
                                                        ▼
                                             Postgres (+pgvector)
                                                        ▲  claim (lease, SKIP LOCKED)
                                       Workers ─────────┘
                                         └─ runtime (packages/core): one model step at a time
                                            ├─ policy engine (effects, rules, taint, budgets)
                                            ├─ tools (packages/tools): Google, MCP, web, knowledge, memory
                                            └─ models: AI SDK providers + fallback chain
```

| Package | What it is |
|---|---|
| `packages/core` | Runs the agent loop, evaluates policies, manages approvals, compacts context and handles model fallback. |
| `packages/db` | Drizzle schema and migrations, Postgres store for the runtime, run leasing, ordered event log, secret encryption. |
| `packages/tools` | Gmail, Calendar, Drive, Sheets and Contacts, Slack, GitHub, Linear, MCP client with OAuth, SSRF guard, web search/fetch, knowledge base, memory. |
| `packages/evals` | Tests task completion and safety with simulated users. |
| `apps/server` | HTTP API, auth, SSE, worker. |
| `apps/web` | Next.js UI. |

### Scaling out

With Postgres, run the API and workers separately using `ROLE=api` and `ROLE=worker`. Workers coordinate through row leases (`FOR UPDATE SKIP LOCKED`) and send events to API instances through `LISTEN/NOTIFY`.

[Architecture guide](docs/architecture.md) · [HTTP API](docs/api.md) · [Design guide](docs/design.md) · [Security](SECURITY.md)

## Approval policy

Synapse evaluates each tool call in [code](packages/core/src/policy.ts). The default policy allows reads and asks before writes, sends and destructive actions. The first matching rule applies unless any matching rule says `block`.

This example allows issue creation in one GitHub repository, allows Gmail sends when every address is internal and blocks calendar deletions.

```json
[
  {
    "tool": "github_create_issue",
    "decision": "allow",
    "when": [{ "path": "repo", "op": "equals", "value": "acme/sandbox" }]
  },
  {
    "tool": "gmail_send",
    "decision": "allow",
    "when": [{ "path": "*", "op": "emailsEndWith", "value": ["@acme.com"] }]
  },
  { "tool": "calendar_delete_event", "decision": "block" }
]
```

**After reading outside content**, such as an email, web page or MCP result, the run is marked as tainted. An automatic `allow` becomes a request for approval on any non-read action. If a destination first appeared in that content, the approval names it. A previously approved plan or learned rule cannot grant permission for that new destination.

In a [team workspace](docs/teams.md), the stricter of the team and personal decisions wins. MCP tools inherit effects from their annotations. Unclassified tools default to destructive until you change their effect in **Connections**.

## Evals

```sh
bun test                                                        # includes scripted eval smoke tests
ANTHROPIC_API_KEY=… bun run evals --model anthropic:claude-sonnet-5-5 --k 3   # live; costs money
AI_GATEWAY_API_KEY=… bun run evals --model gateway:anthropic/claude-sonnet-5.5 --k 3
```

Each scenario runs `k` times. **pass^k** counts only scenarios that pass every attempt.

## Development

```sh
bun test            # unit + integration (PGlite, in-process MCP server)
bun run typecheck
bun run lint        # Biome
bunx playwright install chromium  # once, for browser tests
bun run test:e2e    # desktop and phone layouts
```

The browser tests run the web app on port 3117 and an isolated API and worker on port 8799. They use an in-memory database, a simulated Google account and a local model fixture. They check that an approval survives a refresh, the calendar stays unchanged until approval and the receipt matches the completed task.

See the [contributing guide](CONTRIBUTING.md). The v1 FastAPI app is available in the Git history before the v2 rewrite.

## License

[MIT](LICENSE)
