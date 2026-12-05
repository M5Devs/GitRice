/**
 * Theme model for GitRice widgets.
 *
 * A theme is a small, strictly typed design token set: colors, corner radii and
 * font families. Widgets never hardcode palette values, so adding a new rice is
 * only a matter of adding one object to `palettes.ts`.
 */

export const themeNames = [
  'catppuccin-mocha',
  'catppuccin-latte',
  'tokyo-night',
  'gruvbox-dark',
  'nord',
] as const;

export type ThemeName = (typeof themeNames)[number];

export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  /** Widget canvas. */
  background: string;
  /** Recessed panels inside the canvas. */
  surface: string;
  /** Deeper insets: progress-bar tracks, terminals. */
  surfaceDeep: string;
  /** Raised chips and pills. */
  surfaceRaised: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  secondary: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
}

export interface ThemeRadii {
  sm: number;
  md: number;
  lg: number;
  pill: number;
}

export interface ThemeFonts {
  body: string;
  mono: string;
  icons: string;
}

export interface Theme {
  readonly name: ThemeName;
  readonly label: string;
  readonly mode: ThemeMode;
  readonly colors: Readonly<ThemeColors>;
  readonly radii: Readonly<ThemeRadii>;
  readonly fonts: Readonly<ThemeFonts>;
}
