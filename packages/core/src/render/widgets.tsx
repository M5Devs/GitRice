import { getTheme, type Theme } from '@gitrice/themes';
import type { ReactElement } from 'react';
import type { GitRiceConfig, WidgetId } from '../config.js';
import type { GitProfileData } from '../types.js';
import {
  layoutRepoRows,
  NeofetchCard,
  neofetchAnimation,
  neofetchFacts,
  neofetchHeight,
  neofetchLanguages,
  RepoShowcase,
  showcaseAnimation,
  showcaseHeight,
  WaybarHeader,
  WIDGET_WIDTH,
  waybarAnimation,
  waybarSize,
} from '../widgets/index.js';
import type { AnimationPlan } from './animate.js';
import { type RenderedSvg, renderSvg } from './engine.js';
import type { BundledFont } from './fonts.js';

export const widgetFileNames = {
  waybar: 'waybar.svg',
  neofetch: 'neofetch.svg',
  repos: 'repos.svg',
} as const satisfies Record<WidgetId, string>;

export interface RenderWidgetOptions {
  /** Overrides the config theme, e.g. for a theme gallery. */
  theme?: Theme;
  now?: Date;
  fonts?: BundledFont[];
}

export interface RenderedWidget extends RenderedSvg {
  id: WidgetId;
  fileName: string;
}

export interface WidgetBlueprint {
  element: ReactElement;
  width: number;
  height: number;
  animation?: AnimationPlan;
}

/** Builds the element tree and its exact canvas size without running Satori. */
export function buildWidgetElement(
  id: WidgetId,
  data: GitProfileData,
  config: GitRiceConfig,
  options: RenderWidgetOptions = {},
): WidgetBlueprint {
  const theme = options.theme ?? getTheme(config.theme);
  const now = options.now ?? new Date();
  const animate = config.animate;

  switch (id) {
    case 'waybar': {
      const element = (
        <WaybarHeader
          data={data}
          theme={theme}
          status={config.status}
          workspaces={config.waybar.workspaces}
          showWorkspaces={config.waybar.showWorkspaces}
          animate={animate}
          now={now}
        />
      );
      return {
        element,
        width: waybarSize.width,
        height: waybarSize.height,
        ...(animate
          ? {
              animation: waybarAnimation(theme, config.status, {
                workspaces: config.waybar.workspaces,
                showWorkspaces: config.waybar.showWorkspaces,
              }),
            }
          : {}),
      };
    }
    case 'neofetch': {
      // `0` means every language the provider returned; colours are lifted here
      // so the painted bars and the animation plan always agree.
      const languages = neofetchLanguages(data.languages, theme, config.neofetch.maxLanguages);
      const facts = neofetchFacts(data, { shell: config.neofetch.shell, now });
      const element = (
        <NeofetchCard
          data={data}
          theme={theme}
          showXp={config.neofetch.showXp}
          maxLanguages={config.neofetch.maxLanguages}
          animate={animate}
          now={now}
          {...(config.neofetch.shell ? { shell: config.neofetch.shell } : {})}
        />
      );
      return {
        element,
        width: WIDGET_WIDTH,
        height: neofetchHeight(languages.length, facts.length),
        ...(animate ? { animation: neofetchAnimation(languages, theme) } : {}),
      };
    }
    case 'repos': {
      const repos = data.repositories.slice(0, config.repos.limit);
      const rows = layoutRepoRows(repos, config.repos.featured, config.repos.columns);
      const element = (
        <RepoShowcase
          data={data}
          theme={theme}
          limit={config.repos.limit}
          featured={config.repos.featured}
          columns={config.repos.columns}
          animate={animate}
        />
      );
      return {
        element,
        width: WIDGET_WIDTH,
        height: showcaseHeight(rows.length),
        ...(animate
          ? {
              animation: showcaseAnimation(data, theme, {
                limit: config.repos.limit,
                featured: config.repos.featured,
                columns: config.repos.columns,
              }),
            }
          : {}),
      };
    }
  }
}

export async function renderWidget(
  id: WidgetId,
  data: GitProfileData,
  config: GitRiceConfig,
  options: RenderWidgetOptions = {},
): Promise<RenderedWidget> {
  const blueprint = buildWidgetElement(id, data, config, options);
  const rendered = await renderSvg(blueprint.element, {
    width: blueprint.width,
    height: blueprint.height,
    ...(options.fonts ? { fonts: options.fonts } : {}),
    ...(blueprint.animation ? { animation: blueprint.animation } : {}),
  });
  return { id, fileName: widgetFileNames[id], ...rendered };
}

/** Renders every widget enabled in the config, in config order. */
export async function renderWidgets(
  data: GitProfileData,
  config: GitRiceConfig,
  options: RenderWidgetOptions = {},
): Promise<RenderedWidget[]> {
  const widgets: RenderedWidget[] = [];
  for (const id of config.widgets) {
    widgets.push(await renderWidget(id, data, config, options));
  }
  return widgets;
}
