import type { Theme } from '@gitrice/themes';
import type { GitPlatform } from './types.js';

/** 1234 -> "1.2k", 12400 -> "12.4k", 1200000 -> "1.2m". */
export function formatCompact(value: number): string {
  const n = Math.max(0, Math.round(value));
  if (n < 1000) return String(n);
  const units: ReadonlyArray<{ limit: number; suffix: string }> = [
    { limit: 1_000_000_000, suffix: 'b' },
    { limit: 1_000_000, suffix: 'm' },
    { limit: 1_000, suffix: 'k' },
  ];
  for (const { limit, suffix } of units) {
    if (n >= limit) {
      const scaled = n / limit;
      const digits = scaled >= 100 ? 0 : 1;
      return `${scaled.toFixed(digits).replace(/\.0$/, '')}${suffix}`;
    }
  }
  return String(n);
}

const MS_PER_DAY = 86_400_000;

/** Years/months (or days) between an ISO date and `now`, e.g. "2y 4m". */
export function formatUptime(createdAt: string | Date, now: Date = new Date()): string {
  const start = typeof createdAt === 'string' ? new Date(createdAt) : createdAt;
  if (Number.isNaN(start.getTime())) return '0d';
  const days = Math.max(0, Math.floor((now.getTime() - start.getTime()) / MS_PER_DAY));
  if (days < 30) return `${days}d`;

  const months = Math.floor(days / 30.4375);
  const years = Math.floor(months / 12);
  const restMonths = months % 12;
  if (years === 0) return `${restMonths}m`;
  return restMonths === 0 ? `${years}y` : `${years}y ${restMonths}m`;
}

export interface StatusTone {
  color: string;
  label: string;
}

const STATUS_TONES: ReadonlyArray<{ keywords: readonly string[]; tone: keyof Theme['colors'] }> = [
  { keywords: ['grind', 'build', 'ship', 'focus', 'code', 'coding', 'wip'], tone: 'warning' },
  { keywords: ['chill', 'idle', 'afk', 'rest', 'sleep', 'break'], tone: 'success' },
  { keywords: ['debug', 'fix', 'bug', 'fire', 'oncall', 'on-call'], tone: 'danger' },
  { keywords: ['learn', 'read', 'study', 'research', 'explore'], tone: 'info' },
  { keywords: ['review', 'refactor', 'clean'], tone: 'secondary' },
];

/** Maps a free-form status pill ("Grinding", "Chilling") onto a palette color. */
export function statusTone(status: string, theme: Theme): StatusTone {
  const normalized = status.trim().toLowerCase();
  const match = STATUS_TONES.find(({ keywords }) =>
    keywords.some((keyword) => normalized.includes(keyword)),
  );
  const color = theme.colors[match ? match.tone : 'primary'];
  return { color, label: status.trim() };
}

/** Hard-truncates text on a word boundary so Satori never overflows a card. */
export function truncate(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, Math.max(0, maxLength - 1));
  const lastSpace = cut.lastIndexOf(' ');
  const body = lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${body.trimEnd()}…`;
}

/** Percent of a language turned into an RPG-style level (1-99). */
export function xpLevel(percent: number): number {
  const clamped = Math.min(100, Math.max(0, percent));
  return Math.max(1, Math.min(99, Math.round(clamped)));
}

export function xpLabel(bytes: number): string {
  return `${formatCompact(bytes)} xp`;
}

/** Converts `#rrggbb` into an `rgba()` string with the given alpha. */
export function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const normalized =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha))})`;
}

/** Display name of a platform, e.g. `github` -> `GitHub`. */
export function platformLabel(platform: GitPlatform): string {
  switch (platform) {
    case 'github':
      return 'GitHub';
    case 'gitlab':
      return 'GitLab';
    case 'codeberg':
      return 'Codeberg';
  }
}
