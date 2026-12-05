import { legibleAccent, type Theme } from '@gitrice/themes';
import type { ReactElement } from 'react';
import { formatCompact, truncate, withAlpha } from '../format.js';
import type { AnimationPlan } from '../render/animate.js';
import { PATTERN_SENTINEL, REDUCED_MOTION, STROKE_SENTINEL } from '../render/animate.js';
import {
  DOTS_ID,
  dotsPattern,
  GLOW_ID,
  glowFilter,
  ORBIT_CSS,
  SWEEP_ID,
  sweepGradient,
} from '../render/defs.js';
import type { GitProfileData, RepositorySummary } from '../types.js';
import { Dot, fontStack, Metric, Sparkbars, sparkBars, WIDGET_WIDTH } from './shared.js';

export const showcaseLayout = {
  width: WIDGET_WIDTH,
  padding: 20,
  headerHeight: 26,
  gap: 14,
  cardHeight: 150,
  columns: 3,
} as const;

// `backwards` + a `from`-only keyframe keeps the natural height as the
// fallback, so a stalled animation can never flatten the sparkline.
const GROW_CSS = `${REDUCED_MOTION}@keyframes gitrice-grow{from{transform:scaleY(0)}}.gitrice-spark{transform-box:fill-box;transform-origin:center bottom;animation:gitrice-grow .7s cubic-bezier(.22,.61,.36,1) backwards}}`;

export interface ShowcaseAnimationOptions {
  limit: number;
  featured: boolean;
  columns: number;
}

/** Animation for the per-repo commit sparklines. */
export function showcaseAnimation(
  data: GitProfileData,
  theme: Theme,
  { limit, featured, columns }: ShowcaseAnimationOptions,
): AnimationPlan {
  const repos = data.repositories.slice(0, limit);
  const rows = layoutRepoRows(repos, featured, columns);
  const paints: AnimationPlan['paints'] = [];

  for (const row of rows) {
    for (const slot of row) {
      const isFeatured = featured && slot.units > 1;
      const { bars } = sparkBars(
        slot.repo.activity,
        isFeatured ? theme.colors.primary : theme.colors.secondary,
        {
          width: isFeatured ? 170 : 72,
          height: isFeatured ? 38 : 22,
          gap: isFeatured ? 3 : 2,
        },
      );
      bars.forEach((bar, index) => {
        paints.push({ fill: bar.fill, className: 'gitrice-spark', delay: index * 0.04 });
      });
    }
  }

  return {
    css: `${GROW_CSS}${ORBIT_CSS}`,
    paints,
    pattern: `url(#${DOTS_ID})`,
    stroke: {
      stroke: `url(#${SWEEP_ID})`,
      id: 'gitrice-featured',
      // Satori already emits `stroke-width`; only the filter is added.
      extraAttrs: `filter="url(#${GLOW_ID})"`,
    },
    defs: `${dotsPattern(theme)}${sweepGradient(theme)}${glowFilter()}`,
  };
}

export interface RepoSlot {
  repo: RepositorySummary;
  /** Width in grid columns; a featured card takes two. */
  units: number;
}

/**
 * Bento layout: the featured (first) repo spans two columns, everything else
 * flows three per row. The last row stretches so the grid never looks ragged.
 */
export function layoutRepoRows(
  repos: readonly RepositorySummary[],
  featured = true,
  columns: number = showcaseLayout.columns,
): RepoSlot[][] {
  const rows: RepositorySummary[][] = [];
  const featuredRow = featured && columns >= 2 && repos.length > 0 ? 0 : -1;
  let index = 0;

  if (featuredRow === 0) {
    const first = repos[0];
    if (first) {
      const row = [first];
      const second = repos[1];
      if (second) row.push(second);
      rows.push(row);
      index = row.length;
    }
  }

  while (index < repos.length) {
    rows.push([...repos.slice(index, index + columns)]);
    index += columns;
  }

  // Pull one card out of a full row so a lone trailing card is not stretched.
  if (columns >= 2 && rows.length >= 2) {
    const last = rows[rows.length - 1];
    const previous = rows[rows.length - 2];
    const previousIsFeatured = rows.length - 2 === featuredRow;
    if (
      last &&
      previous &&
      last.length === 1 &&
      previous.length === columns &&
      !previousIsFeatured
    ) {
      const moved = previous.pop();
      if (moved) last.unshift(moved);
    }
  }

  return rows.map((row, rowIndex) => {
    if (rowIndex === featuredRow) {
      return row.map((repo, position) => ({
        repo,
        units: row.length === 1 ? columns : position === 0 ? columns - 1 : 1,
      }));
    }
    const units = columns / row.length;
    return row.map((repo) => ({ repo, units }));
  });
}

export function showcaseHeight(rowCount: number): number {
  const rows = Math.max(1, rowCount);
  return (
    showcaseLayout.padding * 2 +
    showcaseLayout.headerHeight +
    showcaseLayout.gap +
    rows * showcaseLayout.cardHeight +
    (rows - 1) * showcaseLayout.gap
  );
}

export interface RepoShowcaseProps {
  data: GitProfileData;
  theme: Theme;
  limit?: number;
  featured?: boolean;
  columns?: number;
  /** Paint sparkline bars with the animation sentinel. */
  animate?: boolean;
}

export function RepoShowcase({
  data,
  theme,
  limit = 6,
  featured = true,
  columns = showcaseLayout.columns,
  animate = false,
}: RepoShowcaseProps): ReactElement {
  const { colors, radii } = theme;
  const repos = data.repositories.slice(0, limit);
  const rows = layoutRepoRows(repos, featured, columns);
  const innerWidth = WIDGET_WIDTH - showcaseLayout.padding * 2;
  const unitWidth = (innerWidth - showcaseLayout.gap * (columns - 1)) / columns;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: WIDGET_WIDTH,
        height: showcaseHeight(rows.length),
        background: colors.background,
        padding: showcaseLayout.padding,
        gap: showcaseLayout.gap,
        fontFamily: fontStack(theme),
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', gap: 5 }}>
            <Dot color={colors.danger} size={7} />
            <Dot color={colors.warning} size={7} />
            <Dot color={colors.success} size={7} />
          </div>
          <span style={{ fontSize: 10, color: colors.textFaint }}>~/repos</span>
          <span style={{ fontSize: 10, color: colors.border }}>·</span>
          <span style={{ fontSize: 10, color: colors.textFaint }}>
            {repos.length} pinned & top repositories
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Metric icon="★" value={formatCompact(data.stats.totalStars)} theme={theme} />
          <Metric icon="⋔" value={formatCompact(data.stats.totalForks)} theme={theme} />
        </div>
      </div>

      {rows.length === 0 ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: showcaseLayout.cardHeight,
            border: `1px dashed ${colors.border}`,
            borderRadius: radii.md,
            color: colors.textFaint,
            fontSize: 11,
          }}
        >
          no repositories to show yet
        </div>
      ) : (
        rows.map((row, rowIndex) => (
          <div
            key={`row-${rowIndex}`}
            style={{ display: 'flex', gap: showcaseLayout.gap, height: showcaseLayout.cardHeight }}
          >
            {row.map((slot) => (
              <RepoCard
                key={slot.repo.name}
                repo={slot.repo}
                theme={theme}
                featured={featured && slot.units > 1}
                width={slot.units * unitWidth + (slot.units - 1) * showcaseLayout.gap}
                animate={animate}
              />
            ))}
          </div>
        ))
      )}
    </div>
  );
}

interface RepoCardProps {
  repo: RepositorySummary;
  theme: Theme;
  featured: boolean;
  width: number;
  animate: boolean;
}

function RepoCard({ repo, theme, featured, width, animate }: RepoCardProps): ReactElement {
  const { colors, radii } = theme;
  // Same WCAG lift as the neofetch bars: C's #555555 must not vanish on dark cards.
  const accent = repo.language ? legibleAccent(theme, repo.language.color) : colors.textFaint;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width,
        height: showcaseLayout.cardHeight,
        padding: 14,
        gap: 10,
        background: animate ? PATTERN_SENTINEL : colors.surface,
        ...(featured
          ? {
              backgroundImage: `linear-gradient(135deg, ${withAlpha(colors.primary, 0.16)}, ${withAlpha(colors.surface, 0)})`,
            }
          : {}),
        border: `1px solid ${animate && featured ? STROKE_SENTINEL : colors.border}`,
        borderRadius: radii.md,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <span
              style={{
                fontSize: featured ? 14 : 12,
                fontWeight: 700,
                color: featured ? colors.primary : colors.text,
              }}
            >
              {truncate(repo.name, featured ? 32 : 24)}
            </span>
            {repo.isPinned ? (
              <span
                style={{
                  display: 'flex',
                  fontSize: 9,
                  color: colors.textFaint,
                  border: `1px solid ${colors.border}`,
                  borderRadius: radii.pill,
                  padding: '1px 6px',
                }}
              >
                pinned
              </span>
            ) : null}
          </div>
          <span style={{ fontSize: 11, color: colors.textFaint }}>↗</span>
        </div>

        {repo.description ? (
          <span
            style={{
              display: 'flex',
              fontSize: featured ? 11 : 10,
              lineHeight: 1.45,
              color: colors.textMuted,
            }}
          >
            {truncate(repo.description, featured ? 165 : 84)}
          </span>
        ) : null}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Dot color={accent} size={7} />
            <span style={{ fontSize: 10, color: colors.textMuted }}>
              {repo.language?.name ?? '—'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Metric icon="★" value={formatCompact(repo.stars)} theme={theme} />
            <Metric icon="⋔" value={formatCompact(repo.forks)} theme={theme} />
          </div>
        </div>

        <Sparkbars
          values={repo.activity}
          color={featured ? colors.primary : colors.secondary}
          width={featured ? 170 : 72}
          height={featured ? 38 : 22}
          gap={featured ? 3 : 2}
          animate={animate}
        />
      </div>
    </div>
  );
}
