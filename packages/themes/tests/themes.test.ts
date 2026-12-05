import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  defaultThemeName,
  getTheme,
  isLegible,
  isThemeName,
  listThemes,
  palettes,
  resolveTheme,
  themeNames,
  UnknownThemeError,
} from '../src/index.js';

const HEX = /^#[0-9a-f]{6}$/i;

describe('palettes', () => {
  it('ships exactly the five phase-1 ricing themes', () => {
    expect(themeNames).toEqual([
      'catppuccin-mocha',
      'catppuccin-latte',
      'tokyo-night',
      'gruvbox-dark',
      'nord',
    ]);
    expect(Object.keys(palettes)).toEqual([...themeNames]);
  });

  it.each(themeNames)('%s is internally consistent', (name) => {
    const theme = palettes[name];
    expect(theme.name).toBe(name);
    expect(theme.label.length).toBeGreaterThan(0);
    expect(['dark', 'light']).toContain(theme.mode);
    expect(theme.fonts.mono).toBe('JetBrains Mono');
    expect(theme.fonts.icons).toBe('GitRice Icons');

    for (const [token, value] of Object.entries(theme.colors)) {
      expect(value, `${name}.${token}`).toMatch(HEX);
    }

    const { radii } = theme;
    expect(radii.sm).toBeLessThan(radii.md);
    expect(radii.md).toBeLessThan(radii.lg);
    expect(radii.pill).toBeGreaterThanOrEqual(999);
  });

  it.each(themeNames)('%s keeps body text legible on its canvas', (name) => {
    const theme = palettes[name];
    expect(contrastRatio(theme.colors.background, theme.colors.text)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(theme.colors.background, theme.colors.textMuted)).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(isLegible(theme)).toBe(true);
  });

  it('only marks latte as a light theme', () => {
    expect(listThemes().filter((theme) => theme.mode === 'light')).toHaveLength(1);
    expect(getTheme('catppuccin-latte').mode).toBe('light');
  });
});

describe('theme lookup', () => {
  it('returns the same object instance', () => {
    expect(getTheme('nord')).toBe(palettes.nord);
  });

  it('resolves a name or a theme object', () => {
    expect(resolveTheme('tokyo-night')).toBe(palettes['tokyo-night']);
    expect(resolveTheme(palettes.nord)).toBe(palettes.nord);
  });

  it('narrows theme names', () => {
    expect(isThemeName('gruvbox-dark')).toBe(true);
    expect(isThemeName('solarized')).toBe(false);
    expect(isThemeName(42)).toBe(false);
  });

  it('throws a descriptive error for unknown themes', () => {
    expect(() => getTheme('dracula')).toThrow(UnknownThemeError);
    expect(() => getTheme('dracula')).toThrow(/Unknown theme "dracula"/);
    expect(() => getTheme('dracula')).toThrow(/catppuccin-mocha/);
  });

  it('exposes a valid default theme', () => {
    expect(isThemeName(defaultThemeName)).toBe(true);
  });
});
