import {
  createModel,
  type ModelSpec,
  type ProviderKeys,
  type ProviderName,
  parseModelRef,
} from "@synapse/core";
import type { schema } from "@synapse/db";
import type { LanguageModel } from "ai";
import type { Config } from "./config";
import { log } from "./log";
import type { Services } from "./services";

type ModelSettings = Pick<typeof schema.userSettings.$inferSelect, "providerKeys" | "models">;

/** Check configuration only. Keys stay sealed and no request goes to a provider. */
export function providerConfigured(
  config: Config,
  settings: Pick<ModelSettings, "providerKeys"> | undefined,
  provider: ProviderName,
) {
  if (provider === "openai-compatible") return Boolean(config.serverKeys.openaiCompatible);
  return Boolean(config.serverKeys[provider] || settings?.providerKeys?.[provider]);
}

export function configuredModel(config: Config, settings: ModelSettings | undefined) {
  const chain = settings?.models?.chain;
  for (const ref of chain?.length ? chain : config.SYNAPSE_MODELS) {
    try {
      if (providerConfigured(config, settings, parseModelRef(ref).provider)) return ref;
    } catch {
      // Skip unsupported custom refs just as the worker does.
    }
  }
  return null;
}

export type ResolvedModel = { spec: ModelSpec; model: LanguageModel };

/**
 * The user's model chain (or the server default), with their own provider keys over the
 * server's. Refs that can't be built (unknown provider, no key) are skipped.
 */
export async function resolveModels(
  s: Services,
  settings: typeof schema.userSettings.$inferSelect | undefined,
  refs = settings?.models?.chain?.length ? settings.models.chain : s.config.SYNAPSE_MODELS,
): Promise<ResolvedModel[]> {
  const keys: ProviderKeys = { ...s.config.serverKeys };
  for (const [provider, sealed] of Object.entries(settings?.providerKeys ?? {})) {
    const key = await s.box.open(sealed);
    if (
      provider === "anthropic" ||
      provider === "openai" ||
      provider === "google" ||
      provider === "gateway"
    )
      keys[provider] = key;
  }
  const out: ResolvedModel[] = [];
  for (const ref of refs) {
    try {
      const spec = parseModelRef(ref);
      out.push({ spec, model: createModel(spec, keys) });
    } catch (error) {
      log.warn("skipping model", { ref, error: String(error) });
    }
  }
  return out;
}
