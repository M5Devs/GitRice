import { describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '../src/index.js';
import { GitHubProvider, ProviderError } from '../src/index.js';

const NOW = new Date('2025-01-01T00:00:00.000Z');

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const PROFILE_PAYLOAD = {
  data: {
    user: {
      login: 'M5Devs',
      name: 'M5Devs',
      bio: 'Ricing Linux',
      avatarUrl: 'https://avatars.githubusercontent.com/u/1',
      createdAt: '2020-03-14T00:00:00Z',
      location: 'Earth',
      company: 'M5Devs',
      websiteUrl: 'https://m5devs.dev',
      followers: { totalCount: 412 },
      following: { totalCount: 87 },
      contributionsCollection: {
        totalCommitContributions: 8000,
        restrictedContributionsCount: 642,
      },
      pinnedItems: { nodes: [{ name: 'small-repo' }, null] },
      repositories: {
        totalCount: 3,
        nodes: [
          {
            name: 'big-repo',
            description: 'Most starred',
            url: 'https://github.com/M5Devs/big-repo',
            stargazerCount: 100,
            forkCount: 10,
            pushedAt: '2024-12-01T00:00:00Z',
            primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
            languages: {
              edges: [
                { size: 300, node: { name: 'TypeScript', color: '#3178c6' } },
                { size: 100, node: { name: 'Shell', color: null } },
              ],
            },
          },
          {
            name: 'small-repo',
            description: null,
            url: 'https://github.com/M5Devs/small-repo',
            stargazerCount: 5,
            forkCount: 1,
            pushedAt: '2024-12-20T00:00:00Z',
            primaryLanguage: null,
            languages: null,
          },
          {
            name: 'empty-repo',
            description: 'Nothing here yet',
            url: 'https://github.com/M5Devs/empty-repo',
            stargazerCount: 0,
            forkCount: 0,
            pushedAt: null,
            primaryLanguage: null,
            languages: { edges: [] },
          },
        ],
      },
    },
  },
};

const ACTIVITY_PAYLOAD = {
  data: {
    user: {
      r0: {
        defaultBranchRef: {
          target: {
            history: {
              nodes: [
                { committedDate: '2024-12-31T00:00:00Z' },
                { committedDate: '2024-12-30T00:00:00Z' },
                { committedDate: '2024-11-20T00:00:00Z' },
                { committedDate: '2024-10-01T00:00:00Z' },
              ],
            },
          },
        },
      },
      r1: { defaultBranchRef: null },
    },
  },
};

interface RecordedCall {
  url: string;
  init: RequestInit | undefined;
}

function makeFetch(handlers: { profile?: () => Response; activity?: () => Response } = {}): {
  fetch: FetchLike;
  calls: RecordedCall[];
} {
  const calls: RecordedCall[] = [];
  const fetch: FetchLike = async (url, init) => {
    calls.push({ url, init });
    const query = String((JSON.parse(String(init?.body)) as { query: string }).query);
    if (query.includes('GitRiceActivity')) {
      return handlers.activity ? handlers.activity() : jsonResponse(ACTIVITY_PAYLOAD);
    }
    return handlers.profile ? handlers.profile() : jsonResponse(PROFILE_PAYLOAD);
  };
  return { fetch, calls };
}

describe('GitHubProvider', () => {
  it('requires a token', async () => {
    const provider = new GitHubProvider({ token: '' });
    await expect(provider.fetchProfile('M5Devs')).rejects.toThrow(ProviderError);
    await expect(provider.fetchProfile('M5Devs')).rejects.toThrow(/Missing GitHub token/);
  });

  it('sends an authenticated GraphQL request', async () => {
    const { fetch, calls } = makeFetch();
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    await provider.fetchProfile('M5Devs', { repoLimit: 3, activityWeeks: 8 });

    expect(calls).toHaveLength(2);
    const [first] = calls;
    expect(first?.url).toBe('https://api.github.com/graphql');
    expect(first?.init?.method).toBe('POST');
    expect(first?.init?.headers).toMatchObject({
      Authorization: 'Bearer test-token',
      'Content-Type': 'application/json',
    });
    const body = JSON.parse(String(first?.init?.body)) as {
      query: string;
      variables: Record<string, string>;
    };
    expect(body.query).toContain('pinnedItems');
    expect(body.query).toContain('repositories');
    expect(body.variables.login).toBe('M5Devs');
  });

  it('maps the profile, stats and languages onto the shared model', async () => {
    const { fetch } = makeFetch();
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    const data = await provider.fetchProfile('M5Devs', { repoLimit: 3, activityWeeks: 8 });

    expect(data.platform).toBe('github');
    expect(data.generatedAt).toBe('2025-01-01T00:00:00.000Z');
    expect(data.profile).toMatchObject({
      login: 'M5Devs',
      name: 'M5Devs',
      bio: 'Ricing Linux',
      followers: 412,
      following: 87,
      location: 'Earth',
    });
    expect(data.stats).toEqual({
      totalStars: 105,
      totalForks: 11,
      totalRepos: 3,
      totalCommits: 8642,
      commitWindow: 'last-year',
    });

    expect(data.languages).toEqual([
      { name: 'TypeScript', bytes: 300, percent: 75, color: '#3178c6' },
      { name: 'Shell', bytes: 100, percent: 25, color: '#89e051' },
    ]);
  });

  it('orders pinned repositories first, then by stars', async () => {
    const { fetch } = makeFetch();
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    const data = await provider.fetchProfile('M5Devs', { repoLimit: 3, activityWeeks: 8 });

    expect(data.repositories.map((repo) => repo.name)).toEqual([
      'small-repo',
      'big-repo',
      'empty-repo',
    ]);
    expect(data.repositories[0]?.isPinned).toBe(true);
    expect(data.repositories[1]?.isPinned).toBe(false);
    expect(data.repositories[1]?.language).toEqual({ name: 'TypeScript', color: '#3178c6' });
    expect(data.repositories[0]?.language).toBeNull();
  });

  it('buckets commit history into weekly sparkline buckets', async () => {
    const { fetch } = makeFetch();
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    const data = await provider.fetchProfile('M5Devs', { repoLimit: 3, activityWeeks: 8 });

    expect(data.repositories[0]?.activity).toEqual([0, 0, 1, 0, 0, 0, 0, 2]);
    expect(data.repositories[1]?.activity).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(data.repositories[2]?.activity).toEqual([]);
  });

  it('honours the repository limit', async () => {
    const { fetch } = makeFetch();
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    const data = await provider.fetchProfile('M5Devs', { repoLimit: 1, activityWeeks: 8 });
    expect(data.repositories).toHaveLength(1);
    expect(data.repositories[0]?.name).toBe('small-repo');
  });

  it('surfaces HTTP failures with the status code', async () => {
    const { fetch } = makeFetch({
      profile: () => jsonResponse({ message: 'Bad credentials' }, 401),
    });
    const provider = new GitHubProvider({ token: 'nope', fetch, now: () => NOW });

    await expect(provider.fetchProfile('M5Devs')).rejects.toThrow(/HTTP 401/);
    await expect(provider.fetchProfile('M5Devs')).rejects.toMatchObject({ status: 401 });
  });

  it('surfaces GraphQL errors', async () => {
    const { fetch } = makeFetch({
      profile: () => jsonResponse({ errors: [{ message: 'Could not resolve to a User' }] }),
    });
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    await expect(provider.fetchProfile('ghost')).rejects.toThrow(/Could not resolve to a User/);
  });

  it('reports missing users', async () => {
    const { fetch } = makeFetch({ profile: () => jsonResponse({ data: { user: null } }) });
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    await expect(provider.fetchProfile('ghost')).rejects.toThrow(/was not found/);
  });

  it('wraps network failures', async () => {
    const fetch: FetchLike = vi.fn(async () => {
      throw new Error('ECONNRESET');
    });
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    await expect(provider.fetchProfile('M5Devs')).rejects.toThrow(/Network error/);
  });
});
