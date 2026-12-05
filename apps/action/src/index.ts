import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ConfigError, ProviderError } from '@gitrice/core';
import { CliError, runCli } from './cli.js';

/** Writes a GitHub Actions output using the modern GITHUB_OUTPUT file protocol. */
export function setOutput(name: string, value: string, env: NodeJS.ProcessEnv = process.env): void {
  const file = env.GITHUB_OUTPUT;
  if (!file) return;
  appendFileSync(file, `${name}=${value}\n`, 'utf8');
}

export function buildActionArgs(env: NodeJS.ProcessEnv = process.env): string[] {
  const args: string[] = [];
  const mapping: ReadonlyArray<[string, string]> = [
    ['INPUT_CONFIG', '--config'],
    ['INPUT_OUTPUT', '--output'],
    ['INPUT_THEME', '--theme'],
    ['INPUT_USERNAME', '--username'],
    ['INPUT_STATUS', '--status'],
  ];
  for (const [input, flag] of mapping) {
    const value = env[input];
    if (value !== undefined && value.trim() !== '') {
      args.push(flag, value.trim());
    }
  }
  return args;
}

export async function runAction(env: NodeJS.ProcessEnv = process.env): Promise<number> {
  try {
    const result = await runCli(buildActionArgs(env), { env });
    setOutput('output-dir', result.outputDir, env);
    for (const widget of result.widgets) {
      setOutput(`${widget.id}-svg`, resolve(result.outputDir, widget.fileName), env);
    }
    console.log(
      `::notice::GitRice rendered ${result.widgets.length} widgets into ${result.outputDir}`,
    );
    return 0;
  } catch (error) {
    const known =
      error instanceof ConfigError || error instanceof ProviderError || error instanceof CliError;
    const message = error instanceof Error ? error.message : String(error);
    console.log(
      `::error::${known ? message : `unexpected failure: ${message}`}`.replace(/\n/g, '%0A'),
    );
    return 1;
  }
}

const entrypoint = process.argv[1];
const isDirectRun =
  entrypoint !== undefined && import.meta.url === pathToFileURL(resolve(entrypoint)).href;

if (isDirectRun) {
  runAction()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error: unknown) => {
      console.log(`::error::${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    });
}
