/** Platform-agnostic data model. Every provider maps its API onto these types. */

export type GitPlatform = 'github' | 'gitlab' | 'codeberg';

/** Whether the account is a personal user or an organization. */
export type AccountKind = 'user' | 'organization';

export interface UserProfile {
  /** Drives labels: followers vs members, commits vs repos. */
  kind: AccountKind;
  login: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string | null;
  /**
   * Base64 data URI of the avatar, filled in by `embedAvatar` so a render never
   * needs the network. `null` falls back to the geometric tile.
   */
  avatarDataUri: string | null;
  /** ISO-8601 account creation timestamp. */
  createdAt: string;
  /** `null` when the provider cannot expose it (org member lists are privileged). */
  followers: number | null;
  following: number;
  location: string | null;
  company: string | null;
  websiteUrl: string | null;
}

export interface UserStats {
  totalStars: number;
  totalForks: number;
  totalRepos: number;
  /**
   * Commits in the provider's default contribution window. GitHub only exposes
   * the trailing year cheaply, so the value is "commits in the last 12 months".
   */
  totalCommits: number;
  commitWindow: 'last-year' | 'all-time';
}

export interface LanguageStat {
  name: string;
  /** Bytes of code attributed to this language. */
  bytes: number;
  /** Share of all bytes, 0-100, rounded to one decimal. */
  percent: number;
  /** Provider language color, e.g. `#3178c6`. */
  color: string;
}

export interface RepoLanguage {
  name: string;
  color: string;
}

export interface RepositorySummary {
  name: string;
  description: string | null;
  url: string;
  stars: number;
  forks: number;
  language: RepoLanguage | null;
  isPinned: boolean;
  /** Weekly commit counts, oldest first. Empty when activity is unknown. */
  activity: number[];
}

export interface GitProfileData {
  platform: GitPlatform;
  profile: UserProfile;
  stats: UserStats;
  languages: LanguageStat[];
  repositories: RepositorySummary[];
  /** ISO timestamp of the fetch. */
  generatedAt: string;
}
