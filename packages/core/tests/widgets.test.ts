import { getTheme, listThemes, themeNames } from '@gitrice/themes';
import { describe, expect, it } from 'vitest';
import {
  buildWidgetElement,
  createMockProfile,
  layoutRepoRows,
  neofetchHeight,
  parseConfig,
  renderSvg,
  renderWidget,
  renderWidgets,
  showcaseHeight,
  svgToDataUri,
  widgetFileNames,
  widgetIds,
} from '../src/index.js';

const NOW = new Date('2025-01-01T00:00:00.000Z');

const CONFIG = parseConfig(`
username = "M5Devs"
theme = "catppuccin-mocha"
status = "Grinding"

[neofetch]
maxLanguages = 5

[repos]
limit = 5
`);

const data = createMockProfile();
const combos = themeNames.flatMap((theme) => widgetIds.map((id) => [theme, id] as const));

describe('mock data', () => {
  it('is deterministic and shaped for every widget', () => {
    const a = createMockProfile();
    const b = createMockProfile();
    expect(a).toEqual(b);
    expect(a.languages.length).toBeGreaterThanOrEqual(4);
    expect(a.repositories.length).toBeGreaterThanOrEqual(5);
    expect(a.repositories[0]?.activity.length).toBeGreaterThan(0);
    expect(a.languages.reduce((sum, l) => sum + l.percent, 0)).toBeCloseTo(100, 1);
  });

  it('accepts shallow overrides', () => {
    const custom = createMockProfile({ profile: { ...data.profile, login: 'octocat' } });
    expect(custom.profile.login).toBe('octocat');
    expect(custom.profile.name).toBe(data.profile.name);
  });
});

describe('widget rendering', () => {
  it.each(combos)('%s / %s produces a valid standalone SVG', async (themeName, id) => {
    const widget = await renderWidget(id, data, CONFIG, {
      theme: getTheme(themeName),
      now: NOW,
    });

    expect(widget.id).toBe(id);
    expect(widget.fileName).toBe(widgetFileNames[id]);
    expect(widget.svg.startsWith('<svg')).toBe(true);
    expect(widget.svg.trimEnd().endsWith('</svg>')).toBe(true);
    expect(widget.svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(widget.svg).toContain(`width="${widget.width}"`);
    expect(widget.svg).toContain(`height="${widget.height}"`);
    expect(widget.svg).toContain(`viewBox="0 0 ${widget.width} ${widget.height}"`);
    expect(widget.svg).not.toContain('<text');
    expect(widget.svg).not.toContain('NaN');
    expect(widget.svg).not.toContain('undefined');
    expect(widget.svg.length).toBeGreaterThan(2_000);
    expect(widget.svg).toContain(getTheme(themeName).colors.background);
  });

  it('renders every widget at the shared 1000px canvas width', async () => {
    const widgets = await renderWidgets(data, CONFIG, { now: NOW });
    expect(widgets).toHaveLength(3);
    for (const widget of widgets) {
      expect(widget.width).toBe(1000);
      expect(widget.svg).toContain('width="1000"');
    }
    expect(widgets.map((widget) => widget.id)).toEqual(['waybar', 'neofetch', 'repos']);
  });

  it('produces different artwork per theme', async () => {
    const mocha = await renderWidget('waybar', data, CONFIG, {
      theme: getTheme('catppuccin-mocha'),
      now: NOW,
    });
    const latte = await renderWidget('waybar', data, CONFIG, {
      theme: getTheme('catppuccin-latte'),
      now: NOW,
    });
    expect(mocha.svg).not.toBe(latte.svg);
    expect(latte.svg).toContain('#eff1f5');
  });

  it('only renders the widgets enabled in the config', async () => {
    const config = parseConfig('username = "M5Devs"\nwidgets = ["repos"]\n');
    const widgets = await renderWidgets(data, config, { now: NOW });
    expect(widgets.map((widget) => widget.fileName)).toEqual(['repos.svg']);
  });

  it('honours the waybar workspace toggle', async () => {
    const withChips = await renderWidget('waybar', data, CONFIG, { now: NOW });
    const withoutChips = await renderWidget(
      'waybar',
      data,
      parseConfig('username = "M5Devs"\n[waybar]\nshowWorkspaces = false\n'),
      { now: NOW },
    );
    expect(withoutChips.svg).not.toBe(withChips.svg);
    expect(withoutChips.svg.length).toBeLessThan(withChips.svg.length);
  });

  it('honours the neofetch XP toggle', async () => {
    const withXp = await renderWidget('neofetch', data, CONFIG, { now: NOW });
    const withoutXp = await renderWidget(
      'neofetch',
      data,
      parseConfig('username = "M5Devs"\n[neofetch]\nmaxLanguages = 5\nshowXp = false\n'),
      { now: NOW },
    );
    expect(withoutXp.svg).not.toBe(withXp.svg);
    expect(withoutXp.height).toBe(withXp.height);
  });

  it('renders all themes in the gallery loop', async () => {
    const widgets = await Promise.all(
      listThemes().map((theme) => renderWidget('repos', data, CONFIG, { theme, now: NOW })),
    );
    expect(new Set(widgets.map((widget) => widget.svg)).size).toBe(listThemes().length);
  });
});

describe('widget geometry', () => {
  it('sizes the waybar to a fixed status-bar height', () => {
    const blueprint = buildWidgetElement('waybar', data, CONFIG, { now: NOW });
    expect(blueprint.width).toBe(1000);
    expect(blueprint.height).toBe(72);
  });

  it('grows the neofetch card with the language count', () => {
    expect(neofetchHeight(1)).toBe(neofetchHeight(4));
    expect(neofetchHeight(5)).toBeGreaterThan(neofetchHeight(4));
    expect(neofetchHeight(8)).toBeGreaterThan(neofetchHeight(5));
    expect(neofetchHeight(99)).toBe(neofetchHeight(8));

    const blueprint = buildWidgetElement('neofetch', data, CONFIG, { now: NOW });
    expect(blueprint.height).toBe(neofetchHeight(5));
  });

  it('sizes the repo showcase from its rows', () => {
    const blueprint = buildWidgetElement('repos', data, CONFIG, { now: NOW });
    const rows = layoutRepoRows(data.repositories.slice(0, 5), true, 3);
    expect(blueprint.height).toBe(showcaseHeight(rows.length));
    expect(showcaseHeight(2)).toBe(394);
  });

  it('rejects invalid render dimensions', async () => {
    const blueprint = buildWidgetElement('waybar', data, CONFIG, { now: NOW });
    await expect(renderSvg(blueprint.element, { width: 0, height: 10 })).rejects.toThrow(
      /Invalid SVG dimensions/,
    );
    await expect(renderSvg(blueprint.element, { width: 10, height: -5 })).rejects.toThrow(
      /Invalid SVG dimensions/,
    );
  });

  it('converts SVGs into data URIs', () => {
    const uri = svgToDataUri('<svg></svg>');
    expect(uri.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    expect(decodeURIComponent(uri.split(',')[1] ?? '')).toBe('<svg></svg>');
  });
});

describe('bento layout', () => {
  const repos = data.repositories;

  it('features the first repository across two columns', () => {
    const rows = layoutRepoRows(repos.slice(0, 5), true, 3);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.map((slot) => slot.units)).toEqual([2, 1]);
    expect(rows[1]?.map((slot) => slot.units)).toEqual([1, 1, 1]);
  });

  it('always fills exactly three columns per row', () => {
    for (const count of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const rows = layoutRepoRows(repos.slice(0, count), true, 3);
      for (const row of rows) {
        const units = row.reduce((sum, slot) => sum + slot.units, 0);
        expect(units, `count=${count}`).toBeCloseTo(3, 5);
      }
    }
  });

  it('rebalances a lone trailing card', () => {
    const rows = layoutRepoRows(repos.slice(0, 4), false, 3);
    expect(rows.map((row) => row.length)).toEqual([2, 2]);
  });

  it('stretches a single repository to the full width', () => {
    const rows = layoutRepoRows(repos.slice(0, 1), true, 3);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.[0]?.units).toBe(3);
  });

  it('handles empty input and single-column layouts', () => {
    expect(layoutRepoRows([], true, 3)).toEqual([]);
    const rows = layoutRepoRows(repos.slice(0, 3), true, 1);
    expect(rows.every((row) => row.length === 1)).toBe(true);
    expect(rows.flat().every((slot) => slot.units === 1)).toBe(true);
  });
});
