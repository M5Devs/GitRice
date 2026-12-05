import { languageColor } from '../languages.js';
import type { GitProfileData, LanguageStat, RepoLanguage } from '../types.js';
import type { FetchLike, FetchProfileOptions, GitDataProvider } from './types.js';
import { ProviderError } from './types.js';

const ENDPOINT = 'https://api.github.com/graphql';
const WEEK_MS = 7 * 86_400_000;

const PROFILE_QUERY = /* GraphQL */ `
  query GitRiceProfile($login: String!) {
    user(login: $login) {
      login
      name
      bio
      avatarUrl(size: 240)
      createdAt
      location
      company
      websiteUrl
      followers {
        totalCount
      }
      following {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        restrictedContributionsCount
      }
      pinnedItems(first: 6, types: [REPOSITORY]) {
        nodes {
          ... on Repository {
            name
          }
        }
      }
      repositories(
        first: 100
        ownerAffiliations: [OWNER]
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          description
          url
          stargazerCount
          forkCount
          pushedAt
          primaryLanguage {
            name
            color
          }
          languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

interface GitHubLanguageEdge {
  size: number;
  node: { name: string; color: string | null };
}

interface GitHubRepoNode {
  name: string;
  description: string | null;
  url: string;
  stargazerCount: number;
  forkCount: number;
  pushedAt: string | null;
  primaryLanguage: { name: string; color: string | null } | null;
  languages: { edges: GitHubLanguageEdge[] } | null;
}

interface GitHubUser {
  login: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string | null;
  createdAt: string;
  location: string | null;
  company: string | null;
  websiteUrl: string | null;
  followers: { totalCount: number } | null;
  following: { totalCount: number } | null;
  contributionsCollection: {
    totalCommitContributions: number;
    restrictedContributionsCount: number;
  } | null;
  pinnedItems: { nodes: Array<{ name: string } | null> } | null;
  repositories: { totalCount: number; nodes: Array<GitHubRepoNode | null> } | null;
}

interface GraphQlEnvelope<T> {
  data?: T | null;
  errors?: Array<{ message: string }>;
}

interface ProfileData {
  user: GitHubUser | null;
}

interface ActivityData {
  user: Record<string, ActivityRepo | null> | null;
}

interface CommitHistoryNode {
  committedDate: string;
}

interface ActivityRepo {
  defaultBranchRef: {
    target: { history?: { nodes: Array<CommitHistoryNode | null> } | null } | null;
  } | null;
}

export interface GitHubProviderOptions {
  /** Personal access token or GitHub App token. */
  token?: string;
  endpoint?: string;
  fetch?: FetchLike;
  now?: () => Date;
}

export class GitHubProvider implements GitDataProvider {
  readonly platform = 'github' as const;

  private readonly options: GitHubProviderOptions;

  constructor(options: GitHubProviderOptions = {}) {
    this.options = options;
  }

  async fetchProfile(username: string, options: FetchProfileOptions = {}): Promise<GitProfileData> {
    const token = this.options.token;
    if (token === undefined || token.trim() === '') {
      throw new ProviderError(
        'github',
        'Missing GitHub token. Set GITHUB_TOKEN (or pass --token) with at least read:user scope.',
      );
    }

    const fetchImpl = options.fetch ?? this.options.fetch ?? globalThis.fetch;
    const now = (options.now ?? this.options.now ?? (() => new Date()))();
    const repoLimit = options.repoLimit ?? 6;
    const activityWeeks = options.activityWeeks ?? 8;

    const payload = await this.request<ProfileData>(
      PROFILE_QUERY,
      { login: username },
      token,
      fetchImpl,
    );
    const user = payload?.user;
    if (!user) {
      throw new ProviderError('github', `GitHub user "${username}" was not found`);
    }

    const pinnedNames = new Set(
      (user.pinnedItems?.nodes ?? []).flatMap((node) => (node ? [node.name] : [])),
    );
    const repoNodes = (user.repositories?.nodes ?? []).filter(
      (node): node is GitHubRepoNode => node !== null,
    );

    const ranked = [...repoNodes].sort((a, b) => {
      const pinnedDelta = Number(pinnedNames.has(b.name)) - Number(pinnedNames.has(a.name));
      return pinnedDelta !== 0 ? pinnedDelta : b.stargazerCount - a.stargazerCount;
    });
    const selected = ranked.slice(0, repoLimit);

    const activity = await this.fetchActivity(
      username,
      selected,
      activityWeeks,
      now,
      token,
      fetchImpl,
    );

    return {
      platform: 'github',
      generatedAt: now.toISOString(),
      profile: {
        login: user.login,
        name: user.name,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
        followers: user.followers?.totalCount ?? 0,
        following: user.following?.totalCount ?? 0,
        location: user.location,
        company: user.company,
        websiteUrl: user.websiteUrl,
      },
      stats: {
        totalStars: repoNodes.reduce((sum, repo) => sum + repo.stargazerCount, 0),
        totalForks: repoNodes.reduce((sum, repo) => sum + repo.forkCount, 0),
        totalRepos: user.repositories?.totalCount ?? repoNodes.length,
        totalCommits:
          (user.contributionsCollection?.totalCommitContributions ?? 0) +
          (user.contributionsCollection?.restrictedContributionsCount ?? 0),
        commitWindow: 'last-year',
      },
      languages: aggregateLanguages(repoNodes),
      repositories: selected.map((repo, index) => ({
        name: repo.name,
        description: repo.description,
        url: repo.url,
        stars: repo.stargazerCount,
        forks: repo.forkCount,
        language: mapLanguage(repo.primaryLanguage),
        isPinned: pinnedNames.has(repo.name),
        activity: activity[index] ?? [],
      })),
    };
  }

  private async request<T>(
    query: string,
    variables: Record<string, string>,
    token: string,
    fetchImpl: FetchLike,
  ): Promise<T | null> {
    let response: Response;
    try {
      response = await fetchImpl(this.options.endpoint ?? ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'User-Agent': 'gitrice',
        },
        body: JSON.stringify({ query, variables }),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new ProviderError('github', `Network error while calling the GitHub API: ${message}`);
    }

    if (!response.ok) {
      const detail = await safeText(response);
      const hint =
        response.status === 401
          ? ' The token is invalid or expired.'
          : response.status === 403
            ? ' The token may be missing scopes or the rate limit was hit.'
            : '';
      throw new ProviderError(
        'github',
        `GitHub API responded with HTTP ${response.status}.${hint}${detail ? ` ${detail}` : ''}`,
        response.status,
      );
    }

    const payload = (await response.json()) as GraphQlEnvelope<T>;
    if (payload.errors && payload.errors.length > 0) {
      const message = payload.errors.map((error) => error.message).join('; ');
      throw new ProviderError('github', `GitHub GraphQL error: ${message}`);
    }
    return payload.data ?? null;
  }

  private async fetchActivity(
    username: string,
    repos: GitHubRepoNode[],
    weeks: number,
    now: Date,
    token: string,
    fetchImpl: FetchLike,
  ): Promise<number[][]> {
    const withHistory = repos.filter((repo) => repo.pushedAt !== null);
    if (weeks <= 0 || withHistory.length === 0) {
      return repos.map(() => []);
    }

    const since = new Date(now.getTime() - weeks * WEEK_MS);
    const variableDefs = ['$login: String!', '$since: GitTimestamp!'];
    const variables: Record<string, string> = { login: username, since: since.toISOString() };
    const selections = withHistory.map((repo, index) => {
      variableDefs.push(`$n${index}: String!`);
      variables[`n${index}`] = repo.name;
      return `r${index}: repository(name: $n${index}) {
        defaultBranchRef {
          target {
            ... on Commit {
              history(first: 100, since: $since) {
                nodes {
                  committedDate
                }
              }
            }
          }
        }
      }`;
    });

    const query = `query GitRiceActivity(${variableDefs.join(', ')}) {
      user(login: $login) {
        ${selections.join('\n')}
      }
    }`;

    const data = await this.request<ActivityData>(query, variables, token, fetchImpl);

    const buckets = new Map<string, number[]>();
    withHistory.forEach((repo, index) => {
      const entry = data?.user?.[`r${index}`];
      const nodes = entry?.defaultBranchRef?.target?.history?.nodes ?? [];
      const counts = new Array<number>(weeks).fill(0);
      for (const node of nodes) {
        if (!node) continue;
        const committed = new Date(node.committedDate).getTime();
        const bucket = Math.floor((committed - since.getTime()) / WEEK_MS);
        if (bucket >= 0 && bucket < weeks) {
          counts[bucket] = (counts[bucket] ?? 0) + 1;
        }
      }
      buckets.set(repo.name, counts);
    });

    return repos.map((repo) =>
      repo.pushedAt === null ? [] : (buckets.get(repo.name) ?? new Array<number>(weeks).fill(0)),
    );
  }
}

async function safeText(response: Response): Promise<string> {
  try {
    return (await response.text()).slice(0, 300);
  } catch {
    return '';
  }
}

function mapLanguage(language: { name: string; color: string | null } | null): RepoLanguage | null {
  if (!language) return null;
  return {
    name: language.name,
    color: language.color ?? languageColor(language.name),
  };
}

function aggregateLanguages(repos: GitHubRepoNode[]): LanguageStat[] {
  const totals = new Map<string, { bytes: number; color: string }>();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges ?? []) {
      const current = totals.get(edge.node.name);
      totals.set(edge.node.name, {
        bytes: (current?.bytes ?? 0) + edge.size,
        color: edge.node.color ?? current?.color ?? languageColor(edge.node.name),
      });
    }
  }

  const totalBytes = [...totals.values()].reduce((sum, entry) => sum + entry.bytes, 0);
  if (totalBytes === 0) return [];

  return [...totals.entries()]
    .map(([name, entry]) => ({
      name,
      bytes: entry.bytes,
      percent: Math.round((entry.bytes / totalBytes) * 1000) / 10,
      color: entry.color,
    }))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 8);
}
