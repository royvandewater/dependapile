import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { fetchAlerts } from "./fetch.ts";
import type { Alert } from "./group.ts";

const repoAlert = (repo: string, id: number) => ({
  html_url: `https://github.com/${repo}/security/dependabot/${id}`,
  dependency: { package: { ecosystem: "npm", name: "lodash" } },
  security_advisory: { severity: "low" },
});

const alert = (repo: string, id: number): Alert => ({
  ...repoAlert(repo, id),
  repository: { full_name: repo },
});

const repositoriesPage = (nodes: unknown[]) => ({
  data: { user: { repositories: { nodes } } },
});

const ghResponding = (responses: Record<string, unknown>) => {
  const calls: string[][] = [];
  const gh = async (args: string[]) => {
    calls.push(args);
    const key = Object.keys(responses).find((key) =>
      args.some((arg) => arg.includes(key)),
    );
    assert(key, new Error(`Unexpected gh call: ${args.join(" ")}`));
    return JSON.stringify(responses[key]);
  };
  return { gh, calls };
};

describe("fetchAlerts", () => {
  describe("when the account is an org with multiple pages of alerts", () => {
    let calls: string[][];
    let result: Alert[];

    beforeEach(async () => {
      const fake = ghResponding({
        "/users/acme": { type: "Organization" },
        "/orgs/acme/dependabot/alerts": [
          [alert("acme/a", 1)],
          [alert("acme/a", 2)],
        ],
      });
      calls = fake.calls;
      result = await fetchAlerts("acme", fake.gh);
    });

    it("queries open alerts for the org", () => {
      assert.deepEqual(calls.at(-1), [
        "api",
        "--paginate",
        "--slurp",
        "/orgs/acme/dependabot/alerts?state=open&per_page=100",
      ]);
    });

    it("returns alerts from every page", () => {
      assert.deepEqual(result, [alert("acme/a", 1), alert("acme/a", 2)]);
    });
  });

  describe("when the account is a user", () => {
    let result: Alert[];

    beforeEach(async () => {
      const { gh } = ghResponding({
        "/users/roy": { type: "User" },
        graphql: [
          repositoriesPage([
            { nameWithOwner: "roy/a", vulnerabilityAlerts: { totalCount: 2 } },
            { nameWithOwner: "roy/b", vulnerabilityAlerts: { totalCount: 0 } },
          ]),
          repositoriesPage([
            { nameWithOwner: "roy/c", vulnerabilityAlerts: { totalCount: 1 } },
          ]),
        ],
        "/repos/roy/a/dependabot/alerts?state=open": [
          [repoAlert("roy/a", 1)],
          [repoAlert("roy/a", 2)],
        ],
        "/repos/roy/c/dependabot/alerts?state=open": [[repoAlert("roy/c", 3)]],
      });
      result = await fetchAlerts("roy", gh);
    });

    it("returns alerts with their repository from every repo that has any", () => {
      assert.deepEqual(result, [
        alert("roy/a", 1),
        alert("roy/a", 2),
        alert("roy/c", 3),
      ]);
    });
  });
});
