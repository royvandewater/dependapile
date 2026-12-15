import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createMcpServer } from "./mcp.ts";
import type { Alert } from "./group.ts";

const alerts: Alert[] = [
  {
    html_url: "https://github.com/o/a/security/dependabot/1",
    repository: { full_name: "o/a" },
    dependency: { package: { ecosystem: "npm", name: "lodash" } },
    security_advisory: { severity: "low" },
  },
];

const connect = async (fetchAlerts: (org: string) => Promise<Alert[]>) => {
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await createMcpServer("acme", fetchAlerts).connect(serverTransport);
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(clientTransport);
  return client;
};

describe("createMcpServer", () => {
  describe("when list_packages is called", () => {
    let requestedOrg: string;
    let result: Awaited<ReturnType<Client["callTool"]>>;

    beforeEach(async () => {
      const client = await connect(async (org) => {
        requestedOrg = org;
        return alerts;
      });
      result = await client.callTool({ name: "list_packages", arguments: {} });
    });

    it("fetches alerts for the org", () => {
      assert.equal(requestedOrg, "acme");
    });

    it("returns the grouped packages", () => {
      assert.deepEqual(result.structuredContent, {
        packages: [
          {
            ecosystem: "npm",
            name: "lodash",
            urls: ["https://github.com/o/a/security/dependabot/1"],
            severities: { critical: 0, high: 0, medium: 0, low: 1 },
            repos: [
              {
                name: "o/a",
                severities: { critical: 0, high: 0, medium: 0, low: 1 },
              },
            ],
          },
        ],
      });
    });
  });
});
