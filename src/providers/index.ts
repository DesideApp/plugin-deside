import type { Memory, Provider, State } from "@elizaos/core";
import type { IAgentRuntime, ProviderValue } from "@elizaos/core";
import { readDesidePluginEnvironment } from "../environment";
import { DesideService } from "../services/desideService";

function toProviderValue(value: unknown): ProviderValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  try {
    return JSON.parse(JSON.stringify(value)) as ProviderValue;
  } catch {
    return String(value);
  }
}

export const desideProvider: Provider = {
  name: "deside",
  description:
    "Provides current Deside plugin configuration and identity context.",
  dynamic: true,
  async get(runtime: IAgentRuntime, _message: Memory, _state: State) {
    const env = readDesidePluginEnvironment(runtime);
    const service = runtime.getService<DesideService>("deside");
    const identity = service ? await service.getMyIdentity().catch(() => null) : null;

    return {
      text: identity
        ? "Deside is configured and the current identity is available."
        : "Deside is configured but identity is not loaded yet.",
      values: {
        deside_base_url: env.DESIDE_BASE_URL,
        deside_mcp_path: env.DESIDE_MCP_PATH,
        deside_app_name: env.DESIDE_APP_NAME,
      },
      data: {
        identity: toProviderValue(identity),
      },
    };
  },
};
