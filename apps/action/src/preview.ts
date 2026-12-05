import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMockProfile, parseConfig, renderWidgets } from '@gitrice/core';

/**
 * Regenerates the README previews committed in `docs/`.
 *
 * Trimmed to three languages and three repositories so the repository stays
 * light; `pnpm demo` renders the full five-and-five theme gallery instead.
 */
const PREVIEW_CONFIG = `
username = "M5Devs"
theme = "catppuccin-mocha"
status = "Grinding"

[neofetch]
maxLanguages = 3

[repos]
limit = 3
featured = false
`;

const docsDir = fileURLToPath(new URL('../../../docs/', import.meta.url));

async function main(): Promise<void> {
  const config = parseConfig(PREVIEW_CONFIG, '<preview>');
  const widgets = await renderWidgets(createMockProfile(), config, {
    now: new Date('2025-01-01T00:00:00.000Z'),
  });

  mkdirSync(docsDir, { recursive: true });

  for (const widget of widgets) {
    const file = resolve(docsDir, `preview-${widget.id}.svg`);
    writeFileSync(file, widget.svg, 'utf8');
    const size = (Buffer.byteLength(widget.svg, 'utf8') / 1024).toFixed(0);
    console.log(`  ✓ ${file}  ${widget.width}×${widget.height}  ${size} kB`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
