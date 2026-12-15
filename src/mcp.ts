import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { groupAlerts, type Alert } from "./group.ts";

export const createMcpServer = (
  org: string,
  fetchAlerts: (org: string) => Promise<Alert[]>,
): McpServer => {
  const server = new McpServer({ name: "dependapile", version: "1.0.0" });
  server.registerTool(
    "list_packages",
    {
      description: `List packages with open Dependabot alerts in the ${org} GitHub org, sorted by severity, with per-repo severity counts and alert URLs.`,
    },
    async () => {
      const structuredContent = {
        packages: groupAlerts(await fetchAlerts(org)),
      };
      return {
        content: [{ type: "text", text: JSON.stringify(structuredContent) }],
        structuredContent,
      };
    },
  );
  return server;
};
