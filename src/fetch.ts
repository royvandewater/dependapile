import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Alert } from "./group.ts";

export type GhRunner = (args: string[]) => Promise<string>;

export const runGh: GhRunner = async (args) => {
  const { stdout } = await promisify(execFile)("gh", args, {
    maxBuffer: 1024 * 1024 * 1024,
  });
  return stdout;
};

type RepositoriesPage = {
  data: {
    user: {
      repositories: {
        nodes: {
          nameWithOwner: string;
          vulnerabilityAlerts: { totalCount: number };
        }[];
      };
    };
  };
};

const REPOSITORIES_QUERY = `
  query ($login: String!, $endCursor: String) {
    user(login: $login) {
      repositories(first: 100, after: $endCursor, ownerAffiliations: OWNER) {
        pageInfo { hasNextPage endCursor }
        nodes {
          nameWithOwner
          vulnerabilityAlerts(states: OPEN) { totalCount }
        }
      }
    }
  }
`;

const fetchOpenAlerts = async <T>(path: string, gh: GhRunner): Promise<T[]> => {
  const pages: T[][] = JSON.parse(
    await gh([
      "api",
      "--paginate",
      "--slurp",
      `${path}/dependabot/alerts?state=open&per_page=100`,
    ]),
  );
  return pages.flat();
};

const fetchReposWithAlerts = async (
  login: string,
  gh: GhRunner,
): Promise<string[]> => {
  const pages: RepositoriesPage[] = JSON.parse(
    await gh([
      "api",
      "graphql",
      "--paginate",
      "--slurp",
      "-f",
      `login=${login}`,
      "-f",
      `query=${REPOSITORIES_QUERY}`,
    ]),
  );
  return pages
    .flatMap((page) => page.data.user.repositories.nodes)
    .filter((repo) => repo.vulnerabilityAlerts.totalCount > 0)
    .map((repo) => repo.nameWithOwner);
};

const fetchRepoAlerts = async (
  repo: string,
  gh: GhRunner,
): Promise<Alert[]> => {
  const alerts = await fetchOpenAlerts<Omit<Alert, "repository">>(
    `/repos/${repo}`,
    gh,
  );
  return alerts.map((alert) => ({ ...alert, repository: { full_name: repo } }));
};

export const fetchAlerts = async (
  account: string,
  gh: GhRunner = runGh,
): Promise<Alert[]> => {
  const { type }: { type: string } = JSON.parse(
    await gh(["api", `/users/${account}`]),
  );
  if (type === "Organization") return fetchOpenAlerts(`/orgs/${account}`, gh);
  const repos = await fetchReposWithAlerts(account, gh);
  const alerts = await Promise.all(
    repos.map((repo) => fetchRepoAlerts(repo, gh)),
  );
  return alerts.flat();
};
