import assert from "node:assert/strict";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { fetchAlerts } from "./fetch.ts";
import { createMcpServer } from "./mcp.ts";

const org = process.argv[2];
assert(org, new Error("Usage: pnpm mcp <github-org>"));

await createMcpServer(org, (org) => fetchAlerts(org)).connect(
  new StdioServerTransport(),
);
