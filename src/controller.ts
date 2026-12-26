/*!
 * Webtrees Fan Chart — OAKS v1 plugin lifecycle controller
 * Ported from magicsunday/webtrees-fan-chart
 * Copyright (C) Rico Sonntag <mail@ricosonntag.de>
 * Licensed under the GNU General Public License v3.0 or later.
 */

import type {
  ExportFormat,
  HubData,
  InitPayload,
  OaksPluginCallbacks,
  OaksPluginContext,
  SettingsValues,
  ThemeMode,
} from '@oaksjs/plugin';
import { createRenderController, isCancelledError, mergeSettings } from '@oaksjs/plugin/helpers';
import { exportFanChart } from './export.js';
import { getStrings } from './i18n.js';
import {
  buildFanTree,
  mergeHubData,
  type AdapterOptions,
  type FanNodeDatum,
} from './oaks-adapter.js';
import { buildSettingsSchema, DEFAULT_SETTINGS, resolveConfig } from './settings.js';
import { buildPluginCss } from './styles.js';
import Chart from './upstream/chart.js';
import Configuration from './upstream/configuration.js';
import * as d3 from './upstream/d3.js';

const STYLE_ELEMENT_ID = 'wt-fan-style';

/** Creates an isolated OAKS v1 lifecycle callback instance for Webtrees Fan Chart. */
export function createWebtreesFanChartCallbacks(): OaksPluginCallbacks<'hub'> {
  let ctxRef: OaksPluginContext<'hub'> | null = null;
  let locale = 'en';
  let theme: ThemeMode = 'light';
  let rootPersonId: string | null = null;
  let selectedPersonId: string | null = null;
  let selectedPersonName = '';
  let settings: SettingsValues = { ...DEFAULT_SETTINGS };
  let loadFailed = false;

  let chartInstance: Chart | null = null;
  let lastHub: HubData = { people: [], families: [] };
  let resizeObserver: ResizeObserver | null = null;
  const mediaUrls = new Map<string, string>();
  const failedMedia = new Set<string>();
  const renderCtrl = createRenderController();

  function getApp(): HTMLElement | null {
    return typeof document === 'undefined' ? null : document.getElementById('app');
  }

  function buildAdapterOptions(): AdapterOptions {
    const cfg = resolveConfig(settings);
    return {
      generations: cfg.generations,
      innerArcs: cfg.innerArcs,
      showPlaces: cfg.showPlaces,
      placeLevels: cfg.placeLevels,
      detailedDateGens: cfg.detailedDateGens,
      showDescendants: cfg.showDescendants,
      locale,
      mediaUrls,
    };
  }

  async function fetchHubForPerson(
    ctx: OaksPluginContext<'hub'>,
    personId: string,
    signal?: AbortSignal,
  ): Promise<HubData> {
    const cfg = resolveConfig(settings);
    const ancPromise = ctx.getAncestors(
      { personId, generations: Math.max(1, cfg.generations - 1) },
      { signal },
    );
    const descPromise = cfg.showDescendants
      ? ctx.getDescendants({ personId, generations: 1 }, { signal })
      : Promise.resolve(null);

    const [anc, desc] = await Promise.all([ancPromise, descPromise]);
    return desc ? mergeHubData(anc.data, desc.data) : anc.data;
  }

  async function preloadMedia(
    ctx: OaksPluginContext<'hub'>,
    hub: HubData,
    signal?: AbortSignal,
  ): Promise<void> {
    const toFetch: string[] = [];
    for (const p of hub.people) {
      const mid = p.primaryMediaId ?? p.mediaIds[0];
      if (mid && !mediaUrls.has(mid) && !failedMedia.has(mid)) {
        toFetch.push(mid);
        if (toFetch.length >= 40) break;
      }
    }
    if (toFetch.length === 0 || signal?.aborted) return;

    let idx = 0;
    const worker = async () => {
      while (idx < toFetch.length && !signal?.aborted) {
        const mid = toFetch[idx++]!;
        if (mediaUrls.has(mid) || failedMedia.has(mid)) continue;
        try {
          const url = await ctx.getMediaObjectUrl(mid, {
            maxWidth: 160,
            maxHeight: 160,
            signal,
          });
          if (signal?.aborted) {
            if (url.startsWith('blob:')) {
              try {
                URL.revokeObjectURL(url);
              } catch {
                // ignore
              }
            }
            return;
          }
          mediaUrls.set(mid, url);
        } catch {
          if (!signal?.aborted) failedMedia.add(mid);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, toFetch.length) }, () => worker()));
  }

  async function loadTreeForPerson(
    ctx: OaksPluginContext<'hub'>,
    personId: string,
    signal?: AbortSignal,
  ): Promise<FanNodeDatum | null> {
    loadFailed = false;
    const hub = await fetchHubForPerson(ctx, personId, signal);
    if (signal?.aborted) return null;
    lastHub = hub;
    await preloadMedia(ctx, hub, signal);
    if (signal?.aborted) return null;
    return buildFanTree(hub, personId, buildAdapterOptions());
  }

  function updateSelectionPill(): void {
    if (typeof document === 'undefined') return;
    const pill = document.getElementById('wt-fan-pill');
    if (!pill) return;
    const s = getStrings(locale);
    if (!selectedPersonId || selectedPersonId === rootPersonId || !selectedPersonName) {
      pill.style.display = 'none';
      pill.innerHTML = '';
      return;
    }
    pill.style.display = 'inline-flex';
    pill.innerHTML = `<span></span><button type="button" class="wt-fan-pill-btn" id="wt-fan-recenter"></button>`;
    pill.querySelector('span')!.textContent = selectedPersonName;
    const btn = pill.querySelector<HTMLButtonElement>('#wt-fan-recenter')!;
    btn.textContent = s.recenterBtn;
    btn.onclick = () => {
      if (selectedPersonId) ctxRef?.setRootPerson(selectedPersonId);
    };
  }

  function applyStyles(): void {
    if (typeof document === 'undefined') return;
    let styleEl = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ELEMENT_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = buildPluginCss(theme);
    document.documentElement.dataset.theme = theme;
  }

  function renderFullChart(nodeDatum: FanNodeDatum | null): void {
    const app = getApp();
    if (!app) return;

    applyStyles();
    const s = getStrings(locale);

    document.querySelectorAll('body > div.tooltip').forEach((el) => el.remove());

    if (!nodeDatum) {
      chartInstance = null;
      const msg = loadFailed ? s.loadError : s.empty;
      app.innerHTML = `<div class="wt-empty"${loadFailed ? ' role="alert"' : ''}></div>`;
      app.querySelector('.wt-empty')!.textContent = msg;
      return;
    }

    app.innerHTML = `
      <div class="wt-root">
        <div class="webtrees-fan-chart-container" id="wt-fan-container"></div>
        <div class="wt-fan-pill" id="wt-fan-pill" style="display:none;"></div>
        <div class="wt-fan-toolbar" role="toolbar" aria-label="">
          <button type="button" class="wt-fan-tool-btn" id="wt-zoom-in">+</button>
          <button type="button" class="wt-fan-tool-btn" id="wt-zoom-out">−</button>
          <button type="button" class="wt-fan-tool-btn" id="wt-center">↺</button>
        </div>
      </div>
    `;

    const toolbar = app.querySelector<HTMLElement>('.wt-fan-toolbar');
    toolbar?.setAttribute('aria-label', s.zoomControls);
    const zoomInBtn = app.querySelector<HTMLButtonElement>('#wt-zoom-in');
    const zoomOutBtn = app.querySelector<HTMLButtonElement>('#wt-zoom-out');
    const centerBtn = app.querySelector<HTMLButtonElement>('#wt-center');
    zoomInBtn?.setAttribute('title', s.zoomIn);
    zoomInBtn?.setAttribute('aria-label', s.zoomIn);
    zoomOutBtn?.setAttribute('title', s.zoomOut);
    zoomOutBtn?.setAttribute('aria-label', s.zoomOut);
    centerBtn?.setAttribute('title', s.center);
    centerBtn?.setAttribute('aria-label', s.center);

    const cfg = resolveConfig(settings);
    const configuration = new Configuration({
      labels: { zoom: '', move: '', updateFailed: '' },
      generations: cfg.generations,
      fanDegree: cfg.fanDegree,
      fontScale: cfg.fontScale,
      hideEmptySegments: cfg.hideEmptySegments,
      showFamilyColors: cfg.showFamilyColors,
      showPlaces: cfg.showPlaces,
      showParentMarriageDates: cfg.showParentMarriageDates,
      showImages: cfg.showImages,
      showNames: cfg.showNames,
      showTooltipSilhouettes: false,
      showDescendants: cfg.showDescendants,
      showDetailPanel: false,
      rtl: false,
      innerArcs: cfg.innerArcs,
      paternalColor: cfg.paternalColor,
      maternalColor: cfg.maternalColor,
      nameAbbreviation: 'GIVEN',
    });

    const container = d3.select('#wt-fan-container');
    chartInstance = new Chart(container, configuration, {
      onSelect: (xref: string, personData: { name?: string }) => {
        selectedPersonId = xref;
        selectedPersonName = personData?.name ?? '';
        ctxRef?.selectPerson(xref);
        updateSelectionPill();
      },
      onCenter: (xref: string) => {
        ctxRef?.setRootPerson(xref);
      },
      loadData: async (personId: string) => {
        if (!ctxRef) throw new Error('Plugin context unavailable');
        const next = await loadTreeForPerson(ctxRef, personId);
        if (!next) throw new Error(`Person ${personId} not found`);
        return next;
      },
    });

    chartInstance.data = nodeDatum as never;
    chartInstance.render();

    if (selectedPersonId) {
      chartInstance.selectByXref(selectedPersonId);
      const p = lastHub.people.find((x) => x.id === selectedPersonId);
      selectedPersonName = p?.primaryName.full ?? '';
      updateSelectionPill();
    }

    zoomInBtn?.addEventListener('click', () => {
      chartInstance?.svg.zoomBy(1.25);
    });
    zoomOutBtn?.addEventListener('click', () => {
      chartInstance?.svg.zoomBy(0.8);
    });
    centerBtn?.addEventListener('click', () => {
      chartInstance?.center();
    });

    if (resizeObserver) resizeObserver.disconnect();
    const hostEl = document.getElementById('wt-fan-container');
    if (hostEl && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        try {
          chartInstance?.updateViewBox();
        } catch {
          // ignore before initial render
        }
      });
      resizeObserver.observe(hostEl);
    }
  }

  async function reloadCurrent(ctx: OaksPluginContext<'hub'>): Promise<void> {
    const token = renderCtrl.begin();
    const target = rootPersonId ?? selectedPersonId;
    if (!target) {
      lastHub = { people: [], families: [] };
      renderFullChart(null);
      return;
    }
    try {
      const nodeDatum = await loadTreeForPerson(ctx, target, token.signal);
      if (!token.isCurrent()) return;
      renderFullChart(nodeDatum);
    } catch (err) {
      if (isCancelledError(err) || token.signal.aborted) return;
      loadFailed = true;
      renderFullChart(null);
    }
  }

  return {
    async onInit(init: InitPayload, ctx) {
      ctxRef = ctx;
      locale = init.locale;
      theme = init.theme;
      rootPersonId = init.rootPersonId;
      selectedPersonId = init.selectedPersonId;
      settings = mergeSettings(DEFAULT_SETTINGS, init.settings);

      await reloadCurrent(ctx);

      return {
        settingsSchema: buildSettingsSchema(locale),
        supportedExports: ['svg', 'png', 'print-html'] satisfies ExportFormat[],
      };
    },

    async onRootPersonChange(personId, ctx) {
      rootPersonId = personId;
      updateSelectionPill();
      if (!personId) {
        renderCtrl.cancel();
        lastHub = { people: [], families: [] };
        renderFullChart(null);
        return;
      }
      if (chartInstance) {
        chartInstance.update(personId);
      } else {
        await reloadCurrent(ctx);
      }
    },

    onSelectedPersonChange(personId) {
      selectedPersonId = personId;
      const p = personId ? lastHub.people.find((x) => x.id === personId) : undefined;
      selectedPersonName = p?.primaryName.full ?? '';
      chartInstance?.selectByXref(personId);
      updateSelectionPill();
    },

    async onSettingsChange(next, ctx) {
      settings = mergeSettings(DEFAULT_SETTINGS, next);
      await reloadCurrent(ctx);
    },

    async onLocaleChange(nextLocale, ctx) {
      locale = nextLocale;
      ctx.setSettingsSchema(buildSettingsSchema(locale));
      await reloadCurrent(ctx);
    },

    onThemeChange(nextTheme) {
      theme = nextTheme;
      applyStyles();
    },

    async onExport(format, options) {
      return exportFanChart(format, options, chartInstance, theme, locale);
    },

    onDestroy() {
      renderCtrl.cancel();
      resizeObserver?.disconnect();
      resizeObserver = null;
      chartInstance = null;
      for (const url of mediaUrls.values()) {
        if (url.startsWith('blob:')) {
          try {
            URL.revokeObjectURL(url);
          } catch {
            // ignore
          }
        }
      }
      mediaUrls.clear();
      failedMedia.clear();
      if (typeof document !== 'undefined') {
        document.querySelectorAll('body > div.tooltip').forEach((el) => el.remove());
        document.getElementById(STYLE_ELEMENT_ID)?.remove();
      }
      ctxRef = null;
    },
  };
}
