import { describe, expect, it } from 'vitest';
import {
  avatarSourceUrl,
  createMockProfile,
  embedAvatar,
  type FetchLike,
  fetchAvatarDataUri,
} from '../src/index.js';

/** A real 2x2 PNG: Satori parses the header to size the element. */
const PNG = new Uint8Array(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8Dwn4GBgYGJgYGBgQEAHAAD/2H1dQAAAABJRU5ErkJggg==',
    'base64',
  ),
);

function imageResponse(bytes: Uint8Array = PNG, type = 'image/png'): Response {
  return new Response(bytes, { status: 200, headers: { 'content-type': type } });
}

const AVATAR_URL = 'https://avatars.githubusercontent.com/u/42?s=240&v=4';

describe('avatarSourceUrl', () => {
  it('rewrites the CDN size parameter and keeps the rest', () => {
    const url = new URL(avatarSourceUrl(AVATAR_URL, 160) ?? '');
    expect(url.searchParams.get('s')).toBe('160');
    expect(url.searchParams.get('v')).toBe('4');
    expect(url.hostname).toBe('avatars.githubusercontent.com');
  });

  it('rejects anything that is not a URL', () => {
    expect(avatarSourceUrl('not a url')).toBeNull();
  });
});

describe('fetchAvatarDataUri', () => {
  it('returns a base64 data URI of the downloaded bytes', async () => {
    const fetch: FetchLike = async () => imageResponse(PNG);
    const uri = await fetchAvatarDataUri(AVATAR_URL, { fetch });
    expect(uri).toBe(`data:image/png;base64,${Buffer.from(PNG).toString('base64')}`);
  });

  it('trusts the magic bytes over a mislabelled content type', async () => {
    const fetch: FetchLike = async () => imageResponse(PNG, 'image/jpeg');
    const uri = await fetchAvatarDataUri(AVATAR_URL, { fetch });
    expect(uri?.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('requests the small CDN variant', async () => {
    const seen: string[] = [];
    const fetch: FetchLike = async (url) => {
      seen.push(url);
      return imageResponse();
    };
    await fetchAvatarDataUri(AVATAR_URL, { fetch, size: 128 });
    expect(seen[0]).toContain('s=128');
  });

  it('returns null on a non-2xx response', async () => {
    const fetch: FetchLike = async () => new Response('nope', { status: 404 });
    expect(await fetchAvatarDataUri(AVATAR_URL, { fetch })).toBeNull();
  });

  it('rejects HTML/JSON error pages', async () => {
    const fetch: FetchLike = async () =>
      new Response('{"message":"rate limited"}', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    expect(await fetchAvatarDataUri(AVATAR_URL, { fetch })).toBeNull();
  });

  it('returns null instead of throwing when the network fails', async () => {
    const fetch: FetchLike = async () => {
      throw new Error('ECONNRESET');
    };
    expect(await fetchAvatarDataUri(AVATAR_URL, { fetch })).toBeNull();
  });

  it('rejects a payload that is not a real image', async () => {
    const fetch: FetchLike = async () => imageResponse(new Uint8Array([1, 2, 3, 4]), 'image/png');
    expect(await fetchAvatarDataUri(AVATAR_URL, { fetch })).toBeNull();
  });

  it('refuses payloads above the size cap', async () => {
    const fetch: FetchLike = async () => imageResponse(new Uint8Array(64));
    expect(await fetchAvatarDataUri(AVATAR_URL, { fetch, maxBytes: 8 })).toBeNull();
  });
});

describe('embedAvatar', () => {
  it('returns a copy with the avatar embedded', async () => {
    const data = createMockProfile({
      profile: { ...createMockProfile().profile, avatarUrl: AVATAR_URL },
    });
    expect(data.profile.avatarDataUri).toBeNull();

    const fetch: FetchLike = async () => imageResponse();
    const embedded = await embedAvatar(data, { fetch });

    expect(embedded.profile.avatarDataUri).toMatch(/^data:image\/png;base64,/);
    expect(embedded.profile.avatarUrl).toBe(AVATAR_URL);
    // The input is untouched: renders stay pure functions of their data.
    expect(data.profile.avatarDataUri).toBeNull();
  });

  it('leaves data alone when there is no avatar URL', async () => {
    const data = createMockProfile();
    let called = 0;
    const fetch: FetchLike = async () => {
      called += 1;
      return imageResponse();
    };
    expect(await embedAvatar(data, { fetch })).toBe(data);
    expect(called).toBe(0);
  });

  it('does not refetch an avatar that is already embedded', async () => {
    const base = createMockProfile();
    const data = {
      ...base,
      profile: {
        ...base.profile,
        avatarUrl: AVATAR_URL,
        avatarDataUri: 'data:image/png;base64,AA',
      },
    };
    let called = 0;
    const fetch: FetchLike = async () => {
      called += 1;
      return imageResponse();
    };
    expect(await embedAvatar(data, { fetch })).toBe(data);
    expect(called).toBe(0);
  });

  it('falls back to the original data when the download fails', async () => {
    const base = createMockProfile();
    const data = { ...base, profile: { ...base.profile, avatarUrl: AVATAR_URL } };
    const fetch: FetchLike = async () => {
      throw new Error('offline');
    };
    expect(await embedAvatar(data, { fetch })).toBe(data);
  });
});
