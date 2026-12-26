/**
 * Stylesheet loader for Webtrees Fan Chart OAKS plugin.
 * Adapted from magicsunday/webtrees-fan-chart (resources/css/svg.css & fan-chart.css)
 * Copyright (C) Rico Sonntag <mail@ricosonntag.de>
 * Licensed under the GNU General Public License v3.0 or later.
 */
/// <reference types="@oaksjs/plugin/assets" />

import type { ThemeMode } from '@oaksjs/plugin';
import pluginCss from './styles.css';
import svgExportCss from './svg-export.css';

function cssVars(selector: string, entries: Record<string, string>): string {
  const body = Object.entries(entries)
    .map(([k, v]) => `${k}: ${v};`)
    .join(' ');
  return `${selector} { ${body} }`;
}

export function buildSvgExportCss(theme: ThemeMode): string {
  const dark = theme === 'dark';
  const vars = cssVars('.webtrees-fan-chart-container, svg', {
    '--chart-text-primary': dark ? 'rgb(235, 240, 245)' : 'rgb(50, 50, 50)',
    '--chart-text-secondary': dark ? 'rgb(185, 195, 205)' : 'rgb(90, 90, 90)',
    '--chart-text-muted': dark ? 'rgb(148, 160, 172)' : 'rgb(127, 127, 127)',
    '--chart-separator-stroke': dark ? 'rgb(62, 74, 86)' : 'rgb(225, 225, 225)',
    '--bs-body-color': dark ? 'rgb(235, 240, 245)' : 'rgb(50, 50, 50)',
    '--bs-secondary-bg': dark ? 'rgb(36, 44, 54)' : 'rgb(235, 235, 235)',
    '--bs-tertiary-bg': dark ? 'rgb(46, 56, 68)' : 'rgb(250, 250, 250)',
    '--bs-tertiary-color': dark ? 'rgb(155, 168, 180)' : 'rgb(127, 127, 127)',
    '--bs-border-color-translucent': dark ? 'rgb(95, 110, 125)' : 'rgb(200, 200, 200)',
    '--sex-f-bg': dark ? 'rgb(150, 108, 170)' : 'rgb(233, 218, 241)',
    '--sex-m-bg': dark ? 'rgb(88, 146, 184)' : 'rgb(237, 247, 253)',
    '--sex-u-bg': dark ? 'rgb(70, 80, 90)' : 'rgb(255, 255, 255)',
  });
  return `${vars}\n${svgExportCss}`;
}

export function buildPluginCss(theme: ThemeMode): string {
  const dark = theme === 'dark';
  const vars = cssVars(':root', {
    'color-scheme': dark ? 'dark' : 'light',
    '--wt-bg': dark ? '#0f172a' : '#ffffff',
    '--wt-surface': dark ? '#1e293b' : '#ffffff',
    '--wt-border': dark ? '#334155' : '#cbd5e1',
    '--wt-text': dark ? '#f1f5f9' : '#0f172a',
    '--wt-muted': dark ? '#94a3b8' : '#475569',
    '--wt-accent': dark ? '#38bdf8' : '#2563eb',
    '--wt-btn-hover': dark ? '#334155' : '#f1f5f9',
    '--wt-selected-stroke': dark ? '#f8fafc' : '#1e293b',
    '--wt-tooltip-bg': dark ? '#1e293b' : 'rgb(245, 246, 248)',
    '--wt-svg-shadow': dark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(0, 0, 0, 0.16)',
    '--wt-tooltip-shadow': dark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(0, 0, 0, 0.2)',
    '--wt-panel-shadow': dark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.1)',
  });
  return `${vars}\n${buildSvgExportCss(theme)}\n${pluginCss}`;
}
