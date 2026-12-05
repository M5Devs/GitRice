import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export type FontWeight = 400 | 500 | 700;

export interface BundledFont {
  name: string;
  data: ArrayBuffer;
  weight: FontWeight;
  style: 'normal';
}

export interface BundledFontFile {
  file: string;
  name: string;
  weight: FontWeight;
}

/**
 * JetBrains Mono ships in-repo (OFL-1.1) so rendering works offline and in CI.
 * `GitRiceIcons.ttf` is a ~14 kB DejaVu Sans subset holding the handful of
 * glyphs JetBrains Mono lacks (★ ⋔ ⚡ ⌂ …) and is used as a font fallback.
 */
export const bundledFontFiles: readonly BundledFontFile[] = [
  { file: 'JetBrainsMono-Regular.ttf', name: 'JetBrains Mono', weight: 400 },
  { file: 'JetBrainsMono-Medium.ttf', name: 'JetBrains Mono', weight: 500 },
  { file: 'JetBrainsMono-Bold.ttf', name: 'JetBrains Mono', weight: 700 },
  { file: 'GitRiceIcons.ttf', name: 'GitRice Icons', weight: 400 },
];

const FONT_DIR = new URL('../../assets/fonts/', import.meta.url);

let cache: BundledFont[] | undefined;

export function fontFilePath(file: string): string {
  return fileURLToPath(new URL(file, FONT_DIR));
}

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;
}

/** Loads (and memoizes) the bundled font families. */
export function loadBundledFonts(): BundledFont[] {
  if (cache === undefined) {
    cache = bundledFontFiles.map(({ file, name, weight }) => ({
      name,
      weight,
      style: 'normal' as const,
      data: toArrayBuffer(readFileSync(fontFilePath(file))),
    }));
  }
  return cache;
}

export function clearFontCache(): void {
  cache = undefined;
}
