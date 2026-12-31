# dependapile

Serves an HTML report of a GitHub org or personal account's open Dependabot alerts, grouped by package, with a button to copy each package's alert URLs as a newline separated list.

Requires Node 24+ and an authenticated `gh` CLI.

```sh
pnpm start <github-org-or-user> [port]
pnpm test
```

Alerts are fetched fresh on every page load. For personal accounts, only repos whose alerts the authenticated `gh` user can access are included.

## MCP

A stdio MCP server exposes a `list_packages` tool returning the same grouped data as JSON:

```sh
claude mcp add dependapile -- node /path/to/dependapile/src/mcp-main.ts <github-org-or-user>
```

`list_packages` takes an optional `account` argument to query any other org or personal account. It defaults to the account the server was started with.
