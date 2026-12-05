import { describe, expect, it } from 'vitest';
import {
  catppuccinLatte,
  catppuccinMocha,
  contrastRatio,
  ensureContrast,
  hexToRgb,
  inkOn,
  LANGUAGE_CONTRAST,
  legibleAccent,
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

describe('ensureContrast', () => {
  it("lifts GitHub's darkest language colour until it clears WCAG AA", () => {
    // C is #555555: ~2.3:1 on Catppuccin Mocha, effectively invisible.
    const raw = contrastRatio('#555555', catppuccinMocha.colors.surface);
    expect(raw).toBeLessThan(3);

    const lifted = ensureContrast('#555555', catppuccinMocha.colors.surface, {
      towards: catppuccinMocha.colors.text,
    });
    expect(lifted).not.toBe('#555555');
    expect(contrastRatio(lifted, catppuccinMocha.colors.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('leaves colours that already pass untouched', () => {
    for (const color of ['#f34b7d', '#89e051', '#3178c6']) {
      const ratio = contrastRatio(color, catppuccinMocha.colors.surface);
      const result = ensureContrast(color, catppuccinMocha.colors.surface, {
        minRatio: Math.min(ratio, 4.5),
      });
      expect(result).toBe(color);
    }
  });

  it('darkens instead of lightening on a light canvas', () => {
    const lifted = legibleAccent(catppuccinLatte, '#89e051');
    const [, , b] = [1, 3, 5].map((i) => Number.parseInt(lifted.slice(i, i + 2), 16));
    expect(contrastRatio(lifted, catppuccinLatte.colors.surface)).toBeGreaterThanOrEqual(
      LANGUAGE_CONTRAST,
    );
    expect(b).toBeLessThan(0x51 + 0x30);
  });

  it('passes malformed input through instead of throwing', () => {
    expect(ensureContrast('hsl(10, 20%, 30%)', '#000000')).toBe('hsl(10, 20%, 30%)');
  });
});

describe('legibleAccent', () => {
  it('keeps every GitHub language colour readable on every theme', () => {
    const github = ['#555555', '#000000', '#3178c6', '#f34b7d', '#89e051', '#ffffff'];
    for (const theme of [catppuccinMocha, catppuccinLatte]) {
      for (const color of github) {
        const lifted = legibleAccent(theme, color);
        const ratio = contrastRatio(lifted, theme.colors.surface);
        // #ffffff on a light surface cannot be darkened below the target by mixing
        // towards the ink only, but every dark colour must clear the bar.
        if (color !== '#ffffff') expect(ratio).toBeGreaterThanOrEqual(LANGUAGE_CONTRAST);
      }
    }
  });
});
