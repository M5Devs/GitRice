import { getTheme, legibleAccent, listThemes, themeNames } from '@gitrice/themes';
import { describe, expect, it } from 'vitest';
import {
  ALL_SENTINELS,
  ANIM_SENTINEL,
  buildWidgetElement,
  createMockProfile,
  layoutRepoRows,
  neofetchFacts,
  neofetchGrid,
  neofetchHeight,
  neofetchLanguages,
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

describe('animations', () => {
  it('injects a reduced-motion-aware stylesheet by default', async () => {
    expect(CONFIG.animate).toBe(true);
    const widget = await renderWidget('neofetch', data, CONFIG, { now: NOW });

    expect(widget.svg).toContain('<style>');
    expect(widget.svg).toContain('@keyframes gitrice-xp');
    expect(widget.svg).toContain('prefers-reduced-motion');
    expect(widget.svg).toContain('class="gitrice-xp"');
    expect(widget.svg).toContain('animation-delay:');
    expect(widget.svg).not.toContain(ANIM_SENTINEL);
  });

  it('animates the waybar dot and the repo sparklines', async () => {
    const waybar = await renderWidget('waybar', data, CONFIG, { now: NOW });
    expect(waybar.svg).toContain('@keyframes gitrice-pulse');
    expect(waybar.svg).toContain('class="gitrice-dot"');

    const repos = await renderWidget('repos', data, CONFIG, { now: NOW });
    expect(repos.svg).toContain('@keyframes gitrice-grow');
    expect(repos.svg).toContain('class="gitrice-spark"');
    expect(repos.svg).not.toContain(ANIM_SENTINEL);
  });

  it('paints exactly as many sentinels as the plan replaces', async () => {
    for (const id of widgetIds) {
      const blueprint = buildWidgetElement(id, data, CONFIG, { now: NOW });
      const plain = await renderSvg(blueprint.element, {
        width: blueprint.width,
        height: blueprint.height,
        embedFont: false,
      });
      const painted = plain.svg.split(ANIM_SENTINEL).length - 1;
      expect(blueprint.animation).toBeDefined();
      expect(painted).toBe(blueprint.animation?.paints.length);
    }
  });

  it('never depends on the animation to reach the visible state', async () => {
    // A stalled or unsupported animation must fall back to the natural, fully
    // visible bar: `backwards` fill plus a `from`-only keyframe guarantees it.
    const neofetch = await renderWidget('neofetch', data, CONFIG, { now: NOW });
    expect(neofetch.svg).toContain('cubic-bezier(.22,.61,.36,1) backwards');
    expect(neofetch.svg).not.toContain('@keyframes gitrice-xp{from{transform:scaleX(0)}to');

    const repos = await renderWidget('repos', data, CONFIG, { now: NOW });
    expect(repos.svg).toContain('cubic-bezier(.22,.61,.36,1) backwards');
    expect(repos.svg).not.toContain('@keyframes gitrice-grow{from{transform:scaleY(0)}to');
  });

  it('omits styles, keyframes, defs and sentinels when animate = false', async () => {
    const still = parseConfig('username = "M5Devs"\nanimate = false\n');
    expect(still.animate).toBe(false);

    for (const id of widgetIds) {
      const widget = await renderWidget(id, data, still, { now: NOW });
      expect(widget.svg).not.toContain('<style>');
      expect(widget.svg).not.toContain('@keyframes');
      // Satori emits its own gradient <pattern>; only ours must be absent.
      expect(widget.svg).not.toContain('id="gitrice-dots"');
      expect(widget.svg).not.toContain('id="gitrice-glow"');
      expect(widget.svg).not.toContain('id="gitrice-sweep"');
      expect(widget.svg).not.toContain('id="gitrice-shimmer"');
      expect(widget.svg).not.toContain('<animate ');
      for (const sentinel of ALL_SENTINELS) expect(widget.svg).not.toContain(sentinel);
    }
  });
});

describe('svg decorations', () => {
  it('tiles a dot-matrix pattern into the card backgrounds', async () => {
    for (const id of ['neofetch', 'repos'] as const) {
      const widget = await renderWidget(id, data, CONFIG, { now: NOW });
      expect(widget.svg).toContain('<pattern id="gitrice-dots" width="14" height="14"');
      expect(widget.svg).toContain('fill="url(#gitrice-dots)"');
    }
  });

  it('wraps the featured card in a glowing gradient border', async () => {
    const featured = parseConfig('username = "M5Devs"\n[repos]\nlimit = 5\nfeatured = true\n');
    const widget = await renderWidget('repos', data, featured, { now: NOW });

    expect(widget.svg).toContain('<linearGradient id="gitrice-sweep"');
    expect(widget.svg).toContain('<filter id="gitrice-glow"');
    expect(widget.svg).toContain('<feGaussianBlur');
    expect(widget.svg).toContain('stroke="url(#gitrice-sweep)"');
    expect(widget.svg).toContain('filter="url(#gitrice-glow)"');
    expect(widget.svg).toContain('id="gitrice-featured"');
  });

  it('only animates the border sweep when motion is allowed', async () => {
    const widget = await renderWidget('repos', data, CONFIG, { now: NOW });
    // `stroke-dasharray` lives inside the reduced-motion media query, so a
    // reduced-motion viewer gets a solid gradient border, never a frozen dash.
    expect(widget.svg).toContain(
      '@media (prefers-reduced-motion: no-preference){@keyframes gitrice-orbit',
    );
    expect(widget.svg).toContain('stroke-dasharray:120 420');
  });

  it('sweeps a shimmer across the language meters', async () => {
    const widget = await renderWidget('neofetch', data, CONFIG, { now: NOW });
    expect(widget.svg).toContain('<linearGradient id="gitrice-shimmer"');
    expect(widget.svg).toContain('fill="url(#gitrice-shimmer)" class="gitrice-sheen"');
    expect(widget.svg).toContain('@keyframes gitrice-sheen');
    // The overlay rests off-canvas, so a stalled animation shows nothing and
    // Satori never needs to wrap it in an opacity group.
    expect(widget.svg).toContain('translateX(900px)');
    expect(widget.svg).not.toContain('<g opacity="0">');
  });
});

describe('interactive smil', () => {
  it('makes the workspace chips click-reactive without any JavaScript', async () => {
    const widget = await renderWidget('waybar', data, CONFIG, { now: NOW });
    expect(widget.svg).toContain('<animate attributeName="opacity" values="1;0.35;1"');
    expect(widget.svg).toContain('begin="click"');
    expect(widget.svg).toContain('id="gitrice-ws-0"');
    expect(widget.svg).not.toContain('<script');
  });

  it('drops the click triggers when workspaces are hidden', async () => {
    const bare = parseConfig('username = "M5Devs"\n[waybar]\nshowWorkspaces = false\n');
    const widget = await renderWidget('waybar', data, bare, { now: NOW });
    expect(widget.svg).not.toContain('begin="click"');
  });
});

describe('all languages', () => {
  const many = createMockProfile({
    languages: [
      { name: 'C', bytes: 500_000, percent: 50, color: '#555555' },
      { name: 'C++', bytes: 200_000, percent: 20, color: '#f34b7d' },
      { name: 'Python', bytes: 100_000, percent: 10, color: '#3572A5' },
      { name: 'Rust', bytes: 60_000, percent: 6, color: '#dea584' },
      { name: 'Go', bytes: 50_000, percent: 5, color: '#00ADD8' },
      { name: 'Zig', bytes: 40_000, percent: 4, color: '#ec915c' },
      { name: 'Lua', bytes: 30_000, percent: 3, color: '#000080' },
      { name: 'Shell', bytes: 20_000, percent: 2, color: '#89e051' },
      { name: 'HTML', bytes: 10_000, percent: 1, color: '#e34c26' },
      { name: 'CSS', bytes: 5_000, percent: 0.5, color: '#563d7c' },
      { name: 'Nix', bytes: 4_000, percent: 0.4, color: '#7e7eff' },
      { name: 'Haxe', bytes: 3_000, percent: 0.3, color: '#df7900' },
    ],
  });

  it('keeps every language when maxLanguages is 0 or "all"', () => {
    const theme = getTheme('catppuccin-mocha');
    expect(neofetchLanguages(many.languages, theme, 0)).toHaveLength(12);
    expect(neofetchLanguages(many.languages, theme, 3)).toHaveLength(3);
    expect(neofetchLanguages(many.languages, theme, 99)).toHaveLength(12);
  });

  it('splits long lists into two columns instead of growing a poster', () => {
    expect(neofetchGrid(4).columns).toBe(1);
    expect(neofetchGrid(8).columns).toBe(1);
    expect(neofetchGrid(9).columns).toBe(2);
    expect(neofetchGrid(16)).toMatchObject({ columns: 2, rows: 8 });

    // Two columns must halve the height a single column would need.
    const twoColumns = neofetchHeight(16, 6);
    const singleColumn = neofetchHeight(8, 6);
    expect(twoColumns).toBeLessThan(singleColumn + 80);
  });

  it('lifts unreadable language colours before drawing them', async () => {
    const all = parseConfig('username = "M5Devs"\n[neofetch]\nmaxLanguages = "all"\n');
    const widget = await renderWidget('neofetch', many, all, { now: NOW });

    // C's raw #555555 must never reach the canvas; the lifted tone must.
    expect(widget.svg).not.toContain('fill="#555555"');
    const lifted = neofetchLanguages(many.languages, getTheme('catppuccin-mocha'), 0)[0]?.color;
    expect(lifted).toBeDefined();
    expect(widget.svg).toContain(lifted as string);
  });

  it('renders the full list without clipping', async () => {
    const all = parseConfig('username = "M5Devs"\n[neofetch]\nmaxLanguages = 0\n');
    const facts = neofetchFacts(many, { now: NOW });
    const blueprint = buildWidgetElement('neofetch', many, all, { now: NOW });
    expect(blueprint.height).toBe(neofetchHeight(12, facts.length));
    expect(blueprint.height).toBeLessThan(500);
  });
});

describe('real avatar', () => {
  const AVATAR =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8Dwn4GBgYGJgYGBgQEAHAAD/2H1dQAAAABJRU5ErkJggg==';

  const withAvatar = createMockProfile({
    profile: {
      ...data.profile,
      avatarUrl: 'https://avatars.githubusercontent.com/u/1',
      avatarDataUri: AVATAR,
    },
  });

  it('renders the provider avatar as an embedded <image>', async () => {
    const widget = await renderWidget('neofetch', withAvatar, CONFIG, { now: NOW });
    expect(widget.svg).toContain('<image');
    expect(widget.svg).toContain(`href="${AVATAR}"`);
    // Rounded corners and a theme border come from the clip path and stroke.
    expect(widget.svg).toMatch(/<image[^>]*clip-path=/);
  });

  it('keeps the geometric tile when no avatar is available', async () => {
    const widget = await renderWidget('neofetch', data, CONFIG, { now: NOW });
    expect(widget.svg).not.toContain('<image');
  });
});

describe('organizations', () => {
  const org = createMockProfile({
    profile: {
      ...data.profile,
      kind: 'organization',
      name: 'M5 Devs',
      bio: 'Open-source ROM tooling',
      followers: 7,
      company: null,
      websiteUrl: null,
    },
  });

  async function text(id: 'waybar' | 'neofetch', profileData = org): Promise<string> {
    const blueprint = buildWidgetElement(id, profileData, CONFIG, { now: NOW });
    const rendered = await renderSvg(blueprint.element, {
      width: blueprint.width,
      height: blueprint.height,
      embedFont: false,
    });
    return rendered.svg;
  }

  it('labels the audience as members', async () => {
    const svg = await text('neofetch');
    expect(svg).toContain('members');
    expect(svg).not.toContain('followers');
  });

  it('shows repositories instead of commits in the waybar', async () => {
    const svg = await text('waybar');
    expect(svg).toContain('repos');
    expect(svg).not.toContain('commits');
  });

  it('keeps the user layout for user accounts', async () => {
    const svg = await text('waybar', data);
    expect(svg).toContain('commits');
    expect(svg).not.toContain('repos');
  });
});

describe('real data only', () => {
  async function text(config = CONFIG, profileData = data): Promise<string> {
    const blueprint = buildWidgetElement('neofetch', profileData, config, { now: NOW });
    const rendered = await renderSvg(blueprint.element, {
      width: blueprint.width,
      height: blueprint.height,
      embedFont: false,
    });
    return rendered.svg;
  }

  it('omits the shell row unless it is configured', async () => {
    expect(neofetchFacts(data, { now: NOW }).some(([key]) => key === 'shell')).toBe(false);
    expect(await text()).not.toContain('>zsh<');

    const withShell = parseConfig('username = "M5Devs"\n[neofetch]\nshell = "zsh 5.9"\n');
    expect(neofetchFacts(data, { shell: 'zsh 5.9', now: NOW })).toContainEqual([
      'shell',
      'zsh 5.9',
    ]);

    const svg = await text(withShell);
    expect(svg).toContain('>zsh<');
    expect(svg).toContain('>shell<');
  });

  it('never invents a host, location or bio', async () => {
    const bare = createMockProfile({
      profile: {
        ...data.profile,
        websiteUrl: null,
        bio: null,
        location: null,
        company: null,
      },
    });
    const svg = await text(CONFIG, bare);

    expect(svg).not.toContain('somewhere on the grid');
    expect(svg).not.toContain('too busy ricing');
    expect(svg).not.toContain('host');
  });

  it('renders the website host when the profile has one', async () => {
    const svg = await text();
    expect(svg).toContain('m5devs.dev');
    expect(svg).toContain('web');
  });

  it('labels the OS row from the platform, never a hardcoded string', () => {
    expect(neofetchFacts(data, { now: NOW })[0]).toEqual(['os', 'GitHub']);
    expect(neofetchFacts(createMockProfile({ platform: 'gitlab' }), { now: NOW })[0]).toEqual([
      'os',
      'GitLab',
    ]);
    expect(neofetchFacts(createMockProfile({ platform: 'codeberg' }), { now: NOW })[0]).toEqual([
      'os',
      'Codeberg',
    ]);
  });

  it('lifts unreadable repository language dots too', async () => {
    const theme = getTheme('catppuccin-mocha');
    const dull = createMockProfile({
      repositories: [
        {
          name: 'c-repo',
          description: 'Written in C',
          url: 'https://github.com/M5Devs/c-repo',
          stars: 1,
          forks: 0,
          language: { name: 'C', color: '#555555' },
          isPinned: false,
          activity: [0, 1, 0],
        },
      ],
    });
    const widget = await renderWidget('repos', dull, CONFIG, { now: NOW, theme });

    expect(widget.svg).not.toContain('fill="#555555"');
    expect(widget.svg).toContain(legibleAccent(theme, '#555555'));
  });

  it('keeps the card height stable for the longest fact list', () => {
    // Eight rows (os, web, uptime, shell, repos, stars, audience, company) still
    // fit the 372px card; extra rows are capped rather than clipped.
    expect(neofetchHeight(4, 8)).toBe(372);
    expect(neofetchHeight(4, 12)).toBe(neofetchHeight(4, 8));
    expect(neofetchHeight(5, 8)).toBe(380);
  });
});
