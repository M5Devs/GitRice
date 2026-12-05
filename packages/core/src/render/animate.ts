/**
 * Satori drops `id`, `class` and `data-*`, and cannot emit `<pattern>`,
 * `<filter>`, gradients or SMIL. Decorated elements are therefore painted with
 * a sentinel colour and rewritten after rendering. Each sentinel has exactly one
 * job, so a rewrite never depends on document order.
 */

/** Ordered per-element fills: XP bars, sparklines, prompt cursor, status dot. */
export const ANIM_SENTINEL = '#a1b2c3';
/** Card background dot-matrix pattern overlay. */
export const PATTERN_SENTINEL = '#c3a1b2';
/** Light sweep travelling across the XP bars. */
export const SHEEN_SENTINEL = '#b2a1c3';
/** Border of the featured (active-window) card. */
export const STROKE_SENTINEL = '#b2c3a1';

export const ALL_SENTINELS = [
  ANIM_SENTINEL,
  PATTERN_SENTINEL,
  SHEEN_SENTINEL,
  STROKE_SENTINEL,
] as const;

/** Only animate when the viewer has not asked for reduced motion. */
export const REDUCED_MOTION = '@media (prefers-reduced-motion: no-preference){';

/**
 * Zero-JS interactivity. SMIL runs when the file is opened directly in a
 * browser; inside GitHub's `<img>`/Camo pipeline it is inert but still valid.
 */
export interface SmilTrigger {
  /** Attribute the click drives. `opacity` is safe on every element. */
  attributeName: 'opacity';
  values: string;
  dur: string;
}

export interface PaintTarget {
  /** Fill the sentinel is replaced with. */
  fill: string;
  /** Class that the injected CSS animates. */
  className?: string;
  /** Delay in seconds, for staggered load animations. */
  delay?: number;
  id?: string;
  /** Raw attributes appended to the element, e.g. a filter reference. */
  extraAttrs?: string;
  /** Wraps the element in a `<g>` carrying a click-triggered SMIL animation. */
  smil?: SmilTrigger;
}

export interface StrokeTarget {
  stroke: string;
  id?: string;
  extraAttrs?: string;
}

export interface AnimationPlan {
  css: string;
  /** Replaces {@link ANIM_SENTINEL} fills in document order. */
  paints: PaintTarget[];
  /** Fill for every {@link PATTERN_SENTINEL} overlay, e.g. `url(#gitrice-dots)`. */
  pattern?: string;
  /** Fill for every {@link SHEEN_SENTINEL} overlay, e.g. `url(#gitrice-shimmer)`. */
  sheen?: string;
  /** Stroke for every {@link STROKE_SENTINEL} border. */
  stroke?: StrokeTarget;
  /** Raw `<defs>` injected after the stylesheet. */
  defs?: string;
}

const SENTINEL_FILL = `fill="${ANIM_SENTINEL}"`;

/** Matches one whole element painted with the ordered sentinel, self-closing or not. */
const PAINT_ELEMENT = /<(path|rect|circle)\b[^>]*?fill="#a1b2c3"[^>]*?(?:\/>|>[\s\S]*?<\/\1>)/;

/** Swaps sentinel fills for real ones and injects the stylesheet and defs. */
export function applyAnimation(svg: string, plan: AnimationPlan): string {
  let painted = paintFills(svg, plan.paints);

  if (plan.pattern) {
    painted = painted.split(`fill="${PATTERN_SENTINEL}"`).join(`fill="${plan.pattern}"`);
  }
  if (plan.sheen) {
    painted = painted
      .split(`fill="${SHEEN_SENTINEL}"`)
      .join(`fill="${plan.sheen}" class="gitrice-sheen"`);
  }
  if (plan.stroke) {
    const { stroke, id, extraAttrs } = plan.stroke;
    const attrs = [`stroke="${stroke}"`, id ? `id="${id}"` : '', extraAttrs ?? '']
      .filter((value) => value !== '')
      .join(' ');
    painted = painted.split(`stroke="${STROKE_SENTINEL}"`).join(attrs);
  }

  return injectDefs(injectStyle(painted, plan.css), plan.defs ?? '');
}

function paintFills(svg: string, paints: readonly PaintTarget[]): string {
  let out = svg;
  for (const paint of paints) {
    if (paint.smil) {
      const match = PAINT_ELEMENT.exec(out);
      if (!match) break;
      out =
        out.slice(0, match.index) +
        wrapWithSmil(match[0], paint) +
        out.slice(match.index + match[0].length);
      continue;
    }
    const at = out.indexOf(SENTINEL_FILL);
    if (at === -1) break;
    out = out.slice(0, at) + attributesFor(paint) + out.slice(at + SENTINEL_FILL.length);
  }
  return out;
}

function attributesFor(paint: PaintTarget): string {
  const parts = [`fill="${paint.fill}"`];
  if (paint.className) parts.push(`class="${paint.className}"`);
  if (paint.id) parts.push(`id="${paint.id}"`);
  if (paint.delay !== undefined) parts.push(`style="animation-delay:${paint.delay}s"`);
  if (paint.extraAttrs) parts.push(paint.extraAttrs);
  return parts.join(' ');
}

/**
 * SMIL without `href` targets the parent element, so the animated element is
 * wrapped in a `<g>`: clicks on the child bubble to it.
 */
function wrapWithSmil(element: string, paint: PaintTarget): string {
  const rewritten = element.replace(SENTINEL_FILL, attributesFor(paint));
  if (!paint.smil) return rewritten;
  const { attributeName, values, dur } = paint.smil;
  return `<g>${rewritten}<animate attributeName="${attributeName}" values="${values}" dur="${dur}" begin="click"/></g>`;
}

function injectStyle(svg: string, css: string): string {
  if (css.trim() === '') return svg;
  const opening = /^<svg[^>]*>/.exec(svg);
  if (!opening) return svg;
  const end = opening[0].length;
  return `${svg.slice(0, end)}<style>${css}</style>${svg.slice(end)}`;
}

function injectDefs(svg: string, defs: string): string {
  if (defs.trim() === '') return svg;
  const styleEnd = svg.indexOf('</style>');
  if (styleEnd !== -1) {
    const end = styleEnd + '</style>'.length;
    return `${svg.slice(0, end)}<defs>${defs}</defs>${svg.slice(end)}`;
  }
  const opening = /^<svg[^>]*>/.exec(svg);
  if (!opening) return svg;
  const end = opening[0].length;
  return `${svg.slice(0, end)}<defs>${defs}</defs>${svg.slice(end)}`;
}
