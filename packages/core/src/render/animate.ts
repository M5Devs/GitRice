/**
 * Satori drops `id`, `class` and `data-*`, so animated elements are painted
 * with a sentinel fill and rewritten afterwards: the sentinel is swapped for
 * the real colour plus the class the injected stylesheet animates.
 */
export const ANIM_SENTINEL = '#a1b2c3';

/** Only animate when the viewer has not asked for reduced motion. */
export const REDUCED_MOTION = '@media (prefers-reduced-motion: no-preference){';

export interface PaintTarget {
  /** Fill the sentinel is replaced with. */
  fill: string;
  /** Class that the injected CSS animates. */
  className: string;
  /** Delay in seconds, for staggered load animations. */
  delay?: number;
}

export interface AnimationPlan {
  css: string;
  /** Replaces sentinel fills in document order. */
  paints: PaintTarget[];
}

const SENTINEL_FILL = `fill="${ANIM_SENTINEL}"`;

/** Swaps sentinel fills for real ones and injects the stylesheet. */
export function applyAnimation(svg: string, plan: AnimationPlan): string {
  let index = 0;
  const painted = svg.replace(new RegExp(SENTINEL_FILL, 'g'), () => {
    const paint = plan.paints[index];
    index += 1;
    if (!paint) return SENTINEL_FILL;
    const delay = paint.delay === undefined ? '' : ` style="animation-delay:${paint.delay}s"`;
    return `fill="${paint.fill}" class="${paint.className}"${delay}`;
  });
  return injectStyle(painted, plan.css);
}

function injectStyle(svg: string, css: string): string {
  if (css.trim() === '') return svg;
  const opening = /^<svg[^>]*>/.exec(svg);
  if (!opening) return svg;
  const end = opening[0].length;
  return `${svg.slice(0, end)}<style>${css}</style>${svg.slice(end)}`;
}
