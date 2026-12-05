import type { Theme } from '@gitrice/themes';
import type { ReactElement } from 'react';
import { formatCompact, formatUptime, truncate, withAlpha, xpLabel, xpLevel } from '../format.js';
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

/** Height grows with the number of language XP bars, so nothing gets clipped. */
export function neofetchHeight(languageCount: number): number {
  const rows = Math.max(1, Math.min(8, languageCount));
  const rightHeight = neofetchLayout.headerHeight + rows * neofetchLayout.rowHeight - 8;
  const content = Math.max(neofetchLayout.minContentHeight, rightHeight);
  return neofetchLayout.padding * 2 + neofetchLayout.panelPadding * 2 + content;
}

export interface NeofetchCardProps {
  data: GitProfileData;
  theme: Theme;
  /** Show RPG levels next to each language bar. */
  showXp?: boolean;
  maxLanguages?: number;
  now?: Date;
}

export function NeofetchCard({
  data,
  theme,
  showXp = true,
  maxLanguages = 4,
  now = new Date(),
}: NeofetchCardProps): ReactElement {
  const { colors, radii } = theme;
  const { profile, stats } = data;
  const languages = data.languages.slice(0, maxLanguages);
  const totalBytes = languages.reduce((sum, language) => sum + language.bytes, 0);

  const facts: ReadonlyArray<readonly [string, string]> = [
    ['os', 'GitHub'],
    ['host', `${profile.login.toLowerCase()}.git`],
    ['uptime', formatUptime(profile.createdAt, now)],
    ['shell', 'zsh 5.9'],
    ['repos', formatCompact(stats.totalRepos)],
    ['stars', formatCompact(stats.totalStars)],
    ['followers', formatCompact(profile.followers)],
  ];

  return (
    <div
      style={{
        display: 'flex',
        width: WIDGET_WIDTH,
        height: neofetchHeight(languages.length),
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
                <span style={{ fontSize: 10, color: colors.textMuted }}>
                  {profile.location ?? 'somewhere on the grid'}
                </span>
              </div>
            </div>

            <span
              style={{
                display: 'flex',
                fontSize: 11,
                lineHeight: 1.55,
                color: colors.textMuted,
                minHeight: 34,
              }}
            >
              {truncate(profile.bio ?? 'no bio yet — too busy ricing.', 148)}
            </span>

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
              <LanguageBar key={language.name} language={language} theme={theme} showXp={showXp} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

interface LanguageBarProps {
  language: LanguageStat;
  theme: Theme;
  showXp: boolean;
}

function LanguageBar({ language, theme, showXp }: LanguageBarProps): ReactElement {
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
            background: `linear-gradient(90deg, ${language.color}, ${withAlpha(language.color, 0.5)})`,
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
