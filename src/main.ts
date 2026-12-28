import assert from "node:assert/strict";
import { fetchAlerts } from "./fetch.ts";
import { createReportServer } from "./server.ts";

const account = process.argv[2];
assert(account, new Error("Usage: pnpm start <github-org-or-user> [port]"));
const port = Number(process.argv[3] ?? 3000);

createReportServer(account, (account) => fetchAlerts(account)).listen(port, "127.0.0.1", () => {
  console.log(`Serving ${account} Dependabot report at http://localhost:${port}/`);
});
