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
    repositoryOwner: {
      __typename: 'User',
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
    repositoryOwner: {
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

const ORG_PAYLOAD = {
  data: {
    repositoryOwner: {
      __typename: 'Organization',
      login: 'M5Devs',
      name: 'M5 Devs',
      description: 'Open-source ROM tooling for Xbox 360 discs',
      avatarUrl: 'https://avatars.githubusercontent.com/u/2',
      createdAt: '2021-05-01T00:00:00Z',
      location: 'Earth',
      websiteUrl: 'https://m5devs.dev',
      membersWithRole: { totalCount: 7 },
      pinnedItems: { nodes: [{ name: 'OpenROM' }] },
      repositories: {
        totalCount: 2,
        nodes: [
          {
            name: 'OpenROM',
            description: 'ROM manager',
            url: 'https://github.com/M5Devs/OpenROM',
            stargazerCount: 1842,
            forkCount: 96,
            pushedAt: '2024-12-28T00:00:00Z',
            primaryLanguage: { name: 'C++', color: '#f34b7d' },
            languages: {
              edges: [{ size: 900, node: { name: 'C++', color: '#f34b7d' } }],
            },
          },
          {
            name: 'GitRice',
            description: null,
            url: 'https://github.com/M5Devs/GitRice',
            stargazerCount: 12,
            forkCount: 1,
            pushedAt: null,
            primaryLanguage: null,
            languages: null,
          },
        ],
      },
    },
  },
};

interface RecordedCall {
  url: string;
  init: RequestInit | undefined;
}

interface FetchHandlers {
  profile?: () => Response;
  activity?: () => Response;
  members?: () => Response;
}

const MEMBERS_PAYLOAD = {
  data: { organization: { membersWithRole: { totalCount: 7 } } },
};

function makeFetch(handlers: FetchHandlers = {}): {
  fetch: FetchLike;
  calls: RecordedCall[];
} {
  const calls: RecordedCall[] = [];
  const fetch: FetchLike = async (url, init) => {
    // Avatar downloads are not GraphQL calls; keep them out of `calls` so the
    // request-shape assertions stay about the API.
    if (url.includes('avatars.githubusercontent.com')) {
      return new Response('', { status: 404 });
    }
    calls.push({ url, init });
    const query = String((JSON.parse(String(init?.body)) as { query: string }).query);
    if (query.includes('GitRiceOrgMembers')) {
      return handlers.members ? handlers.members() : jsonResponse(MEMBERS_PAYLOAD);
    }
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
      kind: 'user',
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

  it('reports missing accounts', async () => {
    const { fetch } = makeFetch({
      profile: () => jsonResponse({ data: { repositoryOwner: null } }),
    });
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    await expect(provider.fetchProfile('ghost')).rejects.toThrow(
      /No GitHub user or organization named "ghost"/,
    );
  });

  it('maps organizations onto the shared model', async () => {
    const { fetch } = makeFetch({
      profile: () => jsonResponse(ORG_PAYLOAD),
      activity: () => jsonResponse({ data: { repositoryOwner: {} } }),
    });
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    const data = await provider.fetchProfile('M5Devs', { repoLimit: 3, activityWeeks: 8 });

    expect(data.profile.kind).toBe('organization');
    // Organizations expose `description`, not `bio`.
    expect(data.profile.bio).toBe('Open-source ROM tooling for Xbox 360 discs');
    // Organizations have members, not followers (fetched separately).
    expect(data.profile.followers).toBe(7);
    expect(data.profile.following).toBe(0);
    expect(data.profile.company).toBeNull();
    // No contribution graph exists for organizations.
    expect(data.stats.totalCommits).toBe(0);
    expect(data.stats.totalStars).toBe(1854);
    expect(data.repositories[0]?.name).toBe('OpenROM');
    expect(data.repositories[0]?.isPinned).toBe(true);
  });

  it('treats a forbidden member list as unknown instead of failing', async () => {
    const { fetch, calls } = makeFetch({
      profile: () => jsonResponse(ORG_PAYLOAD),
      activity: () => jsonResponse({ data: { repositoryOwner: {} } }),
      members: () =>
        jsonResponse({ errors: [{ message: 'Resource not accessible by integration' }] }),
    });
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    const data = await provider.fetchProfile('M5Devs', { repoLimit: 2, activityWeeks: 4 });

    expect(data.profile.kind).toBe('organization');
    expect(data.profile.followers).toBeNull();
    expect(calls).toHaveLength(3);
  });

  it('queries repositoryOwner in both requests', async () => {
    const { fetch, calls } = makeFetch();
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    await provider.fetchProfile('M5Devs', { repoLimit: 2, activityWeeks: 4 });

    expect(calls).toHaveLength(2);
    for (const call of calls) {
      const body = JSON.parse(String(call.init?.body)) as { query: string };
      expect(body.query).toContain('repositoryOwner(login: $login)');
      expect(body.query).not.toContain('user(login:');
    }
    expect(String(calls[0]?.init?.body)).toContain('... on Organization');
  });

  it('embeds the avatar as a base64 data URI', async () => {
    const { fetch: graphqlFetch } = makeFetch();
    const avatarCalls: string[] = [];
    const bytes = new Uint8Array(
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8Dwn4GBgYGJgYGBgQEAHAAD/2H1dQAAAABJRU5ErkJggg==',
        'base64',
      ),
    );
    const fetch: FetchLike = async (url, init) => {
      if (url.includes('avatars.githubusercontent.com')) {
        avatarCalls.push(url);
        return new Response(bytes, {
          status: 200,
          headers: { 'content-type': 'image/png' },
        });
      }
      return graphqlFetch(url, init);
    };

    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    const data = await provider.fetchProfile('M5Devs');

    expect(data.profile.avatarDataUri).toBe(
      `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`,
    );
    // 160px is enough for the 52px tile at 3x and keeps the SVG small.
    expect(avatarCalls[0]).toContain('s=160');
  });

  it('skips the avatar download when asked to', async () => {
    const { fetch: graphqlFetch } = makeFetch();
    let avatarCalls = 0;
    const fetch: FetchLike = async (url, init) => {
      if (url.includes('avatars.githubusercontent.com')) {
        avatarCalls += 1;
        return new Response('nope', { status: 500 });
      }
      return graphqlFetch(url, init);
    };

    const provider = new GitHubProvider({
      token: 'test-token',
      fetch,
      now: () => NOW,
      embedAvatar: false,
    });
    const data = await provider.fetchProfile('M5Devs');

    expect(data.profile.avatarDataUri).toBeNull();
    expect(avatarCalls).toBe(0);
  });

  it('wraps network failures', async () => {
    const fetch: FetchLike = vi.fn(async () => {
      throw new Error('ECONNRESET');
    });
    const provider = new GitHubProvider({ token: 'test-token', fetch, now: () => NOW });
    await expect(provider.fetchProfile('M5Devs')).rejects.toThrow(/Network error/);
  });
});
