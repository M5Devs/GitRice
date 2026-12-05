import type { GitPlatform, GitProfileData } from '../types.js';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ProviderOptions {
  /** Overrides the global fetch, mainly for tests. */
  fetch?: FetchLike;
  /** Clock override, mainly for tests. */
  now?: () => Date;
}

export interface FetchProfileOptions extends ProviderOptions {
  /** Maximum number of repositories to return, newest stars first. */
  repoLimit?: number;
  /** Number of weekly buckets used for per-repo activity sparklines. */
  activityWeeks?: number;
  /** Downloads the avatar as a base64 data URI (default: true on GitHub). */
  embedAvatar?: boolean;
}

/**
 * Contract every Git host adapter implements. GitLab and Codeberg adapters plug
 * in here without touching the renderer or the widgets.
 */
export interface GitDataProvider {
  readonly platform: GitPlatform;
  fetchProfile(username: string, options?: FetchProfileOptions): Promise<GitProfileData>;
}

export class ProviderError extends Error {
  readonly platform: GitPlatform;
  readonly status: number | undefined;

  constructor(platform: GitPlatform, message: string, status?: number) {
    super(`[${platform}] ${message}`);
    this.name = 'ProviderError';
    this.platform = platform;
    this.status = status;
  }
}
