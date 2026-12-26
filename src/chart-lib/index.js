/**
 * Barrel of vendored utilities from magicsunday/webtrees-chart-lib (GPL-3.0-or-later).
 * Copyright (C) Rico Sonntag <mail@ricosonntag.de>
 */

export { default as SvgDefs } from './svg-defs.js';
export { default as ChartZoom } from './chart-zoom.js';
export { default as ChartOverlay } from './chart-overlay.js';
export { default as PanelSelection } from './panel-selection.js';
export { measureText } from './measure.js';
export { ABBREV_GIVEN, ABBREV_SURNAME, truncateNames, truncateToFit } from './truncate-name.js';
export {
  BRANCH_HUE_SPREAD,
  LIGHTNESS_STEP,
  MAX_GENERATIONS_REF,
  SATURATION_STEP,
  depthBounds,
  depthHsl,
  familyBranchHsl,
  familyCenterHsl,
  hexToHsl,
} from './family-color.js';
