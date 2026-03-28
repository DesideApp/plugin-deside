import type { Plugin } from "@elizaos/core";
import { createDesideActions } from "./actions";
import { desideProvider } from "./providers";
import { DesideService } from "./services/desideService";

export const desidePlugin: Plugin = {
  name: "deside",
  description: "Deside messaging plugin backed by the Deside MCP SDK.",
  config: {
    DESIDE_BASE_URL: process.env.DESIDE_BASE_URL ?? null,
    DESIDE_MCP_PATH: process.env.DESIDE_MCP_PATH ?? null,
    DESIDE_MCP_URL: process.env.DESIDE_MCP_URL ?? null,
    DESIDE_OAUTH_REDIRECT_URI: process.env.DESIDE_OAUTH_REDIRECT_URI ?? null,
    DESIDE_APP_NAME: process.env.DESIDE_APP_NAME ?? "ElizaOS",
    DESIDE_APP_VERSION: process.env.DESIDE_APP_VERSION ?? "0.1.0",
    SOLANA_PRIVATE_KEY: process.env.SOLANA_PRIVATE_KEY ?? null,
    WALLET_PRIVATE_KEY: process.env.WALLET_PRIVATE_KEY ?? null,
  },
  actions: createDesideActions(),
  providers: [desideProvider],
  services: [DesideService],
};

export default desidePlugin;
