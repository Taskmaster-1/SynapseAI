import { schema } from "@synapse/db";
import { and, eq, isNotNull, ne } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv } from "../http";
import { configuredModel } from "../user-models";

/** The Home checklist and optional follow-ups, scoped to the signed-in user. */
export const onboarding = new Hono<AppEnv>().get("/", async (c) => {
  const { config, database } = c.var.services;
  const { db } = database;
  const userId = c.var.user.id;
  const exists = async (q: Promise<unknown[]>) => (await q).length > 0;
  const [[settings], active, slack, writingStyle, automation, approved] = await Promise.all([
    db
      .select({
        models: schema.userSettings.models,
        providerKeys: schema.userSettings.providerKeys,
      })
      .from(schema.userSettings)
      .where(eq(schema.userSettings.userId, userId))
      .limit(1),
    db
      .select({ provider: schema.integrations.provider })
      .from(schema.integrations)
      .where(and(eq(schema.integrations.userId, userId), eq(schema.integrations.status, "active"))),
    config.slack
      ? exists(
          db
            .select({ id: schema.slackAccounts.userId })
            .from(schema.slackAccounts)
            .where(
              and(
                eq(schema.slackAccounts.userId, userId),
                eq(schema.slackAccounts.status, "active"),
                isNotNull(schema.slackAccounts.userToken),
              ),
            )
            .limit(1),
        )
      : false,
    exists(
      db
        .select({ id: schema.memories.id })
        .from(schema.memories)
        .where(and(eq(schema.memories.userId, userId), eq(schema.memories.source, "style")))
        .limit(1),
    ),
    exists(
      db
        .select({ id: schema.automations.id })
        .from(schema.automations)
        .where(and(eq(schema.automations.userId, userId), eq(schema.automations.enabled, true)))
        .limit(1),
    ),
    exists(
      db
        .select({ id: schema.toolCalls.id })
        .from(schema.toolCalls)
        .where(
          and(
            eq(schema.toolCalls.userId, userId),
            eq(schema.toolCalls.decidedBy, userId),
            ne(schema.toolCalls.status, "denied"),
          ),
        )
        .limit(1),
    ),
  ]);
  const google = Boolean(config.google) && active.some((item) => item.provider === "google");
  return c.json({
    model: configuredModel(config, settings),
    hasIntegration: slack || active.some(({ provider }) => Boolean(config[provider])),
    googleAvailable: Boolean(config.google),
    steps: { google, writingStyle, automation, approved },
  });
});
