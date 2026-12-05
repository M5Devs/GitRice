import { languageColor } from './languages.js';
import type { GitProfileData, LanguageStat, RepositorySummary } from './types.js';

/** Deterministic sample data used by `pnpm demo` and the widget tests. */
export function createMockProfile(overrides: Partial<GitProfileData> = {}): GitProfileData {
  const base: GitProfileData = {
    platform: 'github',
    generatedAt: '2025-01-01T00:00:00.000Z',
    profile: {
      kind: 'user',
      login: 'M5Devs',
      name: 'M5Devs',
      bio: 'Ricing Linux, shipping ROMs, and wiring TypeScript at 2am.',
      avatarUrl: null,
      avatarDataUri: null,
      createdAt: '2020-03-14T00:00:00.000Z',
      followers: 412,
      following: 87,
      location: 'Earth, probably',
      company: 'M5Devs',
      websiteUrl: 'https://m5devs.dev',
    },
    stats: {
      totalStars: 2418,
      totalForks: 186,
      totalRepos: 42,
      totalCommits: 8642,
      commitWindow: 'last-year',
    },
    languages: buildLanguages([
      ['TypeScript', 412_000],
      ['C++', 224_500],
      ['Rust', 173_200],
      ['Python', 91_400],
      ['Shell', 70_900],
    ]),
    repositories: buildRepositories(),
  };

  return {
    ...base,
    ...overrides,
    profile: { ...base.profile, ...overrides.profile },
    stats: { ...base.stats, ...overrides.stats },
  };
}

function buildLanguages(entries: ReadonlyArray<readonly [string, number]>): LanguageStat[] {
  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  return entries.map(([name, bytes]) => ({
    name,
    bytes,
    percent: Math.round((bytes / total) * 1000) / 10,
    color: languageColor(name),
  }));
}

interface RepoSeed {
  name: string;
  description: string;
  stars: number;
  forks: number;
  language: string;
  pinned: boolean;
  activity: number[];
}

const REPO_SEEDS: readonly RepoSeed[] = [
  {
    name: 'OpenROM',
    description:
      'Open-source ROM manager and toolkit for Xbox 360 disc images, built for Linux first.',
    stars: 1842,
    forks: 96,
    language: 'C++',
    pinned: true,
    activity: [4, 9, 6, 14, 11, 3, 17, 12],
  },
  {
    name: 'gitrice',
    description: 'Linux-ricing inspired README widgets rendered as pure SVG. No screenshots.',
    stars: 312,
    forks: 14,
    language: 'TypeScript',
    pinned: true,
    activity: [0, 2, 5, 8, 3, 6, 9, 4],
  },
  {
    name: 'nix-config',
    description: 'Flakes, overlays and a waybar that finally looks right.',
    stars: 128,
    forks: 11,
    language: 'Nix',
    pinned: true,
    activity: [1, 0, 3, 2, 6, 1, 4, 2],
  },
  {
    name: 'waybar-rice',
    description: 'Catppuccin waybar modules with battery, network and player pills.',
    stars: 96,
    forks: 7,
    language: 'Shell',
    pinned: true,
    activity: [0, 1, 1, 0, 2, 3, 1, 1],
  },
  {
    name: 'dotfiles',
    description: 'Neovim, zsh, tmux and a suspicious amount of Lua.',
    stars: 64,
    forks: 5,
    language: 'Lua',
    pinned: true,
    activity: [2, 0, 1, 3, 0, 1, 2, 0],
  },
  {
    name: 'xbtools',
    description: 'CLI tooling for XISO, GoD and ZAR archives with reproducible builds.',
    stars: 41,
    forks: 3,
    language: 'C++',
    pinned: true,
    activity: [0, 0, 2, 1, 0, 2, 0, 1],
  },
];

function buildRepositories(): RepositorySummary[] {
  return REPO_SEEDS.map((seed) => ({
    name: seed.name,
    description: seed.description,
    url: `https://github.com/M5Devs/${seed.name}`,
    stars: seed.stars,
    forks: seed.forks,
    language: { name: seed.language, color: languageColor(seed.language) },
    isPinned: seed.pinned,
    activity: [...seed.activity],
  }));
}
