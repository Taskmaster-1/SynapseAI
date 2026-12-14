import { fakeGoogle } from "@synapse/tools/testing";
import { createApp } from "../src/app";
import { loadConfig } from "../src/config";
import { createServices } from "../src/services";
import { Worker } from "../src/worker";

// Explicit config keeps the test independent of local credentials and data.
const config = loadConfig({
  NODE_ENV: "test",
  DATABASE_URL: "pglite://memory",
  PUBLIC_URL: "http://127.0.0.1:3117",
  SYNAPSE_SECRET: crypto.randomUUID(),
  GOOGLE_CLIENT_ID: "test-client",
  GOOGLE_CLIENT_SECRET: "test-secret",
  SYNAPSE_PRICE_SYNC: "false",
  OPENAI_COMPATIBLE_BASE_URL: "http://127.0.0.1:8799/v1",
});
const google = fakeGoogle({ email: "ada@example.com" });
config.google!.fetch = google.fetch;
const services = await createServices(config);
const worker = new Worker(services);
await worker.start(1);
const app = createApp(services);

// Exercise the normal model resolution, streaming, approval and resume paths.
async function calendarModel(req: Request) {
  const body = (await req.json()) as {
    model: string;
    messages: { role: string; content: unknown }[];
    tools?: { function: { name: string } }[];
  };
  const result = body.messages.findLast((message) => message.role === "tool");
  const prompt = body.messages.findLast((message) => message.role === "user");
  if (
    body.model !== "calendar-test" ||
    !JSON.stringify(prompt?.content ?? "").includes("Design review") ||
    (!result && !body.tools?.some((t) => t.function.name === "calendar_create_event"))
  ) {
    return new Response("Unexpected model request", { status: 400 });
  }
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const event = {
    title: "Design review",
    start: `${tomorrow}T15:00:00Z`,
    end: `${tomorrow}T15:30:00Z`,
  };
  const delta = result
    ? { role: "assistant", content: "Scheduled the design review." }
    : {
        role: "assistant",
        tool_calls: [
          {
            index: 0,
            id: crypto.randomUUID(),
            type: "function",
            function: { name: "calendar_create_event", arguments: JSON.stringify(event) },
          },
        ],
      };
  const header = {
    id: crypto.randomUUID(),
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model: body.model,
  };
  const chunks = [
    { choices: [{ index: 0, delta, finish_reason: null }] },
    {
      choices: [{ index: 0, delta: {}, finish_reason: result ? "stop" : "tool_calls" }],
      usage: { prompt_tokens: 120, completion_tokens: 35, total_tokens: 155 },
    },
  ];
  return new Response(
    chunks.map((chunk) => `data: ${JSON.stringify({ ...header, ...chunk })}\n\n`).join("") +
      "data: [DONE]\n\n",
    { headers: { "Content-Type": "text/event-stream" } },
  );
}

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 8799,
  idleTimeout: 0,
  fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === "/test/events") return Response.json(google.state.events);
    if (path === "/v1/chat/completions") return calendarModel(req);
    return app.fetch(req);
  },
});

async function stop() {
  await server.stop(true);
  await worker.stop();
  await services.close();
  process.exit(0);
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
