import type { Theme } from '@gitrice/themes';
import type { ReactElement } from 'react';
import { withAlpha } from '../format.js';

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
}: SparkbarsProps): ReactElement {
  const series = values.length > 0 ? values : new Array<number>(8).fill(0);
  const max = Math.max(1, ...series);
  const barWidth = Math.max(1.5, (width - gap * (series.length - 1)) / series.length);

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
      {series.map((value, index) => {
        const ratio = value / max;
        const barHeight = Math.max(2, Math.round(ratio * height));
        return (
          <div
            key={`bar-${index}`}
            style={{
              display: 'flex',
              width: barWidth,
              height: barHeight,
              borderRadius: 1.5,
              background: withAlpha(color, minOpacity + (1 - minOpacity) * ratio),
            }}
          />
        );
      })}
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
