import type { Theme } from './types.js';

const fonts = {
  body: 'JetBrains Mono',
  mono: 'JetBrains Mono',
  icons: 'GitRice Icons',
} as const;

const radii = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

export const catppuccinMocha = {
  name: 'catppuccin-mocha',
  label: 'Catppuccin Mocha',
  mode: 'dark',
  fonts,
  radii,
  colors: {
    background: '#1e1e2e',
    surface: '#181825',
    surfaceDeep: '#11111b',
    surfaceRaised: '#313244',
    border: '#45475a',
    text: '#cdd6f4',
    textMuted: '#a6adc8',
    textFaint: '#6c7086',
    primary: '#cba6f7',
    secondary: '#89b4fa',
    accent: '#f5c2e7',
    success: '#a6e3a1',
    warning: '#f9e2af',
    danger: '#f38ba8',
    info: '#94e2d5',
  },
} satisfies Theme;

export const catppuccinLatte = {
  name: 'catppuccin-latte',
  label: 'Catppuccin Latte',
  mode: 'light',
  fonts,
  radii,
  colors: {
    background: '#eff1f5',
    surface: '#e6e9ef',
    surfaceDeep: '#dce0e8',
    surfaceRaised: '#ccd0da',
    border: '#bcc0cc',
    text: '#4c4f69',
    textMuted: '#5c5f77',
    textFaint: '#9ca0b0',
    primary: '#8839ef',
    secondary: '#1e66f5',
    accent: '#ea76cb',
    success: '#40a02b',
    warning: '#df8e1d',
    danger: '#d20f39',
    info: '#179299',
  },
} satisfies Theme;

export const tokyoNight = {
  name: 'tokyo-night',
  label: 'Tokyo Night',
  mode: 'dark',
  fonts,
  radii,
  colors: {
    background: '#1a1b26',
    surface: '#16161e',
    surfaceDeep: '#13131a',
    surfaceRaised: '#24283b',
    border: '#2f3549',
    text: '#c0caf5',
    textMuted: '#a9b1d6',
    textFaint: '#565f89',
    primary: '#bb9af7',
    secondary: '#7aa2f7',
    accent: '#7dcfff',
    success: '#9ece6a',
    warning: '#e0af68',
    danger: '#f7768e',
    info: '#2ac3de',
  },
} satisfies Theme;

export const gruvboxDark = {
  name: 'gruvbox-dark',
  label: 'Gruvbox Dark',
  mode: 'dark',
  fonts,
  radii,
  colors: {
    background: '#282828',
    surface: '#1d2021',
    surfaceDeep: '#141617',
    surfaceRaised: '#3c3836',
    border: '#504945',
    text: '#ebdbb2',
    textMuted: '#d5c4a1',
    textFaint: '#928374',
    primary: '#d3869b',
    secondary: '#83a598',
    accent: '#fabd2f',
    success: '#b8bb26',
    warning: '#fe8019',
    danger: '#fb4934',
    info: '#8ec07c',
  },
} satisfies Theme;

export const nord = {
  name: 'nord',
  label: 'Nord',
  mode: 'dark',
  fonts,
  radii,
  colors: {
    background: '#2e3440',
    surface: '#292e39',
    surfaceDeep: '#242933',
    surfaceRaised: '#3b4252',
    border: '#4c566a',
    text: '#eceff4',
    textMuted: '#d8dee9',
    textFaint: '#7b88a1',
    primary: '#b48ead',
    secondary: '#81a1c1',
    accent: '#88c0d0',
    success: '#a3be8c',
    warning: '#ebcb8b',
    danger: '#bf616a',
    info: '#5e81ac',
  },
} satisfies Theme;

export const palettes = {
  'catppuccin-mocha': catppuccinMocha,
  'catppuccin-latte': catppuccinLatte,
  'tokyo-night': tokyoNight,
  'gruvbox-dark': gruvboxDark,
  nord,
} satisfies Record<Theme['name'], Theme>;
