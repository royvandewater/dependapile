import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { groupAlerts, type Alert } from "./group.ts";

export const createMcpServer = (
  account: string,
  fetchAlerts: (account: string) => Promise<Alert[]>,
): McpServer => {
  const server = new McpServer({ name: "dependapile", version: "1.0.0" });
  server.registerTool(
    "list_packages",
    {
      description:
        "List packages with open Dependabot alerts in a GitHub org or personal account, sorted by severity, with per-repo severity counts and alert URLs.",
      inputSchema: {
        account: z
          .string()
          .default(account)
          .describe("GitHub org or username to query"),
      },
    },
    async ({ account }) => {
      const structuredContent = {
        packages: groupAlerts(await fetchAlerts(account)),
      };
      return {
        content: [{ type: "text", text: JSON.stringify(structuredContent) }],
        structuredContent,
      };
    },
  );
  return server;
};
