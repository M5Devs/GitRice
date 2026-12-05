import { inkOn, type Theme } from '@gitrice/themes';
import type { ReactElement } from 'react';
import { formatCompact, formatUptime, platformLabel, statusTone } from '../format.js';
import { ANIM_SENTINEL, type AnimationPlan, REDUCED_MOTION } from '../render/animate.js';
import { GLOW_ID, glowFilter } from '../render/defs.js';
import type { GitProfileData } from '../types.js';
import { fontStack, WIDGET_WIDTH } from './shared.js';

export const waybarSize = { width: WIDGET_WIDTH, height: 72 } as const;

const BAR_HEIGHT = 56;
const PADDING = 8;

const PULSE_CSS = `${REDUCED_MOTION}@keyframes gitrice-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.55)}}.gitrice-dot{transform-box:fill-box;transform-origin:center;animation:gitrice-pulse 2.4s ease-in-out infinite}}`;

export interface WaybarAnimationOptions {
  workspaces: number;
  showWorkspaces: boolean;
}

/**
 * Pulsing status dot plus click-reactive workspace chips. The chips use SMIL
 * (`begin="click"`), which only fires when the file is opened directly — inside
 * GitHub's `<img>` pipeline it is inert but valid.
 */
export function waybarAnimation(
  theme: Theme,
  status: string,
  { workspaces, showWorkspaces }: WaybarAnimationOptions,
): AnimationPlan {
  const tone = statusTone(status, theme);
  const chips = showWorkspaces ? Array.from({ length: workspaces }, (_, index) => index) : [];
  return {
    css: PULSE_CSS,
    paints: [
      ...chips.map((index) => ({
        fill: index === 0 ? theme.colors.primary : theme.colors.surfaceRaised,
        id: `gitrice-ws-${index}`,
        // The active workspace gets the Hyprland-style halo.
        extraAttrs: index === 0 ? `filter="url(#${GLOW_ID})"` : '',
        smil: {
          attributeName: 'opacity' as const,
          values: '1;0.35;1',
          dur: '0.45s',
        },
      })),
      { fill: inkOn(theme, tone.color), className: 'gitrice-dot' },
    ],
    defs: glowFilter(),
  };
}

export interface WaybarHeaderProps {
  data: GitProfileData;
  theme: Theme;
  /** Free-form status pill, e.g. "Grinding". */
  status: string;
  /** Number of workspace chips on the left. */
  workspaces?: number;
  /** Hides the workspace chips for a cleaner bar. */
  showWorkspaces?: boolean;
  /** Paint the status dot with the animation sentinel. */
  animate?: boolean;
  now?: Date;
}

export function WaybarHeader({
  data,
  theme,
  status,
  workspaces = 3,
  showWorkspaces = true,
  animate = false,
  now = new Date(),
}: WaybarHeaderProps): ReactElement {
  const { colors, radii } = theme;
  const tone = statusTone(status, theme);
  const toneInk = inkOn(theme, tone.color);
  const activeInk = inkOn(theme, colors.primary);

  return (
    <div
      style={{
        display: 'flex',
        width: WIDGET_WIDTH,
        height: waybarSize.height,
        background: colors.background,
        padding: PADDING,
        fontFamily: fontStack(theme),
      }}
    >
      <div
        style={{
          display: 'flex',
          flex: 1,
          alignItems: 'center',
          justifyContent: 'space-between',
          height: BAR_HEIGHT,
          padding: '0 14px',
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: radii.lg,
        }}
      >
        {/* workspaces + user */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {Array.from({ length: showWorkspaces ? workspaces : 0 }, (_, index) => {
              const active = index === 0;
              return (
                <div
                  key={`ws-${index}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 22,
                    height: 22,
                    borderRadius: radii.sm,
                    background: animate
                      ? ANIM_SENTINEL
                      : active
                        ? colors.primary
                        : colors.surfaceRaised,
                    color: active ? activeInk : colors.textMuted,
                    fontSize: 10,
                    fontWeight: 700,
                  }}
                >
                  {index + 1}
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', width: 1, height: 20, background: colors.border }} />

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 11, color: colors.textFaint }}>~</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: colors.text }}>
              {data.profile.login}
            </span>
            <span style={{ fontSize: 10, color: colors.textFaint }}>
              {platformLabel(data.platform)}
            </span>
          </div>
        </div>

        {/* status pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            padding: '4px 11px',
            borderRadius: radii.pill,
            background: tone.color,
          }}
        >
          <div
            style={{
              display: 'flex',
              width: 6,
              height: 6,
              borderRadius: 999,
              background: animate ? ANIM_SENTINEL : toneInk,
              opacity: 0.55,
            }}
          />
          <span style={{ fontSize: 11, fontWeight: 700, color: toneInk }}>{tone.label}</span>
        </div>

        {/* right modules */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <BarModule
            icon="◷"
            label="uptime"
            value={formatUptime(data.profile.createdAt, now)}
            theme={theme}
          />
          <BarModule
            icon="★"
            label="stars"
            value={formatCompact(data.stats.totalStars)}
            theme={theme}
          />
          {data.profile.kind === 'organization' ? (
            <BarModule
              icon="⌷"
              label="repos"
              value={formatCompact(data.stats.totalRepos)}
              theme={theme}
            />
          ) : (
            <BarModule
              icon="⚡"
              label="commits"
              value={formatCompact(data.stats.totalCommits)}
              theme={theme}
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface BarModuleProps {
  icon: string;
  label: string;
  value: string;
  theme: Theme;
}

function BarModule({ icon, label, value, theme }: BarModuleProps): ReactElement {
  const { colors } = theme;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ fontSize: 12, color: colors.accent }}>{icon}</span>
      <span style={{ fontSize: 12, fontWeight: 700, color: colors.text }}>{value}</span>
      <span style={{ fontSize: 10, color: colors.textFaint }}>{label}</span>
    </div>
  );
}
