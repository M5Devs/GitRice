export type {
  ConfigIssue,
  ConfigOverrides,
  GitRiceConfig,
  GitRiceConfigInput,
  WidgetId,
} from './config.js';
export {
  applyOverrides,
  ConfigError,
  configSchema,
  loadConfig,
  parseConfig,
  widgetIds,
} from './config.js';
export type { StatusTone } from './format.js';
export {
  formatCompact,
  formatUptime,
  statusTone,
  truncate,
  withAlpha,
  xpLabel,
  xpLevel,
} from './format.js';
export { knownLanguages, languageColor } from './languages.js';
export { createMockProfile } from './mock.js';
export type { GitHubProviderOptions } from './providers/github.js';
export { GitHubProvider } from './providers/github.js';
export type {
  FetchLike,
  FetchProfileOptions,
  GitDataProvider,
  ProviderOptions,
} from './providers/types.js';
export { ProviderError } from './providers/types.js';
export type { RenderedSvg, RenderOptions } from './render/engine.js';
export { renderSvg, svgToDataUri } from './render/engine.js';
export type { BundledFont, BundledFontFile, FontWeight } from './render/fonts.js';
export {
  bundledFontFiles,
  clearFontCache,
  fontFilePath,
  loadBundledFonts,
} from './render/fonts.js';
export type {
  RenderedWidget,
  RenderWidgetOptions,
  WidgetBlueprint,
} from './render/widgets.js';
export {
  buildWidgetElement,
  renderWidget,
  renderWidgets,
  widgetFileNames,
} from './render/widgets.js';
export type {
  GitPlatform,
  GitProfileData,
  LanguageStat,
  RepoLanguage,
  RepositorySummary,
  UserProfile,
  UserStats,
} from './types.js';
export type {
  DotProps,
  MetricProps,
  NeofetchCardProps,
  RepoShowcaseProps,
  RepoSlot,
  SparkbarsProps,
  WaybarHeaderProps,
} from './widgets/index.js';
export {
  Dot,
  fontStack,
  layoutRepoRows,
  Metric,
  NeofetchCard,
  neofetchHeight,
  neofetchLayout,
  px,
  RepoShowcase,
  Sparkbars,
  showcaseHeight,
  showcaseLayout,
  WaybarHeader,
  WIDGET_WIDTH,
  waybarSize,
} from './widgets/index.js';
