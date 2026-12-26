/*!
 * Webtrees Fan Chart — OAKS v1 Plugin Entry Point
 * Ported from magicsunday/webtrees-fan-chart (v3.9)
 * Copyright (C) Rico Sonntag <mail@ricosonntag.de>
 * Licensed under the GNU General Public License v3.0 or later.
 */

/// <reference types="@oaksjs/plugin/assets" />

import { autoMountPlugin } from '@oaksjs/plugin/helpers';
import { createWebtreesFanChartCallbacks } from './controller.js';

export { createWebtreesFanChartCallbacks } from './controller.js';

autoMountPlugin(createWebtreesFanChartCallbacks);
