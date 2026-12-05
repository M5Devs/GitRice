import type { FetchLike } from './providers/types.js';
import type { GitProfileData } from './types.js';

/** Avatars are square; 160px covers the 52px tile at 3x DPR without bloating the SVG. */
export const AVATAR_SIZE = 160;
const MAX_AVATAR_BYTES = 512 * 1024;
const TIMEOUT_MS = 5000;

export interface AvatarOptions {
  /** Overrides the global fetch, mainly for tests. */
  fetch?: FetchLike;
  /** Pixel size requested from the avatar CDN. */
  size?: number;
  /** Refuse payloads larger than this, so a bad response cannot bloat the SVG. */
  maxBytes?: number;
  timeoutMs?: number;
}

/**
 * GitHub serves avatars through a CDN that takes a `s=<px>` query parameter.
 * Rewriting it keeps the embedded payload small and the render deterministic.
 */
export function avatarSourceUrl(url: string, size: number = AVATAR_SIZE): string | null {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('s', String(size));
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Satori parses the image header to size the element, so a truncated or
 * mislabelled payload would throw mid-render. Trust the magic bytes, not the
 * `content-type`, and reject anything unrecognised.
 */
export function sniffImageType(bytes: Uint8Array): string | null {
  const at = (index: number): number => bytes[index] ?? -1;
  if (bytes.length > 8 && at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47) {
    return 'image/png';
  }
  if (bytes.length > 3 && at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) {
    return 'image/jpeg';
  }
  if (bytes.length > 6 && at(0) === 0x47 && at(1) === 0x49 && at(2) === 0x46) {
    return 'image/gif';
  }
  if (
    bytes.length > 12 &&
    at(0) === 0x52 &&
    at(1) === 0x49 &&
    at(2) === 0x46 &&
    at(3) === 0x46 &&
    at(8) === 0x57 &&
    at(9) === 0x45 &&
    at(10) === 0x42 &&
    at(11) === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * Downloads an avatar and returns it as a base64 data URI. Any failure — offline,
 * 404, HTML error page, oversized payload — returns `null` so the caller can fall
 * back to the geometric tile instead of shipping a broken image.
 */
export async function fetchAvatarDataUri(
  url: string,
  options: AvatarOptions = {},
): Promise<string | null> {
  const source = avatarSourceUrl(url, options.size ?? AVATAR_SIZE);
  if (!source) return null;

  const fetchImpl = options.fetch ?? globalThis.fetch;
  try {
    const response = await fetchImpl(source, {
      headers: { accept: 'image/png,image/*;q=0.8' },
      signal: AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS),
    });
    if (!response.ok) return null;

    const declared = (response.headers.get('content-type') ?? '').split(';')[0]?.trim() ?? '';
    if (!declared.startsWith('image/')) return null;

    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > (options.maxBytes ?? MAX_AVATAR_BYTES)) {
      return null;
    }

    const type = sniffImageType(bytes);
    if (!type) return null;
    return `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;
  } catch {
    return null;
  }
}

/** Returns a copy of the profile data with the avatar embedded, or the input unchanged. */
export async function embedAvatar(
  data: GitProfileData,
  options: AvatarOptions = {},
): Promise<GitProfileData> {
  const { avatarUrl, avatarDataUri } = data.profile;
  if (avatarDataUri || !avatarUrl) return data;

  const embedded = await fetchAvatarDataUri(avatarUrl, options);
  if (!embedded) return data;

  return { ...data, profile: { ...data.profile, avatarDataUri: embedded } };
}
