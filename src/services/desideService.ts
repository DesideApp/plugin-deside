import type { IAgentRuntime } from "@elizaos/core";
import { Service } from "@elizaos/core";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import { DesideMcpSdk, type DesideSigner } from "@desideapp/mcp-sdk";
import nacl from "tweetnacl";
import { readDesidePluginEnvironment } from "../environment";

function decodeSecretKey(secret: string): Uint8Array {
  const trimmed = secret.trim();

  if (trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      throw new Error("Expected a JSON array for SOLANA_PRIVATE_KEY.");
    }
    return Uint8Array.from(parsed);
  }

  try {
    return bs58.decode(trimmed);
  } catch {
    return Uint8Array.from(Buffer.from(trimmed, "base64"));
  }
}

function loadSolanaKeypair(runtime: IAgentRuntime): Keypair {
  const env = readDesidePluginEnvironment(runtime);
  const rawSecret = env.SOLANA_PRIVATE_KEY ?? env.WALLET_PRIVATE_KEY;

  if (!rawSecret) {
    throw new Error(
      "Missing SOLANA_PRIVATE_KEY or WALLET_PRIVATE_KEY for @desideapp/plugin-deside."
    );
  }

  const decoded = decodeSecretKey(rawSecret);
  return Keypair.fromSecretKey(decoded);
}

function createSigner(runtime: IAgentRuntime): DesideSigner {
  const keypair = loadSolanaKeypair(runtime);

  return {
    getAddress() {
      return keypair.publicKey.toBase58();
    },
    async signMessage(message: string) {
      const signature = nacl.sign.detached(
        new TextEncoder().encode(message),
        keypair.secretKey
      );

      return {
        signature: Buffer.from(signature).toString("base64"),
      };
    },
  };
}

export class DesideService extends Service {
  static serviceType = "deside";

  capabilityDescription =
    "Provides wallet-authenticated access to Deside messaging through the Deside MCP SDK.";

  private sdk: DesideMcpSdk;
  private signer: DesideSigner;

  constructor(runtime?: IAgentRuntime) {
    super(runtime);

    if (!runtime) {
      throw new Error("DesideService requires an agent runtime.");
    }

    const env = readDesidePluginEnvironment(runtime);

    this.sdk = new DesideMcpSdk({
      baseUrl: env.DESIDE_BASE_URL,
      mcpPath: env.DESIDE_MCP_PATH,
      oauthRedirectUri: env.DESIDE_OAUTH_REDIRECT_URI,
      oauthClientName: env.DESIDE_APP_NAME,
      clientVersion: env.DESIDE_APP_VERSION,
      signatureEncoding: "base64",
    });
    this.signer = createSigner(runtime);
  }

  static async start(runtime: IAgentRuntime): Promise<Service> {
    const service = new DesideService(runtime);
    await service.connect();
    return service;
  }

  async stop(): Promise<void> {}

  async connect(): Promise<void> {
    await this.sdk.connect(this.signer);
  }

  async sendMessage(input: { toWallet: string; text: string }): Promise<unknown> {
    return this.sdk.sendDm(this.signer, {
      to_wallet: input.toWallet,
      text: input.text,
    });
  }

  async listConversations(input?: {
    limit?: number;
    cursor?: string;
  }): Promise<unknown> {
    return this.sdk.listConversations(this.signer, input);
  }

  async readMessages(input: {
    convId: string;
    limit?: number;
    beforeSeq?: number;
  }): Promise<unknown> {
    return this.sdk.readDms(this.signer, {
      conv_id: input.convId,
      limit: input.limit,
      before_seq: input.beforeSeq,
    });
  }

  async getMyIdentity(): Promise<unknown> {
    return this.sdk.getMyIdentity(this.signer, {});
  }

  async getUserInfo(wallet: string): Promise<unknown> {
    return this.sdk.getUserInfo(this.signer, { wallet });
  }

  async searchAgents(input: {
    name?: string;
    wallet?: string;
    category?: string;
    limit?: number;
    offset?: number;
  }): Promise<unknown> {
    return this.sdk.searchAgents(this.signer, input);
  }
}

declare module "@elizaos/core" {
  interface ServiceTypeRegistry {
    DESIDE: "deside";
  }
}
