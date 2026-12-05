import type { Theme } from '@gitrice/themes';
import type { ReactElement } from 'react';
import { withAlpha } from '../format.js';
import { ANIM_SENTINEL } from '../render/animate.js';

/** All GitRice widgets share a 1000px canvas so they stack cleanly in a README. */
export const WIDGET_WIDTH = 1000;

export function fontStack(theme: Theme): string {
  return `${theme.fonts.mono}, ${theme.fonts.icons}`;
}

export function px(value: number): string {
  return `${value}px`;
}

export interface DotProps {
  color: string;
  size?: number;
}

export function Dot({ color, size = 7 }: DotProps): ReactElement {
  return (
    <div
      style={{
        display: 'flex',
        width: size,
        height: size,
        borderRadius: 999,
        background: color,
      }}
    />
  );
}

export interface SparkbarsProps {
  values: readonly number[];
  color: string;
  width: number;
  height: number;
  gap?: number;
  /** Alpha applied to the shortest bar. */
  minOpacity?: number;
  /** Paint sentinels so the renderer can attach the grow-up animation. */
  animate?: boolean;
}

export interface SparkBar {
  height: number;
  fill: string;
}

export interface SparkGeometry {
  width: number;
  height: number;
  gap?: number;
  minOpacity?: number;
}

/**
 * Pure bar math shared by the widget and its animation plan, so both agree on
 * geometry and colours.
 */
export function sparkBars(
  values: readonly number[],
  color: string,
  { width, height, gap = 2, minOpacity = 0.3 }: SparkGeometry,
): { barWidth: number; bars: SparkBar[] } {
  const series = values.length > 0 ? values : new Array<number>(8).fill(0);
  const max = Math.max(1, ...series);
  const barWidth = Math.max(1.5, (width - gap * (series.length - 1)) / series.length);
  const bars = series.map((value) => {
    const ratio = value / max;
    return {
      height: Math.max(2, Math.round(ratio * height)),
      fill: withAlpha(color, minOpacity + (1 - minOpacity) * ratio),
    };
  });
  return { barWidth, bars };
}

/**
 * Commit activity sparkline. Drawn with flexbox bars instead of a path because
 * Satori's layout engine does not render nested `<svg>` children.
 */
export function Sparkbars({
  values,
  color,
  width,
  height,
  gap = 2,
  minOpacity = 0.3,
  animate = false,
}: SparkbarsProps): ReactElement {
  const { barWidth, bars } = sparkBars(values, color, { width, height, gap, minOpacity });

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap,
        width,
        height,
      }}
    >
      {bars.map((bar, index) => (
        <div
          key={`bar-${index}`}
          style={{
            display: 'flex',
            width: barWidth,
            height: bar.height,
            borderRadius: 1.5,
            background: animate ? ANIM_SENTINEL : bar.fill,
          }}
        />
      ))}
    </div>
  );
}

export interface MetricProps {
  icon: string;
  value: string;
  theme: Theme;
  iconColor?: string;
  size?: number;
}

export function Metric({ icon, value, theme, iconColor, size = 10 }: MetricProps): ReactElement {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <span style={{ fontSize: size, color: iconColor ?? theme.colors.textFaint }}>{icon}</span>
      <span style={{ fontSize: size, fontWeight: 500, color: theme.colors.textMuted }}>
        {value}
      </span>
    </div>
  );
}
