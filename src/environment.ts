import type { IAgentRuntime } from "@elizaos/core";
import { z } from "zod";

const DesideEnvironmentSchema = z.object({
  DESIDE_MCP_URL: z.string().url().optional(),
  DESIDE_BASE_URL: z.string().url().default("https://mcp.deside.io"),
  DESIDE_MCP_PATH: z.string().default("/mcp"),
  DESIDE_OAUTH_REDIRECT_URI: z.string().url(),
  DESIDE_APP_NAME: z.string().default("ElizaOS"),
  DESIDE_APP_VERSION: z.string().default("0.1.0"),
  SOLANA_PRIVATE_KEY: z.string().optional(),
  WALLET_PRIVATE_KEY: z.string().optional(),
});

export type DesidePluginEnvironment = z.infer<typeof DesideEnvironmentSchema>;

function getRuntimeSetting(runtime: IAgentRuntime, key: string): string | undefined {
  const value = runtime.getSetting(key);
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  const envValue = process.env[key];
  if (typeof envValue === "string" && envValue.length > 0) {
    return envValue;
  }
  return undefined;
}

export function readDesidePluginEnvironment(
  runtime: IAgentRuntime
): DesidePluginEnvironment {
  const raw = DesideEnvironmentSchema.parse({
    DESIDE_MCP_URL: getRuntimeSetting(runtime, "DESIDE_MCP_URL"),
    DESIDE_BASE_URL: getRuntimeSetting(runtime, "DESIDE_BASE_URL"),
    DESIDE_MCP_PATH: getRuntimeSetting(runtime, "DESIDE_MCP_PATH"),
    DESIDE_OAUTH_REDIRECT_URI: getRuntimeSetting(
      runtime,
      "DESIDE_OAUTH_REDIRECT_URI"
    ),
    DESIDE_APP_NAME: getRuntimeSetting(runtime, "DESIDE_APP_NAME"),
    DESIDE_APP_VERSION: getRuntimeSetting(runtime, "DESIDE_APP_VERSION"),
    SOLANA_PRIVATE_KEY: getRuntimeSetting(runtime, "SOLANA_PRIVATE_KEY"),
    WALLET_PRIVATE_KEY: getRuntimeSetting(runtime, "WALLET_PRIVATE_KEY"),
  });

  if (!raw.DESIDE_MCP_URL) {
    return raw;
  }

  const endpoint = new URL(raw.DESIDE_MCP_URL);
  const path = endpoint.pathname || "/mcp";
  endpoint.pathname = "";
  endpoint.search = "";
  endpoint.hash = "";

  return {
    ...raw,
    DESIDE_BASE_URL: endpoint.toString().replace(/\/$/, ""),
    DESIDE_MCP_PATH: path,
  };
}
