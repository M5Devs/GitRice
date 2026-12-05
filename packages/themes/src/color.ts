/** WCAG 2.1 relative luminance and contrast helpers, used to keep text legible on any theme color. */

const HEX_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function expandHex(hex: string): string {
  const value = hex.trim();
  if (!HEX_PATTERN.test(value)) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }
  if (value.length === 4) {
    const [, r, g, b] = value;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return value;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = expandHex(hex).slice(1);
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function channelLuminance(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (light + 0.05) / (dark + 0.05);
}

export interface ReadableTextOptions {
  dark?: string;
  light?: string;
  /** Minimum ratio for the preferred option before falling back to the other one. */
  threshold?: number;
}

/**
 * Picks the most legible of two ink colors for a given background. Used for
 * colored pills (active workspace, language badges) where the palette accent is
 * too light for white text.
 */
export function readableTextOn(background: string, options: ReadableTextOptions = {}): string {
  const dark = options.dark ?? '#11111b';
  const light = options.light ?? '#ffffff';
  const threshold = options.threshold ?? 4.5;
  const darkRatio = contrastRatio(background, dark);
  const lightRatio = contrastRatio(background, light);
  if (darkRatio >= threshold && darkRatio >= lightRatio) return dark;
  if (lightRatio >= threshold && lightRatio > darkRatio) return light;
  return darkRatio >= lightRatio ? dark : light;
}

export interface EnsureContrastOptions {
  /** Ratio the result must reach against `background`. Defaults to WCAG AA text (4.5). */
  minRatio?: number;
  /** Colour the input is mixed towards. Defaults to white. */
  towards?: string;
  /** Largest mix attempted before giving up. */
  maxMix?: number;
}

function mixHex(from: string, to: string, amount: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const channel = (x: number, y: number): string =>
    Math.round(x + (y - x) * amount)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(a.r, b.r)}${channel(a.g, b.g)}${channel(a.b, b.b)}`;
}

/**
 * Mixes a colour towards `towards` until it clears `minRatio` against
 * `background`. GitHub's language palette contains colours that vanish on dark
 * surfaces (C is `#555555`, ~2.3:1 on Catppuccin Mocha), so widgets lift them
 * before drawing dots, bars and level labels.
 */
export function ensureContrast(
  color: string,
  background: string,
  options: EnsureContrastOptions = {},
): string {
  const minRatio = options.minRatio ?? 4.5;
  const towards = options.towards ?? '#ffffff';
  const maxMix = options.maxMix ?? 0.9;

  let candidate = color;
  try {
    if (contrastRatio(candidate, background) >= minRatio) return candidate;
    for (let step = 1; step <= 20; step += 1) {
      const amount = Math.min(maxMix, (step / 20) * maxMix);
      candidate = mixHex(color, towards, amount);
      if (contrastRatio(candidate, background) >= minRatio) return candidate;
    }
    return candidate;
  } catch {
    // Not a hex colour (e.g. a provider returned `hsl(...)`): leave it alone.
    return color;
  }
}
