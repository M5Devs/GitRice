import { catppuccinMocha, gruvboxDark } from '@gitrice/themes';
import { describe, expect, it } from 'vitest';
import {
  formatCompact,
  formatUptime,
  knownLanguages,
  languageColor,
  statusTone,
  truncate,
  withAlpha,
  xpLabel,
  xpLevel,
} from '../src/index.js';

describe('formatCompact', () => {
  it.each([
    [0, '0'],
    [7, '7'],
    [999, '999'],
    [1000, '1k'],
    [1234, '1.2k'],
    [12_400, '12.4k'],
    [999_999, '1000k'],
    [1_000_000, '1m'],
    [1_234_567, '1.2m'],
    [2_000_000_000, '2b'],
  ])('formats %i as %s', (input, expected) => {
    expect(formatCompact(input)).toBe(expected);
  });

  it('clamps negatives to zero', () => {
    expect(formatCompact(-42)).toBe('0');
  });
});

describe('formatUptime', () => {
  const now = new Date('2025-01-01T00:00:00.000Z');

  it('reports days for fresh accounts', () => {
    expect(formatUptime('2024-12-20T00:00:00.000Z', now)).toBe('12d');
  });

  it('reports months for accounts younger than a year', () => {
    expect(formatUptime('2024-05-01T00:00:00.000Z', now)).toBe('8m');
  });

  it('reports years and months for older accounts', () => {
    expect(formatUptime('2020-03-14T00:00:00.000Z', now)).toBe('4y 9m');
  });

  it('drops the month suffix on exact years', () => {
    expect(formatUptime('2024-01-01T00:00:00.000Z', now)).toBe('1y');
    expect(formatUptime('2023-01-01T00:00:00.000Z', now)).toBe('2y');
  });

  it('accepts Date instances and tolerates invalid input', () => {
    expect(formatUptime(new Date('2024-12-25T00:00:00.000Z'), now)).toBe('7d');
    expect(formatUptime('not-a-date', now)).toBe('0d');
  });
});

describe('statusTone', () => {
  it('maps common statuses onto palette roles', () => {
    expect(statusTone('Grinding', catppuccinMocha).color).toBe(catppuccinMocha.colors.warning);
    expect(statusTone('chilling', catppuccinMocha).color).toBe(catppuccinMocha.colors.success);
    expect(statusTone('Debugging', catppuccinMocha).color).toBe(catppuccinMocha.colors.danger);
    expect(statusTone('Learning Rust', catppuccinMocha).color).toBe(catppuccinMocha.colors.info);
  });

  it('falls back to the primary color and trims the label', () => {
    const tone = statusTone('  Vibing  ', gruvboxDark);
    expect(tone.color).toBe(gruvboxDark.colors.primary);
    expect(tone.label).toBe('Vibing');
  });
});

describe('truncate', () => {
  it('leaves short text untouched', () => {
    expect(truncate('tiny repo', 40)).toBe('tiny repo');
  });

  it('collapses whitespace', () => {
    expect(truncate('a   b\n c', 40)).toBe('a b c');
  });

  it('cuts on word boundaries and appends an ellipsis', () => {
    const result = truncate('a very long repository description that will not fit', 24);
    expect(result.endsWith('…')).toBe(true);
    expect(result.length).toBeLessThanOrEqual(24);
    expect(result).not.toContain('  ');
  });

  it('hard-cuts unbreakable strings', () => {
    const result = truncate('x'.repeat(50), 10);
    expect(result).toBe(`${'x'.repeat(9)}…`);
  });
});

describe('xp helpers', () => {
  it('maps percentages to levels 1-99', () => {
    expect(xpLevel(0)).toBe(1);
    expect(xpLevel(0.4)).toBe(1);
    expect(xpLevel(42.4)).toBe(42);
    expect(xpLevel(100)).toBe(99);
    expect(xpLevel(250)).toBe(99);
    expect(xpLevel(-3)).toBe(1);
  });

  it('labels experience with compact byte counts', () => {
    expect(xpLabel(412_000)).toBe('412k xp');
    expect(xpLabel(999)).toBe('999 xp');
  });
});

describe('withAlpha', () => {
  it('converts long hex to rgba', () => {
    expect(withAlpha('#89b4fa', 0.5)).toBe('rgba(137, 180, 250, 0.5)');
  });

  it('expands short hex', () => {
    expect(withAlpha('#fff', 1)).toBe('rgba(255, 255, 255, 1)');
  });

  it('clamps alpha into range', () => {
    expect(withAlpha('#000000', 2)).toBe('rgba(0, 0, 0, 1)');
    expect(withAlpha('#000000', -1)).toBe('rgba(0, 0, 0, 0)');
  });
});

describe('languageColor', () => {
  it('knows the common GitHub languages', () => {
    expect(languageColor('TypeScript')).toBe('#3178c6');
    expect(languageColor('C++')).toBe('#f34b7d');
    expect(languageColor('Nix')).toBe('#7e7eff');
  });

  it('falls back to the theme accent for unknown languages', () => {
    expect(languageColor('Brainfuck', catppuccinMocha)).toBe(catppuccinMocha.colors.accent);
    expect(languageColor('Brainfuck')).toBe('#89b4fa');
  });

  it('exposes a sorted catalog', () => {
    const languages = knownLanguages();
    expect(languages.length).toBeGreaterThan(30);
    expect(languages).toEqual([...languages].sort((a, b) => a.localeCompare(b)));
  });
});
