#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import {
  applyOverrides,
  ConfigError,
  type GitDataProvider,
  GitHubProvider,
  type GitRiceConfig,
  loadConfig,
  ProviderError,
  type RenderedWidget,
  renderWidgets,
} from '@gitrice/core';

export const VERSION = '0.1.0';

export const cliUsage = `GitRice ${VERSION} — rice your Git profile with pure SVG widgets

Usage:
  gitrice [options]

Options:
  -c, --config <path>    Config file to read (default: .gitricerc.toml)
  -o, --output <dir>     Output directory (default: from config, dist-rice)
      --theme <name>     Override the theme (catppuccin-mocha, catppuccin-latte,
                         tokyo-night, gruvbox-dark, nord)
      --username <name>  Override the Git username
      --status <text>    Override the status pill (e.g. "Grinding")
  -h, --help             Show this help
  -v, --version          Print the version

Environment:
  GITHUB_TOKEN           Token used for the GitHub GraphQL API

Files written:
  waybar.svg, neofetch.svg, repos.svg, manifest.json
`;

export interface CliOptions {
  config: string;
  output?: string;
  theme?: string;
  username?: string;
  status?: string;
  help: boolean;
  version: boolean;
}

export class CliError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CliError';
  }
}

export function parseCliArgs(argv: readonly string[]): CliOptions {
  try {
    const { values } = parseArgs({
      args: [...argv],
      allowPositionals: false,
      strict: true,
      options: {
        config: { type: 'string', short: 'c', default: '.gitricerc.toml' },
        output: { type: 'string', short: 'o' },
        theme: { type: 'string' },
        username: { type: 'string' },
        status: { type: 'string' },
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', short: 'v', default: false },
      },
    });

    const options: CliOptions = {
      config: values.config,
      help: values.help,
      version: values.version,
    };
    if (values.output !== undefined) options.output = values.output;
    if (values.theme !== undefined) options.theme = values.theme;
    if (values.username !== undefined) options.username = values.username;
    if (values.status !== undefined) options.status = values.status;
    return options;
  } catch (error) {
    throw new CliError(error instanceof Error ? error.message : String(error));
  }
}

export interface Manifest {
  version: string;
  username: string;
  theme: string;
  generatedAt: string;
  widgets: Array<{ id: string; file: string; width: number; height: number; bytes: number }>;
}

export interface RunResult {
  config: GitRiceConfig;
  widgets: RenderedWidget[];
  outputDir: string;
  manifest: Manifest;
}

export interface RunCliOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  /** Injected in tests; defaults to the GitHub GraphQL provider. */
  provider?: GitDataProvider;
  now?: Date;
  log?: (message: string) => void;
}

export async function runCli(
  argv: readonly string[],
  options: RunCliOptions = {},
): Promise<RunResult> {
  const cwd = options.cwd ?? process.cwd();
  const env = options.env ?? process.env;
  const log = options.log ?? ((message: string) => console.log(message));
  const now = options.now ?? new Date();

  const cli = parseCliArgs(argv);
  const loaded = loadConfig(resolve(cwd, cli.config));
  const config = applyOverrides(loaded, {
    username: cli.username,
    theme: cli.theme,
    status: cli.status,
    outputDir: cli.output,
  });

  const token = env.GITHUB_TOKEN;
  const provider = options.provider ?? new GitHubProvider(token ? { token } : {});
  const data = await provider.fetchProfile(config.username, {
    repoLimit: Math.max(config.repos.limit, 6),
    activityWeeks: 8,
  });

  const widgets = await renderWidgets(data, config, { now });
  const outputDir = resolve(cwd, config.outputDir);
  mkdirSync(outputDir, { recursive: true });

  for (const widget of widgets) {
    writeFileSync(resolve(outputDir, widget.fileName), widget.svg, 'utf8');
  }

  const manifest: Manifest = {
    version: VERSION,
    username: config.username,
    theme: config.theme,
    generatedAt: now.toISOString(),
    widgets: widgets.map((widget) => ({
      id: widget.id,
      file: widget.fileName,
      width: widget.width,
      height: widget.height,
      bytes: Buffer.byteLength(widget.svg, 'utf8'),
    })),
  };
  writeFileSync(
    resolve(outputDir, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );

  log(`gitrice ${VERSION} · ${config.username} · ${config.theme}`);
  for (const widget of widgets) {
    log(
      `  ✓ ${widget.fileName}  ${widget.width}×${widget.height}  ${Buffer.byteLength(widget.svg, 'utf8')} bytes`,
    );
  }
  log(`  → ${outputDir}`);

  return { config, widgets, outputDir, manifest };
}

export async function main(argv: readonly string[] = process.argv.slice(2)): Promise<number> {
  let cli: CliOptions;
  try {
    cli = parseCliArgs(argv);
  } catch (error) {
    console.error(`gitrice: ${error instanceof Error ? error.message : String(error)}`);
    console.error('Run `gitrice --help` for usage.');
    return 1;
  }

  if (cli.help) {
    console.log(cliUsage);
    return 0;
  }
  if (cli.version) {
    console.log(VERSION);
    return 0;
  }

  try {
    await runCli(argv);
    return 0;
  } catch (error) {
    if (
      error instanceof ConfigError ||
      error instanceof ProviderError ||
      error instanceof CliError
    ) {
      console.error(`gitrice: ${error.message}`);
      return 1;
    }
    throw error;
  }
}

const entrypoint = process.argv[1];
const isDirectRun =
  entrypoint !== undefined && import.meta.url === pathToFileURL(resolve(entrypoint)).href;

if (isDirectRun) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
}
