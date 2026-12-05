import { legibleAccent, type Theme } from '@gitrice/themes';
import type { ReactElement } from 'react';
import {
  formatCompact,
  formatUptime,
  platformLabel,
  truncate,
  withAlpha,
  xpLabel,
  xpLevel,
} from '../format.js';
import {
  ANIM_SENTINEL,
  type AnimationPlan,
  PATTERN_SENTINEL,
  REDUCED_MOTION,
  SHEEN_SENTINEL,
} from '../render/animate.js';
import {
  DOTS_ID,
  dotsPattern,
  SHEEN_CSS,
  SHEEN_OFFSET,
  SHIMMER_ID,
  shimmerGradient,
} from '../render/defs.js';
import type { GitProfileData, LanguageStat } from '../types.js';
import { Dot, fontStack, WIDGET_WIDTH } from './shared.js';

export const neofetchLayout = {
  width: WIDGET_WIDTH,
  padding: 20,
  panelPadding: 20,
  minContentHeight: 292,
  headerHeight: 28,
  rowHeight: 56,
  /** Rows shrink once the list is long enough to dominate the card. */
  compactRowHeight: 36,
  compactAfter: 6,
  leftWidth: 336,
} as const;

/** Hard ceiling on rendered rows, so "all languages" can never produce a poster. */
export const MAX_LANGUAGES = 16;

const FACTS_ROW_HEIGHT = 19;
const LEFT_CHROME_HEIGHT = 137;
const MAX_FACTS = 8;

const COLUMN_GAP = 22;
const DIVIDER_WIDTH = 1;
/** Above this many languages the list splits into two columns. */
const TWO_COLUMN_AFTER = 8;
const GRID_GAP = 8;

export interface NeofetchGrid {
  columns: number;
  rows: number;
  rowHeight: number;
  /** Width of one language cell in the right-hand column. */
  cellWidth: number;
}

/** Splits languages into the rendered columns (1 or 2). */
export function languageColumns(
  languages: readonly LanguageStat[],
  grid: NeofetchGrid,
): LanguageStat[][] {
  if (grid.columns === 1) return [[...languages]];
  const half = Math.ceil(languages.length / grid.columns);
  return [languages.slice(0, half), languages.slice(half)];
}

/** Right-hand column width, derived from the layout constants. */
export function neofetchRightWidth(): number {
  return (
    WIDGET_WIDTH -
    neofetchLayout.padding * 2 -
    neofetchLayout.panelPadding * 2 -
    neofetchLayout.leftWidth -
    COLUMN_GAP * 2 -
    DIVIDER_WIDTH
  );
}

/**
 * Long language lists wrap into two columns instead of growing a poster: eight
 * rows stay readable where sixteen would dominate the widget.
 */
export function neofetchGrid(languageCount: number): NeofetchGrid {
  const total = Math.min(Math.max(languageCount, 1), MAX_LANGUAGES);
  const columns = total > TWO_COLUMN_AFTER ? 2 : 1;
  const rows = Math.ceil(total / columns);
  const rowHeight =
    columns === 2 || languageCount > neofetchLayout.compactAfter
      ? neofetchLayout.compactRowHeight
      : neofetchLayout.rowHeight;
  const rightWidth = neofetchRightWidth();
  return {
    columns,
    rows,
    rowHeight,
    cellWidth: columns === 2 ? Math.floor((rightWidth - GRID_GAP) / 2) : rightWidth,
  };
}

/** Height grows with the language bars or the fact list, so nothing is clipped. */
export function neofetchHeight(languageCount: number, factCount = MAX_FACTS): number {
  const grid = neofetchGrid(languageCount);
  const rightHeight = neofetchLayout.headerHeight + grid.rows * grid.rowHeight - 8;
  const leftHeight = LEFT_CHROME_HEIGHT + FACTS_ROW_HEIGHT * Math.min(factCount, MAX_FACTS);
  const content = Math.max(neofetchLayout.minContentHeight, rightHeight, leftHeight);
  return neofetchLayout.padding * 2 + neofetchLayout.panelPadding * 2 + content;
}

/** Languages as they are drawn: GitHub colours lifted to a legible contrast. */
export function neofetchLanguages(
  languages: readonly LanguageStat[],
  theme: Theme,
  maxLanguages: number,
): LanguageStat[] {
  const selected =
    maxLanguages > 0 ? languages.slice(0, Math.min(maxLanguages, MAX_LANGUAGES)) : languages;
  return selected
    .slice(0, MAX_LANGUAGES)
    .map((language) => ({ ...language, color: legibleAccent(theme, language.color) }));
}

// Only the `from` state is declared and the fill mode is `backwards`: if the
// animation never runs (stalled, unsupported, reduced motion), the bar keeps its
// natural full width instead of staying collapsed at scaleX(0).
const BLINK_CSS = `${REDUCED_MOTION}@keyframes gitrice-xp{from{transform:scaleX(0)}}.gitrice-xp{transform-box:fill-box;transform-origin:left center;animation:gitrice-xp .85s cubic-bezier(.22,.61,.36,1) backwards}@keyframes gitrice-blink{0%,45%{opacity:1}50%,95%{opacity:0}100%{opacity:1}}.gitrice-cursor{animation:gitrice-blink 1.1s steps(1,end) infinite}}`;

/** XP bar growth, prompt cursor, dot-matrix wallpaper and the bar sheen. */
export function neofetchAnimation(languages: readonly LanguageStat[], theme: Theme): AnimationPlan {
  return {
    css: `${BLINK_CSS}${SHEEN_CSS}`,
    // Document order: the prompt sits in the left column, before the XP bars.
    paints: [
      { fill: theme.colors.textFaint, className: 'gitrice-cursor' },
      ...languages.map((language, index) => ({
        fill: language.color,
        className: 'gitrice-xp',
        delay: Number((index * 0.09).toFixed(2)),
      })),
    ],
    pattern: `url(#${DOTS_ID})`,
    sheen: `url(#${SHIMMER_ID})`,
    defs: `${dotsPattern(theme)}${shimmerGradient()}`,
  };
}

/**
 * Facts list shared by the widget and the height calculator. Every row is real
 * API data or an explicit config value.
 */
export function neofetchFacts(
  data: GitProfileData,
  options: { shell?: string | undefined; now?: Date } = {},
): Array<[string, string]> {
  const { profile, stats } = data;
  const now = options.now ?? new Date();
  const facts: Array<[string, string]> = [['os', platformLabel(data.platform)]];

  const host = websiteHost(profile.websiteUrl);
  if (host) facts.push(['web', host]);
  facts.push(['uptime', formatUptime(profile.createdAt, now)]);
  if (options.shell) facts.push(['shell', truncate(options.shell, 26)]);
  facts.push(['repos', formatCompact(stats.totalRepos)]);
  facts.push(['stars', formatCompact(stats.totalStars)]);
  if (profile.followers !== null) {
    facts.push([
      profile.kind === 'organization' ? 'members' : 'followers',
      formatCompact(profile.followers),
    ]);
  }
  if (profile.company) facts.push(['company', truncate(profile.company, 26)]);

  return facts;
}

export interface NeofetchCardProps {
  data: GitProfileData;
  theme: Theme;
  /** Show RPG levels next to each language bar. */
  showXp?: boolean;
  /** `0` renders every language the provider returned. */
  maxLanguages?: number;
  /** Only rendered when configured; never invented. */
  shell?: string;
  /** Paint animated elements with the animation sentinel. */
  animate?: boolean;
  now?: Date;
}

export function NeofetchCard({
  data,
  theme,
  showXp = true,
  maxLanguages = 4,
  shell,
  animate = false,
  now = new Date(),
}: NeofetchCardProps): ReactElement {
  const { colors, radii } = theme;
  const { profile } = data;
  const languages = neofetchLanguages(data.languages, theme, maxLanguages);
  const grid = neofetchGrid(languages.length);
  const compact = grid.rowHeight === neofetchLayout.compactRowHeight;
  const totalBytes = languages.reduce((sum, language) => sum + language.bytes, 0);

  const facts = neofetchFacts(data, { shell, now });
  const height = neofetchHeight(languages.length, facts.length);

  return (
    <div
      style={{
        display: 'flex',
        width: WIDGET_WIDTH,
        height,
        background: colors.background,
        padding: neofetchLayout.padding,
        fontFamily: fontStack(theme),
      }}
    >
      <div
        style={{
          display: 'flex',
          flex: 1,
          gap: 22,
          padding: neofetchLayout.panelPadding,
          background: animate ? PATTERN_SENTINEL : colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: radii.lg,
        }}
      >
        {/* left: terminal fetch */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: neofetchLayout.leftWidth,
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {profile.avatarDataUri ? (
                <Avatar src={profile.avatarDataUri} theme={theme} />
              ) : (
                <PixelTile theme={theme} />
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: colors.text }}>
                  {profile.name ?? profile.login}
                </span>
                <span style={{ fontSize: 10, color: colors.textFaint }}>
                  @{profile.login} · {platformLabel(data.platform)}
                </span>
                {profile.location ? (
                  <span style={{ fontSize: 10, color: colors.textMuted }}>
                    {truncate(profile.location, 34)}
                  </span>
                ) : null}
              </div>
            </div>

            {profile.bio ? (
              <span
                style={{
                  display: 'flex',
                  fontSize: 11,
                  lineHeight: 1.55,
                  color: colors.textMuted,
                  minHeight: 34,
                }}
              >
                {truncate(profile.bio, 148)}
              </span>
            ) : null}

            <div style={{ display: 'flex', height: 1, background: colors.border }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {facts.map(([key, value]) => (
              <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ display: 'flex', width: 72, fontSize: 10, color: colors.textFaint }}>
                  {key}
                </span>
                <span style={{ fontSize: 11, color: colors.text }}>{value}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 10, color: colors.success }}>→</span>
            <span style={{ fontSize: 10, color: colors.textFaint }}>
              gitrice render --theme {theme.name}
            </span>
            <span
              style={{
                display: 'flex',
                fontSize: 10,
                color: animate ? ANIM_SENTINEL : colors.textFaint,
              }}
            >
              █
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', width: 1, background: colors.border }} />

        {/* right: language XP bars */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 10, letterSpacing: 1.4, color: colors.textFaint }}>
                TOP LANGUAGES
              </span>
              <div style={{ display: 'flex', width: 24, height: 1, background: colors.border }} />
            </div>
            <span style={{ fontSize: 9, color: colors.textFaint }}>
              {showXp
                ? `xp ${formatCompact(totalBytes)} · level 1-99`
                : `${languages.length} tracked`}
            </span>
          </div>

          {languages.length === 0 ? (
            <span style={{ display: 'flex', fontSize: 10, color: colors.textFaint }}>
              no language data returned by the provider
            </span>
          ) : (
            // Explicit columns: Satori's flex-wrap is unreliable, so the split is
            // computed instead of left to layout.
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                gap: GRID_GAP,
                width: neofetchRightWidth(),
              }}
            >
              {languageColumns(languages, grid).map((column, columnIndex) => (
                <div
                  key={`lang-column-${columnIndex}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: compact ? 6 : 12,
                    width: grid.cellWidth,
                  }}
                >
                  {column.map((language) => (
                    <LanguageBar
                      key={language.name}
                      language={language}
                      theme={theme}
                      showXp={showXp}
                      animate={animate}
                      compact={compact}
                      width={grid.cellWidth}
                    />
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function websiteHost(websiteUrl: string | null): string | null {
  if (!websiteUrl) return null;
  try {
    return new URL(websiteUrl).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

interface LanguageBarProps {
  language: LanguageStat;
  theme: Theme;
  showXp: boolean;
  animate: boolean;
  compact: boolean;
  width: number;
}

function LanguageBar({
  language,
  theme,
  showXp,
  animate,
  compact,
  width,
}: LanguageBarProps): ReactElement {
  const { colors, radii } = theme;
  const barHeight = compact ? 6 : 8;
  const fillWidth = `${Math.max(2, Math.min(100, language.percent))}%`;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 4 : 7,
        width,
        height: compact ? 30 : 48,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Dot color={language.color} size={compact ? 6 : 7} />
          <span
            style={{
              fontSize: compact ? 10 : 11,
              fontWeight: 500,
              color: colors.text,
            }}
          >
            {language.name}
          </span>
          <span style={{ fontSize: 9, color: colors.textFaint }}>
            {language.percent.toFixed(1)}%
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {showXp ? (
            <span style={{ fontSize: 9, fontWeight: 700, color: language.color }}>
              Lv {xpLevel(language.percent)}
            </span>
          ) : null}
          <span style={{ fontSize: 9, color: colors.textFaint }}>{xpLabel(language.bytes)}</span>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          position: 'relative',
          height: barHeight,
          background: colors.surfaceDeep,
          borderRadius: radii.pill,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            height: barHeight,
            width: fillWidth,
            background: animate ? ANIM_SENTINEL : language.color,
            borderRadius: radii.pill,
          }}
        />
        {animate ? (
          <div
            style={{
              display: 'flex',
              position: 'absolute',
              top: 0,
              left: SHEEN_OFFSET,
              width: 96,
              height: barHeight,
              background: SHEEN_SENTINEL,
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

const AVATAR_PX = 52;

/** Real GitHub avatar, embedded as a data URI so the SVG renders offline. */
function Avatar({ src, theme }: { src: string; theme: Theme }): ReactElement {
  return (
    <img
      src={src}
      width={AVATAR_PX}
      height={AVATAR_PX}
      alt=""
      style={{
        width: AVATAR_PX,
        height: AVATAR_PX,
        objectFit: 'cover',
        borderRadius: theme.radii.md,
        border: `1px solid ${withAlpha(theme.colors.primary, 0.45)}`,
      }}
    />
  );
}

/** Fallback tile for mock data and offline renders. */
function PixelTile({ theme }: { theme: Theme }): ReactElement {
  const palette = [theme.colors.surfaceRaised, theme.colors.primary, theme.colors.accent] as const;
  const matrix = [
    [0, 1, 1, 0],
    [1, 2, 2, 1],
    [1, 2, 2, 1],
    [0, 1, 1, 0],
  ] as const;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: 52,
        height: 52,
        borderRadius: theme.radii.md,
        overflow: 'hidden',
        border: `1px solid ${theme.colors.border}`,
      }}
    >
      {matrix.map((row, rowIndex) => (
        <div key={`row-${rowIndex}`} style={{ display: 'flex' }}>
          {row.map((cell, columnIndex) => (
            <div
              key={`cell-${rowIndex}-${columnIndex}`}
              style={{
                display: 'flex',
                width: 12.5,
                height: 12.5,
                background: palette[cell],
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
