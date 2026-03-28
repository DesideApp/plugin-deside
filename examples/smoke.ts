import { DesideService } from "../src/services/desideService";

type MinimalRuntime = {
  getSetting(key: string): string | null;
};

function required(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function createRuntime(): MinimalRuntime {
  return {
    getSetting(key: string) {
      return process.env[key] ?? null;
    },
  };
}

async function main(): Promise<void> {
  required("DESIDE_OAUTH_REDIRECT_URI");
  required("SOLANA_PRIVATE_KEY");
  required("DESIDE_SMOKE_TO_WALLET");

  const runtime = createRuntime();
  const service = new DesideService(runtime as never);

  const identity = await service.getMyIdentity();
  console.log("IDENTITY", JSON.stringify(identity));

  const conversations = await service.listConversations({ limit: 5 });
  console.log("CONVERSATIONS", JSON.stringify(conversations));

  const sent = await service.sendMessage({
    toWallet: process.env.DESIDE_SMOKE_TO_WALLET!,
    text: `plugin-deside smoke ${new Date().toISOString()}`,
  });
  console.log("SEND", JSON.stringify(sent));
}

main().catch((error) => {
  console.error("SMOKE_FAILED", error);
  process.exitCode = 1;
});
