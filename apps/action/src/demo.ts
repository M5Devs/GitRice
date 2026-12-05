import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMockProfile, parseConfig, renderWidgets } from '@gitrice/core';
import { listThemes } from '@gitrice/themes';

const DEMO_CONFIG = `
username = "M5Devs"
theme = "catppuccin-mocha"
status = "Grinding"
outputDir = "demo-output"
widgets = ["waybar", "neofetch", "repos"]

[neofetch]
maxLanguages = 5

[repos]
limit = 5
featured = true
`;

const outputRoot = fileURLToPath(new URL('../../../demo-output/', import.meta.url));

async function main(): Promise<void> {
  const config = parseConfig(DEMO_CONFIG, '<demo>');
  const data = createMockProfile();
  const themes = listThemes();

  mkdirSync(outputRoot, { recursive: true });

  const gallery: string[] = [];

  for (const theme of themes) {
    const dir = resolve(outputRoot, theme.name);
    mkdirSync(dir, { recursive: true });

    const widgets = await renderWidgets(data, config, {
      theme,
      now: new Date('2025-01-01T00:00:00.000Z'),
    });

    for (const widget of widgets) {
      writeFileSync(resolve(dir, widget.fileName), widget.svg, 'utf8');
      console.log(`  ✓ ${theme.name}/${widget.fileName} (${widget.width}×${widget.height})`);
    }

    gallery.push(`
      <section class="theme" data-mode="${theme.mode}">
        <header>
          <h2>${theme.label}</h2>
          <code>${theme.name} · ${theme.mode}</code>
        </header>
        ${widgets.map((widget) => `<img alt="${theme.name} ${widget.id}" src="${theme.name}/${widget.fileName}" />`).join('\n        ')}
      </section>`);
  }

  writeFileSync(resolve(outputRoot, 'index.html'), galleryHtml(gallery.join('\n')), 'utf8');
  console.log(`\nDemo gallery: ${resolve(outputRoot, 'index.html')}`);
}

function galleryHtml(sections: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GitRice · theme gallery</title>
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 48px 24px;
      background: #0b0b12;
      color: #cdd6f4;
      font: 14px/1.5 ui-monospace, "JetBrains Mono", monospace;
    }
    h1 { font-size: 20px; letter-spacing: 0.08em; text-transform: uppercase; }
    p.lede { color: #6c7086; max-width: 70ch; }
    .theme { margin: 48px 0 64px; }
    .theme header { display: flex; align-items: baseline; gap: 16px; margin-bottom: 12px; }
    .theme h2 { font-size: 15px; margin: 0; color: #cba6f7; }
    .theme code { color: #6c7086; font-size: 12px; }
    img {
      display: block;
      width: 100%;
      max-width: 1000px;
      height: auto;
      margin: 0 0 14px;
      border-radius: 12px;
      background: #11111b;
    }
  </style>
</head>
<body>
  <h1>GitRice · theme gallery</h1>
  <p class="lede">Mock data rendered through Satori. Every widget is a standalone SVG — no fonts, scripts or network access required at display time.</p>
${sections}
</body>
</html>
`;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
