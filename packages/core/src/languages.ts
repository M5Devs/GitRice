import type { Theme } from '@gitrice/themes';

/** A trimmed-down GitHub Linguist palette. Unknown languages fall back to the theme accent. */
const LANGUAGE_COLORS: Readonly<Record<string, string>> = {
  C: '#555555',
  'C#': '#178600',
  'C++': '#f34b7d',
  Assembly: '#6E4C13',
  Astro: '#ff5a03',
  Batchfile: '#C1F12E',
  CMake: '#DA3434',
  CSS: '#563d7c',
  Dart: '#00B4AB',
  Dockerfile: '#384d54',
  Elixir: '#6e4a7e',
  GLSL: '#5686a5',
  Go: '#00ADD8',
  HLSL: '#aace60',
  HTML: '#e34c26',
  Haskell: '#5e5086',
  Java: '#b07219',
  JavaScript: '#f1e05a',
  Json: '#292929',
  Julia: '#a270ba',
  Kotlin: '#A97BFF',
  Lua: '#000080',
  Makefile: '#427819',
  Nix: '#7e7eff',
  'Objective-C': '#438eff',
  PHP: '#4F5D95',
  PowerShell: '#012456',
  Python: '#3572A5',
  Ruby: '#701516',
  Rust: '#dea584',
  SCSS: '#c6538c',
  Scala: '#c22d40',
  Shell: '#89e051',
  Svelte: '#ff3e00',
  Swift: '#F05138',
  TOML: '#9c4221',
  TypeScript: '#3178c6',
  Vue: '#41b883',
  YAML: '#cb171e',
  Zig: '#ec915c',
};

export function languageColor(name: string, theme?: Theme): string {
  const known = LANGUAGE_COLORS[name] ?? LANGUAGE_COLORS[name.trim()];
  if (known) return known;
  return theme?.colors.accent ?? '#89b4fa';
}

export function knownLanguages(): string[] {
  return Object.keys(LANGUAGE_COLORS).sort((a, b) => a.localeCompare(b));
}
