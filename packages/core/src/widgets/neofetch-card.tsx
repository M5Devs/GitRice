import type { Theme } from '@gitrice/themes';
import type { ReactElement } from 'react';
import { formatCompact, formatUptime, truncate, xpLabel, xpLevel } from '../format.js';
import { ANIM_SENTINEL, type AnimationPlan, REDUCED_MOTION } from '../render/animate.js';
import type { GitProfileData, LanguageStat } from '../types.js';
import { Dot, fontStack, WIDGET_WIDTH } from './shared.js';

export const neofetchLayout = {
  width: WIDGET_WIDTH,
  padding: 20,
  panelPadding: 20,
  minContentHeight: 292,
  headerHeight: 28,
  rowHeight: 56,
  leftWidth: 336,
} as const;

const FACTS_ROW_HEIGHT = 19;
const LEFT_CHROME_HEIGHT = 137;
const MAX_FACTS = 8;

/** Height grows with the language bars or the fact list, so nothing is clipped. */
export function neofetchHeight(languageCount: number, factCount = MAX_FACTS): number {
  const rows = Math.max(1, Math.min(8, languageCount));
  const rightHeight = neofetchLayout.headerHeight + rows * neofetchLayout.rowHeight - 8;
  const leftHeight = LEFT_CHROME_HEIGHT + FACTS_ROW_HEIGHT * Math.min(factCount, MAX_FACTS);
  const content = Math.max(neofetchLayout.minContentHeight, rightHeight, leftHeight);
  return neofetchLayout.padding * 2 + neofetchLayout.panelPadding * 2 + content;
}

// Only the `from` state is declared and the fill mode is `backwards`: if the
// animation never runs (stalled, unsupported, reduced motion), the bar keeps its
// natural full width instead of staying collapsed at scaleX(0).
const BLINK_CSS = `${REDUCED_MOTION}@keyframes gitrice-xp{from{transform:scaleX(0)}}.gitrice-xp{transform-box:fill-box;transform-origin:left center;animation:gitrice-xp .85s cubic-bezier(.22,.61,.36,1) backwards}@keyframes gitrice-blink{0%,45%{opacity:1}50%,95%{opacity:0}100%{opacity:1}}.gitrice-cursor{animation:gitrice-blink 1.1s steps(1,end) infinite}}`;

/** Animation for the XP bars and the blinking prompt cursor. */
export function neofetchAnimation(languages: readonly LanguageStat[], theme: Theme): AnimationPlan {
  return {
    css: BLINK_CSS,
    // Document order: the prompt sits in the left column, before the XP bars.
    paints: [
      { fill: theme.colors.textFaint, className: 'gitrice-cursor' },
      ...languages.map((language, index) => ({
        fill: language.color,
        className: 'gitrice-xp',
        delay: Number((index * 0.09).toFixed(2)),
      })),
    ],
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
  const facts: Array<[string, string]> = [['os', 'GitHub']];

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
  const languages = data.languages.slice(0, maxLanguages);
  const totalBytes = languages.reduce((sum, language) => sum + language.bytes, 0);

  const facts = neofetchFacts(data, { shell, now });

  return (
    <div
      style={{
        display: 'flex',
        width: WIDGET_WIDTH,
        height: neofetchHeight(languages.length, facts.length),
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
          background: colors.surface,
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
              <PixelTile theme={theme} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: colors.text }}>
                  {profile.name ?? profile.login}
                </span>
                <span style={{ fontSize: 10, color: colors.textFaint }}>
                  @{profile.login} · {data.platform}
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
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 12 }}>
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
            languages.map((language) => (
              <LanguageBar
                key={language.name}
                language={language}
                theme={theme}
                showXp={showXp}
                animate={animate}
              />
            ))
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
}

function LanguageBar({ language, theme, showXp, animate }: LanguageBarProps): ReactElement {
  const { colors, radii } = theme;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, height: 48 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Dot color={language.color} />
          <span style={{ fontSize: 11, fontWeight: 500, color: colors.text }}>{language.name}</span>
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
          height: 8,
          background: colors.surfaceDeep,
          borderRadius: radii.pill,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            height: 8,
            width: `${Math.max(2, Math.min(100, language.percent))}%`,
            background: animate ? ANIM_SENTINEL : language.color,
            borderRadius: radii.pill,
          }}
        />
      </div>
    </div>
  );
}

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
