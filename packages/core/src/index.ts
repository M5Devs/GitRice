export type { AvatarOptions } from './avatar.js';
export {
  AVATAR_SIZE,
  avatarSourceUrl,
  embedAvatar,
  fetchAvatarDataUri,
  sniffImageType,
} from './avatar.js';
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
  platformLabel,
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
export type {
  AnimationPlan,
  PaintTarget,
  SmilTrigger,
  StrokeTarget,
} from './render/animate.js';
export {
  ALL_SENTINELS,
  ANIM_SENTINEL,
  applyAnimation,
  PATTERN_SENTINEL,
  REDUCED_MOTION,
  SHEEN_SENTINEL,
  STROKE_SENTINEL,
} from './render/animate.js';
export {
  DOTS_ID,
  dotsPattern,
  GLOW_ID,
  glowFilter,
  ORBIT_CSS,
  SHEEN_CSS,
  SHEEN_OFFSET,
  SHEEN_TRAVEL,
  SHIMMER_ID,
  SWEEP_ID,
  shimmerGradient,
  sweepGradient,
} from './render/defs.js';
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
  AccountKind,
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
  languageColumns,
  layoutRepoRows,
  MAX_LANGUAGES,
  Metric,
  NeofetchCard,
  neofetchAnimation,
  neofetchFacts,
  neofetchGrid,
  neofetchHeight,
  neofetchLanguages,
  neofetchLayout,
  neofetchRightWidth,
  px,
  RepoShowcase,
  Sparkbars,
  showcaseAnimation,
  showcaseHeight,
  showcaseLayout,
  sparkBars,
  WaybarHeader,
  WIDGET_WIDTH,
  waybarAnimation,
  waybarSize,
} from './widgets/index.js';
