import { describe, expect, test } from "bun:test";
import { parseEnv } from "node:util";
import { loadConfig } from "./config";
import { configuredModel } from "./user-models";

const base = { NODE_ENV: "test", SYNAPSE_SECRET: "x".repeat(32) };

describe("config", () => {
  test("a copied .env.example starts with local defaults and no providers", async () => {
    const template = parseEnv(
      await Bun.file(new URL("../../../.env.example", import.meta.url)).text(),
    );
    const config = loadConfig({ ...template, ...base });
    expect(config.DATABASE_URL).toBe("pglite://.data/pglite");
    expect(config.secret).toBe(base.SYNAPSE_SECRET);
    expect(config.serverKeys).toEqual({});
    expect(config.google).toBeNull();
    expect(config.webSearch).toBeNull();
    expect(config.embedding).toBeNull();
    expect(config.SYNAPSE_MODELS).toEqual(loadConfig(base).SYNAPSE_MODELS);
  });

  test("empty placeholders do not mask invalid configuration or weaken production", () => {
    expect(() => loadConfig({ NODE_ENV: "production", SYNAPSE_SECRET: "" })).toThrow(
      "SYNAPSE_SECRET is required",
    );
    expect(() => loadConfig({ ...base, SYNAPSE_SECRET: "too short" })).toThrow();
    expect(() => loadConfig({ ...base, OPENAI_COMPATIBLE_BASE_URL: "invalid" })).toThrow();
    expect(() => loadConfig({ ...base, WEB_SEARCH_PROVIDER: "invalid" })).toThrow();
    expect(
      loadConfig({ ...base, SYNAPSE_MODELS: "", SYNAPSE_SUMMARY_MODEL: "" }).SYNAPSE_MODELS,
    ).toEqual(loadConfig(base).SYNAPSE_MODELS);
  });

  test("a configured server endpoint can run without a personal key", () => {
    const local = loadConfig({
      ...base,
      OPENAI_COMPATIBLE_BASE_URL: "http://127.0.0.1:9876/v1",
      SYNAPSE_MODELS: "openai-compatible:local",
    });
    expect(configuredModel(local, undefined)).toBe("openai-compatible:local");
    expect(
      configuredModel(local, { models: { chain: ["openai:gpt-5"] }, providerKeys: null }),
    ).toBeNull();
  });

  test("defaults to Claude direct", () => {
    const c = loadConfig({ ...base, ANTHROPIC_API_KEY: "a" });
    expect(c.SYNAPSE_MODELS).toEqual(["anthropic:claude-opus-5-5", "anthropic:claude-sonnet-5-5"]);
    expect(c.SYNAPSE_SUMMARY_MODEL).toBe("anthropic:claude-haiku-5-5");
  });

  test("defaults to Claude through the gateway when it is the only key", () => {
    const c = loadConfig({ ...base, AI_GATEWAY_API_KEY: "g" });
    expect(c.SYNAPSE_MODELS).toEqual([
      "gateway:anthropic/claude-opus-5.5",
      "gateway:anthropic/claude-sonnet-5.5",
    ]);
    expect(c.SYNAPSE_SUMMARY_MODEL).toBe("gateway:anthropic/claude-haiku-5.5");
    expect(c.serverKeys.gateway).toBe("g");
  });

  test("an explicit chain wins", () => {
    const c = loadConfig({ ...base, AI_GATEWAY_API_KEY: "g", SYNAPSE_MODELS: "openai:gpt-5" });
    expect(c.SYNAPSE_MODELS).toEqual(["openai:gpt-5"]);
  });

  test("the GitHub tools share the sign-in app unless a dedicated one is set", () => {
    expect(loadConfig(base).github).toBeNull();
    const signIn = { ...base, GITHUB_CLIENT_ID: "a", GITHUB_CLIENT_SECRET: "b" };
    expect(loadConfig(signIn).github).toMatchObject({ clientId: "a", sharedWithSignIn: true });
    const own = { ...signIn, GITHUB_TOOLS_CLIENT_ID: "c", GITHUB_TOOLS_CLIENT_SECRET: "d" };
    expect(loadConfig(own).github).toEqual({
      clientId: "c",
      clientSecret: "d",
      publicUrl: "http://localhost:3000",
    });
    expect(() => loadConfig({ ...signIn, GITHUB_TOOLS_CLIENT_ID: "c" })).toThrow(
      "Set both GITHUB_TOOLS_CLIENT_ID",
    );
  });
});
