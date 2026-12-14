import assert from "node:assert/strict";

export const SEVERITIES = ["critical", "high", "medium", "low"] as const;

export type Severity = (typeof SEVERITIES)[number];

export type Alert = {
  html_url: string;
  repository: { full_name: string };
  dependency: { package: { ecosystem: string; name: string } };
  security_advisory: { severity: string };
};

type Severities = Record<Severity, number>;

export type RepoBreakdown = {
  name: string;
  severities: Severities;
};

export type PackageGroup = {
  ecosystem: string;
  name: string;
  urls: string[];
  severities: Severities;
  repos: RepoBreakdown[];
};

const isSeverity = (value: string): value is Severity =>
  (SEVERITIES as readonly string[]).includes(value);

const emptySeverities = (): Severities => ({
  critical: 0,
  high: 0,
  medium: 0,
  low: 0,
});

const compareBySeverity = (
  a: { severities: Severities },
  b: { severities: Severities },
): number => {
  for (const severity of SEVERITIES) {
    const difference = b.severities[severity] - a.severities[severity];
    if (difference !== 0) return difference;
  }
  return 0;
};

export const groupAlerts = (alerts: Alert[]): PackageGroup[] => {
  const groups = new Map<string, PackageGroup>();
  const repos = new Map<string, Map<string, RepoBreakdown>>();
  for (const alert of alerts) {
    const { ecosystem, name } = alert.dependency.package;
    const { severity } = alert.security_advisory;
    assert(isSeverity(severity), new Error(`Unknown severity: ${severity}`));
    const key = `${ecosystem}:${name.toLowerCase()}`;
    const group = groups.get(key) ?? {
      ecosystem,
      name,
      urls: [],
      severities: emptySeverities(),
      repos: [],
    };
    group.urls.push(alert.html_url);
    group.severities[severity] += 1;
    groups.set(key, group);

    const groupRepos = repos.get(key) ?? new Map<string, RepoBreakdown>();
    const repoName = alert.repository.full_name;
    const repo = groupRepos.get(repoName) ?? {
      name: repoName,
      severities: emptySeverities(),
    };
    repo.severities[severity] += 1;
    groupRepos.set(repoName, repo);
    repos.set(key, groupRepos);
  }
  for (const [key, group] of groups) {
    const groupRepos = repos.get(key);
    assert(groupRepos, new Error(`Missing repos for ${key}`));
    group.repos = [...groupRepos.values()].sort(compareBySeverity);
  }
  return [...groups.values()].sort(compareBySeverity);
};
