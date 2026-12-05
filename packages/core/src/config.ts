import { readFileSync } from 'node:fs';
import { themeNames } from '@gitrice/themes';
import { parse as parseToml } from 'smol-toml';
import { z } from 'zod';

export const widgetIds = ['waybar', 'neofetch', 'repos'] as const;
export type WidgetId = (typeof widgetIds)[number];

/** GitHub's own login rules: alphanumerics and single hyphens, up to 39 chars. */
const usernamePattern = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

export const configSchema = z
  .object({
    username: z
      .string()
      .regex(usernamePattern, 'must be a valid Git username (letters, digits, single hyphens)'),
    platform: z.enum(['github']).default('github'),
    theme: z.enum(themeNames).default('catppuccin-mocha'),
    status: z.string().trim().min(1).max(24).default('Grinding'),
    outputDir: z.string().trim().min(1).default('dist-rice'),
    /** Subtle CSS animations, disabled automatically under reduced motion. */
    animate: z.boolean().default(true),
    widgets: z
      .array(z.enum(widgetIds))
      .min(1)
      .default([...widgetIds]),
    waybar: z
      .object({
        showWorkspaces: z.boolean().default(true),
        workspaces: z.number().int().min(1).max(9).default(3),
      })
      .default({}),
    neofetch: z
      .object({
        showXp: z.boolean().default(true),
        /** `0` or `"all"` renders every language the provider returned. */
        maxLanguages: z
          .union([z.literal('all'), z.number().int().min(0).max(16)])
          .transform((value) => (value === 'all' ? 0 : value))
          .default(4),
        /** Shell line, only shown when you set it — never invented. */
        shell: z.string().trim().min(1).max(32).optional(),
      })
      .default({}),
    repos: z
      .object({
        limit: z.number().int().min(1).max(9).default(5),
        columns: z.number().int().min(1).max(3).default(3),
        featured: z.boolean().default(true),
      })
      .default({}),
  })
  .strict();

export type GitRiceConfig = z.infer<typeof configSchema>;
export type GitRiceConfigInput = z.input<typeof configSchema>;

export interface ConfigIssue {
  path: string;
  message: string;
}

export class ConfigError extends Error {
  readonly issues: readonly ConfigIssue[];

  constructor(message: string, issues: readonly ConfigIssue[] = []) {
    super(issues.length > 0 ? `${message}\n${formatIssues(issues)}` : message);
    this.name = 'ConfigError';
    this.issues = issues;
  }
}

function formatIssues(issues: readonly ConfigIssue[]): string {
  return issues.map((issue) => `  - ${issue.path}: ${issue.message}`).join('\n');
}

function toIssues(error: z.ZodError): ConfigIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join('.') : '<root>',
    message: issue.message,
  }));
}

/** Parses and validates `.gitricerc.toml` source text. */
export function parseConfig(source: string, origin = '.gitricerc.toml'): GitRiceConfig {
  let raw: unknown;
  try {
    raw = parseToml(source);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ConfigError(`Invalid TOML in ${origin}: ${message}`);
  }

  const result = configSchema.safeParse(raw);
  if (!result.success) {
    throw new ConfigError(`Invalid GitRice config in ${origin}:`, toIssues(result.error));
  }
  return result.data;
}

/** Reads `.gitricerc.toml` from disk. */
export function loadConfig(path = '.gitricerc.toml'): GitRiceConfig {
  let source: string;
  try {
    source = readFileSync(path, 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      throw new ConfigError(
        `Config file not found at ${path}. Create a .gitricerc.toml or pass --config <path>.`,
      );
    }
    throw error;
  }
  return parseConfig(source, path);
}

export interface ConfigOverrides {
  username?: string | undefined;
  theme?: string | undefined;
  status?: string | undefined;
  outputDir?: string | undefined;
}

/** Re-validates a config with CLI overrides applied, so bad flags fail loudly. */
export function applyOverrides(config: GitRiceConfig, overrides: ConfigOverrides): GitRiceConfig {
  const merged: GitRiceConfigInput = { ...config };
  if (overrides.username !== undefined) merged.username = overrides.username;
  if (overrides.theme !== undefined) merged.theme = overrides.theme as GitRiceConfig['theme'];
  if (overrides.status !== undefined) merged.status = overrides.status;
  if (overrides.outputDir !== undefined) merged.outputDir = overrides.outputDir;

  const result = configSchema.safeParse(merged);
  if (!result.success) {
    throw new ConfigError('Invalid CLI overrides:', toIssues(result.error));
  }
  return result.data;
}
