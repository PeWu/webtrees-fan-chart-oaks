/*!
 * Webtrees Fan Chart — Standalone SVG, PNG, and printable HTML exports
 * Ported from magicsunday/webtrees-fan-chart
 * Copyright (C) Rico Sonntag <mail@ricosonntag.de>
 * Licensed under the GNU General Public License v3.0 or later.
 */

import type { ExportFormat, ExportOptions, ExportResult, ThemeMode } from '@oaksjs/plugin';
import { inlineSvgBlobImages, wrapSvgPrintHtml } from '@oaksjs/plugin/helpers';
import { getStrings } from './i18n.js';
import { buildSvgExportCss } from './styles.js';
import type Chart from './upstream/chart.js';

/** Clones the live SVG, resets pan/zoom, inlines blob portraits, and embeds export styles. */
async function serializeStandaloneSvg(
  chartInstance: Chart | null,
  exportTheme: ThemeMode,
): Promise<{ svg: string; width: number; height: number }> {
  const svgNode = chartInstance?.svg.node();
  if (!svgNode) throw new Error('Fan chart SVG not rendered');

  const clone = svgNode.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  const visual = clone.querySelector('g');
  if (visual) visual.removeAttribute('transform');

  await inlineSvgBlobImages(clone);

  const bbox = (chartInstance!.svg.visual.node() as SVGGElement).getBBox();
  const pad = 20;
  const x = Math.floor(bbox.x - pad);
  const y = Math.floor(bbox.y - pad);
  const width = Math.max(100, Math.ceil(bbox.width + pad * 2));
  const height = Math.max(100, Math.ceil(bbox.height + pad * 2));

  clone.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));

  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = buildSvgExportCss(exportTheme);
  clone.insertBefore(style, clone.firstChild);

  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bgRect.setAttribute('x', String(x));
  bgRect.setAttribute('y', String(y));
  bgRect.setAttribute('width', String(width));
  bgRect.setAttribute('height', String(height));
  bgRect.setAttribute('fill', exportTheme === 'dark' ? '#0f172a' : '#ffffff');
  clone.insertBefore(bgRect, style.nextSibling);

  const serializer = new XMLSerializer();
  return { svg: serializer.serializeToString(clone), width, height };
}

/** Rasterizes standalone SVG markup to a PNG ArrayBuffer capped at 4096px. */
async function svgToPng(
  svgMarkup: string,
  width: number,
  height: number,
  scale = 2,
): Promise<ArrayBuffer> {
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to rasterize SVG'));
      img.src = url;
    });
    const maxDim = 4096;
    const clampedScale = Math.min(scale, maxDim / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * clampedScale));
    canvas.height = Math.max(1, Math.round(height * clampedScale));
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) throw new Error('Canvas 2D unavailable');
    ctx2d.scale(clampedScale, clampedScale);
    ctx2d.drawImage(img, 0, 0, width, height);
    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
    });
    return await pngBlob.arrayBuffer();
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Exports the rendered fan chart as SVG, PNG, or printable HTML. */
export async function exportFanChart(
  format: ExportFormat,
  options: ExportOptions | undefined,
  chartInstance: Chart | null,
  theme: ThemeMode,
  locale: string,
): Promise<ExportResult> {
  const exportTheme: ThemeMode = format === 'print-html' ? 'light' : theme;
  const { svg, width, height } = await serializeStandaloneSvg(chartInstance, exportTheme);

  if (format === 'svg') {
    return {
      mimeType: 'image/svg+xml',
      data: svg,
      filename: 'webtrees-fan-chart.svg',
    };
  }
  if (format === 'png') {
    const buf = await svgToPng(svg, width, height, options?.scale ?? 2);
    return {
      mimeType: 'image/png',
      data: buf,
      filename: 'webtrees-fan-chart.png',
    };
  }
  if (format === 'print-html') {
    const s = getStrings(locale);
    const html = wrapSvgPrintHtml(svg, {
      title: s.title,
      locale,
      orientation: 'landscape',
    });
    return {
      mimeType: 'text/html',
      data: html,
      filename: 'webtrees-fan-chart.html',
    };
  }
  throw new Error(`Unsupported export format: ${format}`);
}
