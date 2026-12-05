import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConfigError, createMockProfile, type GitDataProvider, ProviderError } from '@gitrice/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CliError, cliUsage, parseCliArgs, runCli, VERSION } from '../src/cli.js';
import { buildActionArgs, runAction, setOutput } from '../src/index.js';

const CONFIG = `
username = "M5Devs"
theme = "catppuccin-mocha"
status = "Grinding"
outputDir = "dist-rice"
widgets = ["waybar", "neofetch", "repos"]

[repos]
limit = 5
`;

const fakeProvider: GitDataProvider = {
  platform: 'github',
  fetchProfile: async () => createMockProfile(),
};

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), 'gitrice-cli-'));
}

describe('parseCliArgs', () => {
  it('uses defaults', () => {
    expect(parseCliArgs([])).toEqual({
      config: '.gitricerc.toml',
      help: false,
      version: false,
    });
  });

  it('parses overrides and short flags', () => {
    const options = parseCliArgs([
      '-c',
      'rice.toml',
      '-o',
      'out',
      '--theme',
      'nord',
      '--username',
      'octocat',
      '--status',
      'Chilling',
    ]);
    expect(options).toEqual({
      config: 'rice.toml',
      output: 'out',
      theme: 'nord',
      username: 'octocat',
      status: 'Chilling',
      help: false,
      version: false,
    });
  });

  it('parses help and version flags', () => {
    expect(parseCliArgs(['--help']).help).toBe(true);
    expect(parseCliArgs(['-v']).version).toBe(true);
  });

  it('rejects unknown flags', () => {
    expect(() => parseCliArgs(['--turbo'])).toThrow(CliError);
    expect(() => parseCliArgs(['--turbo'])).toThrow(/turbo/);
  });

  it('exposes usage and version text', () => {
    expect(cliUsage).toContain('GitRice');
    expect(cliUsage).toContain('--config');
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

describe('runCli', () => {
  let dir: string;

  beforeEach(() => {
    dir = tempDir();
    writeFileSync(join(dir, '.gitricerc.toml'), CONFIG, 'utf8');
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes every widget plus a manifest', async () => {
    const logs: string[] = [];
    const result = await runCli([], {
      cwd: dir,
      provider: fakeProvider,
      now: new Date('2025-01-01T00:00:00.000Z'),
      log: (message) => logs.push(message),
    });

    expect(result.widgets).toHaveLength(3);
    expect(result.outputDir).toBe(join(dir, 'dist-rice'));
    for (const file of ['waybar.svg', 'neofetch.svg', 'repos.svg', 'manifest.json']) {
      expect(existsSync(join(result.outputDir, file)), file).toBe(true);
    }

    for (const file of ['waybar.svg', 'neofetch.svg', 'repos.svg']) {
      const svg = readFileSync(join(result.outputDir, file), 'utf8');
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).toContain('</svg>');
    }

    const manifest = JSON.parse(readFileSync(join(result.outputDir, 'manifest.json'), 'utf8')) as {
      username: string;
      theme: string;
      widgets: Array<{ id: string; file: string; width: number; height: number; bytes: number }>;
    };
    expect(manifest.username).toBe('M5Devs');
    expect(manifest.theme).toBe('catppuccin-mocha');
    expect(manifest.widgets.map((widget) => widget.id)).toEqual(['waybar', 'neofetch', 'repos']);
    expect(manifest.widgets[0]?.bytes).toBeGreaterThan(0);
    expect(logs.join('\n')).toContain('waybar.svg');
  });

  it('applies CLI overrides', async () => {
    const result = await runCli(['--output', 'custom', '--theme', 'nord', '--status', 'Chilling'], {
      cwd: dir,
      provider: fakeProvider,
    });

    expect(result.config.theme).toBe('nord');
    expect(result.config.status).toBe('Chilling');
    expect(result.outputDir).toBe(join(dir, 'custom'));
    const waybar = readFileSync(join(result.outputDir, 'waybar.svg'), 'utf8');
    expect(waybar).toContain('#2e3440');
  });

  it('only writes the widgets enabled in the config', async () => {
    writeFileSync(
      join(dir, '.gitricerc.toml'),
      'username = "M5Devs"\nwidgets = ["waybar"]\n',
      'utf8',
    );
    const result = await runCli([], { cwd: dir, provider: fakeProvider });
    expect(result.widgets.map((widget) => widget.fileName)).toEqual(['waybar.svg']);
    expect(existsSync(join(result.outputDir, 'repos.svg'))).toBe(false);
  });

  it('fails with a helpful message when the config is missing', async () => {
    await expect(
      runCli(['--config', 'nope.toml'], { cwd: dir, provider: fakeProvider }),
    ).rejects.toThrow(ConfigError);
    await expect(
      runCli(['--config', 'nope.toml'], { cwd: dir, provider: fakeProvider }),
    ).rejects.toThrow(/Config file not found/);
  });

  it('propagates provider failures', async () => {
    const failing: GitDataProvider = {
      platform: 'github',
      fetchProfile: async () => {
        throw new ProviderError('github', 'boom', 500);
      },
    };
    await expect(runCli([], { cwd: dir, provider: failing })).rejects.toThrow(/boom/);
  });

  it('requires a token when no provider is injected', async () => {
    await expect(runCli([], { cwd: dir, env: {} })).rejects.toThrow(/Missing GitHub token/);
  });
});

describe('GitHub Action glue', () => {
  let dir: string;

  beforeEach(() => {
    dir = tempDir();
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('maps action inputs onto CLI flags', () => {
    expect(
      buildActionArgs({
        INPUT_CONFIG: ' .gitricerc.toml ',
        INPUT_OUTPUT: 'dist-rice',
        INPUT_THEME: '',
        INPUT_USERNAME: 'M5Devs',
        INPUT_STATUS: 'Grinding',
      }),
    ).toEqual([
      '--config',
      '.gitricerc.toml',
      '--output',
      'dist-rice',
      '--username',
      'M5Devs',
      '--status',
      'Grinding',
    ]);
  });

  it('ignores empty inputs', () => {
    expect(buildActionArgs({})).toEqual([]);
    expect(buildActionArgs({ INPUT_THEME: '   ' })).toEqual([]);
  });

  it('writes outputs through the GITHUB_OUTPUT protocol', () => {
    const outputFile = join(dir, 'outputs.txt');
    setOutput('output-dir', '/tmp/dist-rice', { GITHUB_OUTPUT: outputFile });
    setOutput('waybar-svg', '/tmp/dist-rice/waybar.svg', { GITHUB_OUTPUT: outputFile });

    const content = readFileSync(outputFile, 'utf8');
    expect(content).toContain('output-dir=/tmp/dist-rice');
    expect(content).toContain('waybar-svg=/tmp/dist-rice/waybar.svg');
  });

  it('is a no-op without GITHUB_OUTPUT', () => {
    expect(() => setOutput('output-dir', '/tmp/x', {})).not.toThrow();
  });

  it('reports failures as workflow errors', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const code = await runAction({ INPUT_CONFIG: join(dir, 'missing.toml') });
    expect(code).toBe(1);
    expect(log.mock.calls.flat().join('\n')).toContain('::error::');
    log.mockRestore();
  });
});
