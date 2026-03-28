import type {
  Action,
  HandlerCallback,
  IAgentRuntime,
  Memory,
  ProviderDataRecord,
  ProviderValue,
  State,
} from "@elizaos/core";
import type { ActionParameters, HandlerOptions } from "@elizaos/core";
import { DesideService } from "../services/desideService";

function getDesideService(runtime: IAgentRuntime): DesideService {
  const service = runtime.getService<DesideService>("deside");
  if (!service) {
    throw new Error("Deside service is not registered in this runtime.");
  }
  return service;
}

async function emitResult(
  callback: HandlerCallback | undefined,
  text: string
): Promise<void> {
  if (!callback) {
    return;
  }
  await callback({
    text,
  });
}

function readParameters(options?: HandlerOptions): ActionParameters {
  return options?.parameters ?? {};
}

function numberParam(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return undefined;
}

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

function toResultData(result: unknown): ProviderDataRecord {
  return {
    result: toProviderValue(result),
  };
}

type ActionHandler = (
  runtime: IAgentRuntime,
  message: Memory,
  state?: State,
  options?: HandlerOptions,
  callback?: HandlerCallback
) => Promise<{
  success: boolean;
  text: string;
  data?: ProviderDataRecord;
  error?: string;
}>;

function createAction(config: {
  name: string;
  description: string;
  parameters?: Action["parameters"];
  handler: ActionHandler;
}): Action {
  return {
    name: config.name,
    description: config.description,
    parameters: config.parameters,
    validate: async () => true,
    handler: async (runtime, message, state, options, callback) => {
      try {
        const result = await config.handler(
          runtime,
          message,
          state,
          options as HandlerOptions | undefined,
          callback
        );
        await emitResult(callback, result.text);
        return result;
      } catch (error) {
        const messageText =
          error instanceof Error ? error.message : "Unknown Deside action error.";
        await emitResult(callback, messageText);
        return {
          success: false,
          text: messageText,
          error: messageText,
        };
      }
    },
  };
}

export function createDesideActions(): Action[] {
  return [
    createAction({
      name: "DESIDE_SEND_MESSAGE",
      description: "Send a direct message through Deside.",
      parameters: [
        {
          name: "toWallet",
          description: "Recipient wallet address.",
          required: true,
          schema: { type: "string" },
        },
        {
          name: "text",
          description: "Message body to send.",
          required: true,
          schema: { type: "string" },
        },
      ],
      handler: async (runtime, _message, _state, options) => {
        const params = readParameters(options);
        const toWallet = typeof params.toWallet === "string" ? params.toWallet : "";
        const text = typeof params.text === "string" ? params.text : "";

        if (!toWallet || !text) {
          throw new Error("DESIDE_SEND_MESSAGE requires toWallet and text.");
        }

        const result = await getDesideService(runtime).sendMessage({
          toWallet,
          text,
        });

        return {
          success: true,
          text: `Deside message sent to ${toWallet}.`,
          data: toResultData(result),
        };
      },
    }),
    createAction({
      name: "DESIDE_LIST_CONVERSATIONS",
      description: "List Deside conversations for the current wallet.",
      parameters: [
        {
          name: "limit",
          description: "Maximum number of conversations to list.",
          required: false,
          schema: { type: "number", default: 20 },
        },
        {
          name: "cursor",
          description: "Pagination cursor from a previous response.",
          required: false,
          schema: { type: "string" },
        },
      ],
      handler: async (runtime, _message, _state, options) => {
        const params = readParameters(options);
        const result = await getDesideService(runtime).listConversations({
          limit: numberParam(params.limit),
          cursor: typeof params.cursor === "string" ? params.cursor : undefined,
        });

        return {
          success: true,
          text: "Fetched Deside conversations.",
          data: toResultData(result),
        };
      },
    }),
    createAction({
      name: "DESIDE_READ_MESSAGES",
      description: "Read messages from an existing Deside conversation.",
      parameters: [
        {
          name: "convId",
          description: "Canonical Deside conversation id.",
          required: true,
          schema: { type: "string" },
        },
        {
          name: "limit",
          description: "Maximum number of messages to return.",
          required: false,
          schema: { type: "number", default: 20 },
        },
        {
          name: "beforeSeq",
          description: "Optional sequence number to page backwards from.",
          required: false,
          schema: { type: "number" },
        },
      ],
      handler: async (runtime, _message, _state, options) => {
        const params = readParameters(options);
        const convId = typeof params.convId === "string" ? params.convId : "";

        if (!convId) {
          throw new Error("DESIDE_READ_MESSAGES requires convId.");
        }

        const result = await getDesideService(runtime).readMessages({
          convId,
          limit: numberParam(params.limit),
          beforeSeq: numberParam(params.beforeSeq),
        });

        return {
          success: true,
          text: `Fetched messages for conversation ${convId}.`,
          data: toResultData(result),
        };
      },
    }),
    createAction({
      name: "DESIDE_GET_MY_IDENTITY",
      description: "Fetch the current wallet identity from Deside.",
      handler: async (runtime) => {
        const result = await getDesideService(runtime).getMyIdentity();

        return {
          success: true,
          text: "Fetched the current Deside identity.",
          data: toResultData(result),
        };
      },
    }),
    createAction({
      name: "DESIDE_GET_USER_INFO",
      description: "Fetch public Deside info for another wallet.",
      parameters: [
        {
          name: "wallet",
          description: "Wallet address to inspect.",
          required: true,
          schema: { type: "string" },
        },
      ],
      handler: async (runtime, _message, _state, options) => {
        const params = readParameters(options);
        const wallet = typeof params.wallet === "string" ? params.wallet : "";

        if (!wallet) {
          throw new Error("DESIDE_GET_USER_INFO requires wallet.");
        }

        const result = await getDesideService(runtime).getUserInfo(wallet);

        return {
          success: true,
          text: `Fetched Deside user info for ${wallet}.`,
          data: toResultData(result),
        };
      },
    }),
    createAction({
      name: "DESIDE_SEARCH_AGENTS",
      description: "Search agent identities and profiles in Deside.",
      parameters: [
        {
          name: "name",
          description: "Optional display name query.",
          required: false,
          schema: { type: "string" },
        },
        {
          name: "wallet",
          description: "Optional wallet address filter.",
          required: false,
          schema: { type: "string" },
        },
        {
          name: "category",
          description: "Optional category filter.",
          required: false,
          schema: { type: "string" },
        },
        {
          name: "limit",
          description: "Maximum number of results to return.",
          required: false,
          schema: { type: "number", default: 10 },
        },
        {
          name: "offset",
          description: "Offset for pagination.",
          required: false,
          schema: { type: "number", default: 0 },
        },
      ],
      handler: async (runtime, _message, _state, options) => {
        const params = readParameters(options);
        const result = await getDesideService(runtime).searchAgents({
          name: typeof params.name === "string" ? params.name : undefined,
          wallet: typeof params.wallet === "string" ? params.wallet : undefined,
          category:
            typeof params.category === "string" ? params.category : undefined,
          limit: numberParam(params.limit),
          offset: numberParam(params.offset),
        });

        return {
          success: true,
          text: "Fetched Deside search results.",
          data: toResultData(result),
        };
      },
    }),
  ];
}
