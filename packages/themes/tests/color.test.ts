import { describe, expect, it } from 'vitest';
import {
  catppuccinLatte,
  catppuccinMocha,
  contrastRatio,
  hexToRgb,
  inkOn,
  readableTextOn,
  relativeLuminance,
} from '../src/index.js';

describe('hexToRgb', () => {
  it('parses long and short hex values', () => {
    expect(hexToRgb('#1e1e2e')).toEqual({ r: 30, g: 30, b: 46 });
    expect(hexToRgb('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb('  #89b4fa  ')).toEqual({ r: 137, g: 180, b: 250 });
  });

  it('rejects malformed values', () => {
    expect(() => hexToRgb('#12345')).toThrow(/Invalid hex color/);
    expect(() => hexToRgb('mauve')).toThrow(/Invalid hex color/);
  });
});

describe('contrast', () => {
  it('matches the WCAG extremes', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
  });

  it('is symmetric', () => {
    expect(contrastRatio('#1e1e2e', '#cdd6f4')).toBeCloseTo(
      contrastRatio('#cdd6f4', '#1e1e2e'),
      10,
    );
  });

  it('computes luminance between 0 and 1', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
  });
});

describe('readableTextOn', () => {
  it('picks dark ink on light accent colors', () => {
    expect(readableTextOn('#f9e2af')).toBe('#11111b');
    expect(readableTextOn('#a6e3a1')).toBe('#11111b');
  });

  it('picks light ink on dark surfaces', () => {
    expect(readableTextOn('#11111b')).toBe('#ffffff');
    expect(readableTextOn('#1e1e2e')).toBe('#ffffff');
  });

  it('honours custom ink colors and thresholds', () => {
    const ink = readableTextOn('#808080', {
      dark: '#000000',
      light: '#ffffff',
      threshold: 7,
    });
    expect(['#000000', '#ffffff']).toContain(ink);
  });
});

describe('inkOn', () => {
  it('picks the ink with the strongest contrast', () => {
    expect(inkOn(catppuccinMocha, catppuccinMocha.colors.primary)).toBe(
      catppuccinMocha.colors.surfaceDeep,
    );
    // Latte's primary purple is dark enough that white reads better than its surface ink.
    expect(inkOn(catppuccinLatte, catppuccinLatte.colors.primary)).toBe('#ffffff');
    expect(inkOn(catppuccinLatte, catppuccinLatte.colors.warning)).toBe('#11111b');
    expect(inkOn(catppuccinLatte, catppuccinLatte.colors.success)).toBe('#11111b');
  });
});
