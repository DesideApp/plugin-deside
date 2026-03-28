import type { Plugin } from "@elizaos/core";
import { createDesideActions } from "./actions";
import { desideProvider } from "./providers";
import { DesideService } from "./services/desideService";

export const desidePlugin: Plugin = {
  name: "deside",
  description: "Deside messaging plugin backed by the Deside MCP SDK.",
  actions: createDesideActions(),
  providers: [desideProvider],
  services: [DesideService],
};

export default desidePlugin;
