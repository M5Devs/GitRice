import { contrastRatio, readableTextOn, relativeLuminance } from './color.js';
import { palettes } from './palettes.js';
import { type Theme, type ThemeName, themeNames } from './types.js';

export type { ReadableTextOptions } from './color.js';
export { contrastRatio, hexToRgb, readableTextOn, relativeLuminance } from './color.js';
export {
  catppuccinLatte,
  catppuccinMocha,
  gruvboxDark,
  nord,
  palettes,
  tokyoNight,
} from './palettes.js';
export type { Theme, ThemeColors, ThemeFonts, ThemeMode, ThemeName, ThemeRadii } from './types.js';
export { themeNames };

export const defaultThemeName: ThemeName = 'catppuccin-mocha';

export class UnknownThemeError extends Error {
  readonly requested: string;

  constructor(requested: string) {
    super(`Unknown theme "${requested}". Available themes: ${themeNames.join(', ')}`);
    this.name = 'UnknownThemeError';
    this.requested = requested;
  }
}

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && (themeNames as readonly string[]).includes(value);
}

export function getTheme(name: string): Theme {
  if (!isThemeName(name)) {
    throw new UnknownThemeError(name);
  }
  return palettes[name];
}

export function resolveTheme(input: string | Theme): Theme {
  return typeof input === 'string' ? getTheme(input) : input;
}

export function listThemes(): Theme[] {
  return themeNames.map((name) => palettes[name]);
}

/** True when every color in the palette reads at `ratio` or better against the canvas. */
export function isLegible(theme: Theme, ratio = 4.5): boolean {
  const { background, text, textMuted } = theme.colors;
  return contrastRatio(background, text) >= ratio && contrastRatio(background, textMuted) >= ratio;
}

/**
 * Ink color for text sitting on a solid palette color (status pills, active
 * workspace chips). Light themes use a near-black ink: their `surfaceDeep` is a
 * light gray and would be unreadable on bright accents.
 */
export function inkOn(theme: Theme, background: string): string {
  return readableTextOn(background, {
    dark: theme.mode === 'dark' ? theme.colors.surfaceDeep : '#11111b',
    light: '#ffffff',
  });
}

export function luminanceOf(theme: Theme): number {
  return relativeLuminance(theme.colors.background);
}
