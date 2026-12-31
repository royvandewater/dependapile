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

const connect = async (fetchAlerts: (account: string) => Promise<Alert[]>) => {
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await createMcpServer("acme", fetchAlerts).connect(serverTransport);
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(clientTransport);
  return client;
};

describe("createMcpServer", () => {
  describe("when tools are listed", () => {
    let result: Awaited<ReturnType<Client["listTools"]>>;

    beforeEach(async () => {
      const client = await connect(async () => alerts);
      result = await client.listTools();
    });

    it("describes the tool as accepting any org or personal account", () => {
      const description = result.tools[0]?.description;
      assert(description, new Error("Missing tool description"));
      assert.match(description, /in a GitHub org or personal account,/);
    });

    it("advertises the startup account as the default", () => {
      assert.deepEqual(result.tools[0]?.inputSchema.properties, {
        account: {
          type: "string",
          description: "GitHub org or username to query",
          default: "acme",
        },
      });
    });
  });

  describe("when list_packages is called", () => {
    let requestedAccount: string;
    let result: Awaited<ReturnType<Client["callTool"]>>;

    beforeEach(async () => {
      const client = await connect(async (account) => {
        requestedAccount = account;
        return alerts;
      });
      result = await client.callTool({ name: "list_packages", arguments: {} });
    });

    it("fetches alerts for the account", () => {
      assert.equal(requestedAccount, "acme");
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

  describe("when list_packages is called with another account", () => {
    let requestedAccount: string;

    beforeEach(async () => {
      const client = await connect(async (account) => {
        requestedAccount = account;
        return alerts;
      });
      await client.callTool({
        name: "list_packages",
        arguments: { account: "roy" },
      });
    });

    it("fetches alerts for the requested account", () => {
      assert.equal(requestedAccount, "roy");
    });
  });
});
