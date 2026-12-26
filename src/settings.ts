/*!
 * Webtrees Fan Chart — Settings schema and configuration resolver
 * Ported from magicsunday/webtrees-fan-chart
 * Copyright (C) Rico Sonntag <mail@ricosonntag.de>
 * Licensed under the GNU General Public License v3.0 or later.
 */

import type { SettingsSchema, SettingsValues } from '@oaksjs/plugin';
import { getStrings } from './i18n.js';

export const DEFAULT_PATERNAL_COLOR = '#70a9cf';
export const DEFAULT_MATERNAL_COLOR = '#d06f94';
export const DEFAULT_INNER_ARCS = 3;
export const DEFAULT_FONT_SCALE = 100;

export interface FanSettings extends SettingsValues {
  generations: string;
  fanDegree: string;
  showDescendants: boolean;
  hideEmptySegments: boolean;
  showFamilyColors: boolean;
  displayMode: string;
  showParentMarriageDates: boolean;
  showPlaces: boolean;
  placeLevels: string;
  detailedDateGens: string;
}

export const DEFAULT_SETTINGS: FanSettings = {
  generations: '6',
  fanDegree: '210',
  showDescendants: true,
  hideEmptySegments: true,
  showFamilyColors: true,
  displayMode: 'names-images',
  showParentMarriageDates: true,
  showPlaces: false,
  placeLevels: '1',
  detailedDateGens: '0',
};

export interface ResolvedFanConfig {
  generations: number;
  fanDegree: number;
  showDescendants: boolean;
  hideEmptySegments: boolean;
  innerArcs: number;
  showFamilyColors: boolean;
  paternalColor: string;
  maternalColor: string;
  showImages: boolean;
  showNames: boolean;
  fontScale: number;
  showParentMarriageDates: boolean;
  showPlaces: boolean;
  placeLevels: number;
  detailedDateGens: number;
}

/** Builds the localized OAKS settings schema exposed to the host UI. */
export function buildSettingsSchema(locale: string): SettingsSchema {
  const s = getStrings(locale);
  return {
    sections: [
      {
        id: 'layout',
        title: s.secLayout,
        fields: [
          {
            key: 'generations',
            type: 'select',
            label: s.fGens,
            options: Array.from({ length: 9 }, (_, i) => {
              const v = String(i + 2);
              return { value: v, label: v };
            }),
            default: DEFAULT_SETTINGS.generations,
          },
          {
            key: 'fanDegree',
            type: 'select',
            label: s.fAngle,
            options: [
              { value: '180', label: '180°' },
              { value: '210', label: '210°' },
              { value: '240', label: '240°' },
              { value: '270', label: '270°' },
              { value: '300', label: '300°' },
              { value: '330', label: '330°' },
              { value: '360', label: '360°' },
            ],
            default: DEFAULT_SETTINGS.fanDegree,
          },
          {
            key: 'showDescendants',
            type: 'boolean',
            label: s.fDescendants,
            default: DEFAULT_SETTINGS.showDescendants,
          },
          {
            key: 'hideEmptySegments',
            type: 'boolean',
            label: s.fHideEmpty,
            default: DEFAULT_SETTINGS.hideEmptySegments,
          },
        ],
      },
      {
        id: 'colors',
        title: s.secColors,
        fields: [
          {
            key: 'showFamilyColors',
            type: 'boolean',
            label: s.fFamilyColors,
            default: DEFAULT_SETTINGS.showFamilyColors,
          },
          {
            key: 'displayMode',
            type: 'select',
            label: s.fDisplayMode,
            options: [
              { value: 'names-images', label: s.optNamesImages },
              { value: 'names', label: s.optNamesOnly },
              { value: 'images', label: s.optImagesOnly },
            ],
            default: DEFAULT_SETTINGS.displayMode,
          },
        ],
      },
      {
        id: 'details',
        title: s.secDetails,
        fields: [
          {
            key: 'showParentMarriageDates',
            type: 'boolean',
            label: s.fMarriages,
            default: DEFAULT_SETTINGS.showParentMarriageDates,
          },
          {
            key: 'showPlaces',
            type: 'boolean',
            label: s.fPlaces,
            default: DEFAULT_SETTINGS.showPlaces,
          },
          {
            key: 'placeLevels',
            type: 'select',
            label: s.fPlaceLevels,
            options: [
              { value: '0', label: s.optPlaceFull },
              { value: '1', label: s.optPlace1 },
              { value: '2', label: s.optPlace2 },
              { value: '3', label: s.optPlace3 },
            ],
            default: DEFAULT_SETTINGS.placeLevels,
          },
          {
            key: 'detailedDateGens',
            type: 'select',
            label: s.fDetailedDates,
            options: [
              { value: '0', label: s.optYearsOnly },
              { value: '1', label: s.optUpToGen(1) },
              { value: '2', label: s.optUpToGen(2) },
              { value: '3', label: s.optUpToGen(3) },
              { value: '4', label: s.optUpToGen(4) },
            ],
            default: DEFAULT_SETTINGS.detailedDateGens,
          },
        ],
      },
    ],
  };
}

/** Resolves raw host settings into normalized, clamped upstream chart options. */
export function resolveConfig(settings: SettingsValues): ResolvedFanConfig {
  const generations = Math.min(10, Math.max(2, Number(settings.generations ?? 6) || 6));
  const showDescendants = Boolean(settings.showDescendants ?? true);
  const rawDeg = Number(settings.fanDegree ?? 210) || 210;
  // Clamp to 270° when descendants are shown (exact upstream rule)
  const fanDegree = showDescendants
    ? Math.min(270, Math.max(180, rawDeg))
    : Math.min(360, Math.max(180, rawDeg));
  const displayMode = String(settings.displayMode ?? 'names-images');

  return {
    generations,
    fanDegree,
    showDescendants,
    hideEmptySegments: Boolean(settings.hideEmptySegments ?? true),
    innerArcs: DEFAULT_INNER_ARCS,
    showFamilyColors: Boolean(settings.showFamilyColors ?? true),
    paternalColor: DEFAULT_PATERNAL_COLOR,
    maternalColor: DEFAULT_MATERNAL_COLOR,
    showImages: displayMode !== 'names',
    showNames: displayMode !== 'images',
    fontScale: DEFAULT_FONT_SCALE,
    showParentMarriageDates: Boolean(settings.showParentMarriageDates ?? true),
    showPlaces: Boolean(settings.showPlaces ?? false),
    placeLevels: Math.min(3, Math.max(0, Number(settings.placeLevels ?? 1) || 0)),
    detailedDateGens: Math.min(4, Math.max(0, Number(settings.detailedDateGens ?? 0) || 0)),
  };
}
