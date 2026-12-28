import assert from "node:assert/strict";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { fetchAlerts } from "./fetch.ts";
import { createMcpServer } from "./mcp.ts";

const account = process.argv[2];
assert(account, new Error("Usage: pnpm mcp <github-org-or-user>"));

await createMcpServer(account, (account) => fetchAlerts(account)).connect(
  new StdioServerTransport(),
);
