import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  applyOverrides,
  ConfigError,
  configSchema,
  loadConfig,
  parseConfig,
  widgetIds,
} from '../src/index.js';

const MINIMAL = 'username = "M5Devs"\n';

const FULL = `
username = "M5Devs"
theme = "nord"
status = "Chilling"
outputDir = "custom-out"
widgets = ["waybar", "repos"]

[waybar]
showWorkspaces = false
workspaces = 5

[neofetch]
showXp = false
maxLanguages = 6

[repos]
limit = 3
columns = 2
featured = false
`;

describe('parseConfig', () => {
  it('applies sensible defaults for a minimal config', () => {
    const config = parseConfig(MINIMAL);
    expect(config).toMatchObject({
      username: 'M5Devs',
      platform: 'github',
      theme: 'catppuccin-mocha',
      status: 'Grinding',
      outputDir: 'dist-rice',
      animate: true,
      widgets: [...widgetIds],
      waybar: { showWorkspaces: true, workspaces: 3 },
      neofetch: { showXp: true, maxLanguages: 4 },
      repos: { limit: 5, columns: 3, featured: true },
    });
  });

  it('parses every option', () => {
    const config = parseConfig(FULL);
    expect(config.theme).toBe('nord');
    expect(config.status).toBe('Chilling');
    expect(config.outputDir).toBe('custom-out');
    expect(config.widgets).toEqual(['waybar', 'repos']);
    expect(config.waybar.workspaces).toBe(5);
    expect(config.waybar.showWorkspaces).toBe(false);
    expect(config.neofetch.maxLanguages).toBe(6);
    expect(config.neofetch.showXp).toBe(false);
    expect(config.neofetch.shell).toBeUndefined();
    expect(config.repos).toEqual({ limit: 3, columns: 2, featured: false });
  });

  it('accepts an animation toggle and an optional shell line', () => {
    const config = parseConfig(`${MINIMAL}animate = false\n\n[neofetch]\nshell = "  zsh 5.9  "\n`);
    expect(config.animate).toBe(false);
    expect(config.neofetch.shell).toBe('zsh 5.9');
  });

  it('rejects an empty shell string', () => {
    expect(() => parseConfig(`${MINIMAL}\n[neofetch]\nshell = "   "\n`)).toThrow(ConfigError);
  });

  it('trims the status pill', () => {
    expect(parseConfig('username = "M5Devs"\nstatus = "  Grinding  "\n').status).toBe('Grinding');
  });

  it('rejects invalid TOML with the origin in the message', () => {
    expect(() => parseConfig('username = ', 'rice.toml')).toThrow(ConfigError);
    expect(() => parseConfig('username = ', 'rice.toml')).toThrow(/Invalid TOML in rice.toml/);
  });

  it('reports the offending field for schema errors', () => {
    expect(() => parseConfig('theme = "dracula"\n')).toThrow(/username/);
    try {
      parseConfig('username = "M5Devs"\ntheme = "dracula"\n');
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      const configError = error as ConfigError;
      expect(configError.issues).toEqual([expect.objectContaining({ path: 'theme' })]);
      expect(configError.message).toContain('catppuccin-mocha');
    }
  });

  it('rejects unknown keys so typos do not silently pass', () => {
    expect(() => parseConfig('username = "M5Devs"\nthemee = "nord"\n')).toThrow(/themee/);
  });

  it('rejects an empty widget list and unknown widgets', () => {
    expect(() => parseConfig('username = "M5Devs"\nwidgets = []\n')).toThrow(/widgets/);
    expect(() => parseConfig('username = "M5Devs"\nwidgets = ["sidebar"]\n')).toThrow(/widgets/);
  });

  it('rejects out-of-range numbers', () => {
    expect(() => parseConfig('username = "M5Devs"\n[repos]\nlimit = 0\n')).toThrow(/limit/);
    expect(() => parseConfig('username = "M5Devs"\n[repos]\ncolumns = 4\n')).toThrow(/columns/);
    expect(() => parseConfig('username = "M5Devs"\n[neofetch]\nmaxLanguages = 17\n')).toThrow(
      /maxLanguages/,
    );
  });

  it('accepts 0 or "all" to render every language', () => {
    expect(
      parseConfig('username = "M5Devs"\n[neofetch]\nmaxLanguages = 0\n').neofetch.maxLanguages,
    ).toBe(0);
    expect(
      parseConfig('username = "M5Devs"\n[neofetch]\nmaxLanguages = "all"\n').neofetch.maxLanguages,
    ).toBe(0);
    expect(parseConfig('username = "M5Devs"\n').neofetch.maxLanguages).toBe(4);
  });

  it('rejects invalid usernames', () => {
    expect(() => parseConfig('username = "-bad-"\n')).toThrow(/username/);
    expect(() => parseConfig('username = ""\n')).toThrow(/username/);
  });

  it('exposes a schema usable programmatically', () => {
    expect(configSchema.parse({ username: 'M5Devs' }).theme).toBe('catppuccin-mocha');
  });
});

describe('loadConfig', () => {
  const dirs: string[] = [];

  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  it('reads a config file from disk', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gitrice-config-'));
    dirs.push(dir);
    const path = join(dir, '.gitricerc.toml');
    writeFileSync(path, FULL, 'utf8');
    expect(loadConfig(path).theme).toBe('nord');
  });

  it('explains how to fix a missing config', () => {
    expect(() => loadConfig('/tmp/gitrice-does-not-exist.toml')).toThrow(/Config file not found/);
  });
});

describe('applyOverrides', () => {
  it('overrides selected fields and re-validates', () => {
    const base = parseConfig(MINIMAL);
    const merged = applyOverrides(base, { theme: 'tokyo-night', status: 'Building' });
    expect(merged.theme).toBe('tokyo-night');
    expect(merged.status).toBe('Building');
    expect(merged.username).toBe('M5Devs');
  });

  it('ignores undefined overrides', () => {
    const base = parseConfig(MINIMAL);
    expect(applyOverrides(base, {})).toEqual(base);
  });

  it('throws for invalid overrides', () => {
    const base = parseConfig(MINIMAL);
    expect(() => applyOverrides(base, { theme: 'solarized' })).toThrow(ConfigError);
    expect(() => applyOverrides(base, { username: 'not valid!' })).toThrow(/username/);
  });
});
