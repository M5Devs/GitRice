import type { ReactElement } from 'react';
import satori from 'satori';
import type { AnimationPlan } from './animate.js';
import { applyAnimation } from './animate.js';
import type { BundledFont } from './fonts.js';
import { loadBundledFonts } from './fonts.js';

export interface RenderOptions {
  width: number;
  height: number;
  /** Defaults to the bundled JetBrains Mono + icon fallback. */
  fonts?: BundledFont[];
  /**
   * Converts glyphs to vector outlines so the SVG is self-contained: GitHub and
   * other viewers do not have JetBrains Mono installed. Defaults to true.
   */
  embedFont?: boolean;
  /** Post-processes sentinel fills and injects the widget stylesheet. */
  animation?: AnimationPlan;
  debug?: boolean;
}

export interface RenderedSvg {
  svg: string;
  width: number;
  height: number;
}

/** Renders a Satori element tree into a standalone `<svg>` string. */
export async function renderSvg(
  element: ReactElement,
  options: RenderOptions,
): Promise<RenderedSvg> {
  const { width, height } = options;
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    throw new Error(`Invalid SVG dimensions: ${width}x${height}`);
  }

  const rendered = await satori(element, {
    width,
    height,
    fonts: options.fonts ?? loadBundledFonts(),
    embedFont: options.embedFont ?? true,
    debug: options.debug ?? false,
  });

  if (!rendered.startsWith('<svg')) {
    throw new Error('Satori did not return an SVG document');
  }

  const svg = options.animation ? applyAnimation(rendered, options.animation) : rendered;
  return { svg, width, height };
}

/** Wraps an SVG string into a data URI, handy for `<img src>` embeds. */
export function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
