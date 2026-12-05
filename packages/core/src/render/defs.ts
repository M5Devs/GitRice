import type { Theme } from '@gitrice/themes';
import { REDUCED_MOTION } from './animate.js';

export const DOTS_ID = 'gitrice-dots';
export const GLOW_ID = 'gitrice-glow';
export const SWEEP_ID = 'gitrice-sweep';
export const SHIMMER_ID = 'gitrice-shimmer';

/**
 * Dot-matrix terminal wallpaper. The tile carries an opaque base colour so the
 * pattern can *be* a card background instead of an overlay: geometry then comes
 * from the card itself and can never drift.
 */
export function dotsPattern(theme: Theme, base: string = theme.colors.surface): string {
  return [
    `<pattern id="${DOTS_ID}" width="14" height="14" patternUnits="userSpaceOnUse">`,
    `<rect width="14" height="14" fill="${base}"/>`,
    `<circle cx="2" cy="2" r="1" fill="${theme.colors.text}" fill-opacity="0.09"/>`,
    '</pattern>',
  ].join('');
}

/** Neon halo for the active window: blur merged under the source stroke. */
export function glowFilter(): string {
  return [
    `<filter id="${GLOW_ID}" x="-30%" y="-30%" width="160%" height="160%">`,
    '<feGaussianBlur stdDeviation="3" result="gitrice-blur"/>',
    `<feMerge><feMergeNode in="gitrice-blur"/><feMergeNode in="SourceGraphic"/></feMerge>`,
    '</filter>',
  ].join('');
}

/** Hyprland-style active border: a gradient from the primary to the accent. */
export function sweepGradient(theme: Theme): string {
  return [
    `<linearGradient id="${SWEEP_ID}" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0%" stop-color="${theme.colors.primary}"/>`,
    `<stop offset="50%" stop-color="${theme.colors.accent}"/>`,
    `<stop offset="100%" stop-color="${theme.colors.primary}"/>`,
    '</linearGradient>',
  ].join('');
}

/** Soft light band that travels across the language meters. */
export function shimmerGradient(): string {
  return [
    `<linearGradient id="${SHIMMER_ID}" x1="0" y1="0" x2="1" y2="0">`,
    '<stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>',
    '<stop offset="50%" stop-color="#ffffff" stop-opacity="0.55"/>',
    '<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>',
    '</linearGradient>',
  ].join('');
}

/**
 * The sheen rests off-canvas (see {@link SHEEN_OFFSET}), so a stalled animation
 * or a reduced-motion viewer never sees it and no opacity group is needed.
 */
export const SHEEN_OFFSET = -160;
export const SHEEN_TRAVEL = 900;
export const SHEEN_CSS = `${REDUCED_MOTION}@keyframes gitrice-sheen{from{transform:translateX(0)}to{transform:translateX(${SHEEN_TRAVEL}px)}}.gitrice-sheen{transform-box:fill-box;transform-origin:left center;animation:gitrice-sheen 6s ease-in-out infinite}`;

/**
 * `stroke-dasharray` only exists inside the media query: without animation the
 * border stays a solid gradient instead of showing a frozen dash.
 */
export const ORBIT_CSS = `${REDUCED_MOTION}@keyframes gitrice-orbit{from{stroke-dashoffset:540}to{stroke-dashoffset:0}}#gitrice-featured{stroke-dasharray:120 420;animation:gitrice-orbit 7s linear infinite}}`;
