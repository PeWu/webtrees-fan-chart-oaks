import { describe, expect, it } from 'vitest';
import type { HubData } from '@oaksjs/plugin';
import { createPlugin } from '@oaksjs/plugin';
import { createMockPluginHost } from '@oaksjs/devtools';
import { createWebtreesFanChartCallbacks } from './controller.js';
import { buildSettingsSchema, DEFAULT_SETTINGS, resolveConfig } from './settings.js';
import Configuration from './upstream/configuration.js';
import Hierarchy from './upstream/hierarchy.js';
import FamilyColor from './upstream/svg/family-color.js';
import { buildFanTree } from './oaks-adapter.js';

const sampleHub: HubData = {
  people: [
    {
      id: 'I1',
      primaryName: { given: 'Marie', surname: 'Skłodowska', full: 'Marie Skłodowska' },
      sex: 'F',
      events: [
        {
          id: 'E1',
          type: 'BIRT',
          date: { year: 1867, month: 11, day: 7 },
          place: { id: 'P1', name: 'Warsaw, Poland' },
        },
        {
          id: 'E2',
          type: 'DEAT',
          date: { year: 1934, month: 7, day: 4 },
          place: { id: 'P2', name: 'Passy, France' },
        },
      ],
      parentFamilyIds: ['F1'],
      spouseFamilyIds: ['F2'],
      mediaIds: [],
    },
    {
      id: 'I2',
      primaryName: { given: 'Władysław', surname: 'Skłodowski', full: 'Władysław Skłodowski' },
      sex: 'M',
      events: [{ id: 'E3', type: 'BIRT', date: { year: 1832 } }],
      parentFamilyIds: [],
      spouseFamilyIds: ['F1'],
      mediaIds: [],
    },
    {
      id: 'I3',
      primaryName: { given: 'Bronisława', surname: 'Boguska', full: 'Bronisława Boguska' },
      sex: 'F',
      events: [{ id: 'E4', type: 'BIRT', date: { year: 1836 } }],
      parentFamilyIds: [],
      spouseFamilyIds: ['F1'],
      mediaIds: [],
    },
    {
      id: 'I4',
      primaryName: { given: 'Pierre', surname: 'Curie', full: 'Pierre Curie' },
      sex: 'M',
      events: [
        { id: 'E5', type: 'BIRT', date: { year: 1859 } },
        { id: 'E6', type: 'DEAT', date: { year: 1906 } },
      ],
      parentFamilyIds: [],
      spouseFamilyIds: ['F2'],
      mediaIds: [],
    },
    {
      id: 'I5',
      primaryName: { given: 'Irène', surname: 'Joliot-Curie', full: 'Irène Joliot-Curie' },
      sex: 'F',
      events: [{ id: 'E7', type: 'BIRT', date: { year: 1897 } }],
      parentFamilyIds: ['F2'],
      spouseFamilyIds: [],
      mediaIds: [],
    },
  ],
  families: [
    {
      id: 'F1',
      partner1Id: 'I3', // intentionally swapped to test sex-based father-first ordering
      partner2Id: 'I2',
      childIds: ['I1'],
      events: [{ id: 'EM1', type: 'MARR', date: { year: 1860 } }],
    },
    {
      id: 'F2',
      partner1Id: 'I4',
      partner2Id: 'I1',
      childIds: ['I5'],
      events: [{ id: 'EM2', type: 'MARR', date: { year: 1895 } }],
    },
  ],
};

describe('webtrees-fan-chart adapter & hierarchy', () => {
  it('builds ancestor and descendant sectors with marriage dates and HSL family colors', () => {
    const datum = buildFanTree(sampleHub, 'I1', {
      generations: 4,
      innerArcs: 3,
      showPlaces: true,
      placeLevels: 1,
      detailedDateGens: 1,
      showDescendants: true,
      locale: 'en',
      mediaUrls: new Map(),
    });

    expect(datum).not.toBeNull();
    expect(datum!.data.xref).toBe('I1');
    expect(datum!.data.marriageDateOfParents).toBe('1860');
    expect(datum!.data.timespan).toContain('Warsaw');
    expect(datum!.parents).toHaveLength(2);
    expect(datum!.parents![0]!.data.xref).toBe('I2'); // father first
    expect(datum!.parents![1]!.data.xref).toBe('I3'); // mother second
    expect(datum!.partners).toHaveLength(1);
    expect(datum!.partners![0]!.data.xref).toBe('I4');
    expect(datum!.partners![0]!.data.marriageDate).toBe('1895');
    expect(datum!.partners![0]!.children).toHaveLength(1);
    expect(datum!.partners![0]!.children![0]!.data.xref).toBe('I5');

    // Feed directly into upstream Configuration + Hierarchy + FamilyColor
    const cfg = new Configuration({
      labels: { zoom: '', move: '' },
      generations: 4,
      fanDegree: 210,
      fontScale: 100,
      hideEmptySegments: false,
      showFamilyColors: true,
      showPlaces: true,
      showParentMarriageDates: true,
      showImages: true,
      showNames: true,
      showTooltipSilhouettes: false,
      showDescendants: true,
      showDetailPanel: false,
      rtl: false,
      innerArcs: 3,
      paternalColor: '#70a9cf',
      maternalColor: '#d06f94',
      nameAbbreviation: 'GIVEN',
    });
    const hierarchy = new Hierarchy(cfg);
    hierarchy.init(datum as never);

    const familyColor = new FamilyColor(cfg);
    familyColor.setPartnerMidpoints(hierarchy.nodes);
    hierarchy.applyFamilyColors(familyColor);

    const partnerNode = hierarchy.nodes.find((n) => n.depth === -1);
    const childNode = hierarchy.nodes.find((n) => n.depth === -2);
    expect(partnerNode?.data.data.xref).toBe('I4');
    expect(partnerNode?.data.data.familyColor).toMatch(/^hsl\(/);
    expect(childNode?.data.data.xref).toBe('I5');
    expect(childNode?.data.data.familyColor).toMatch(/^hsl\(/);
  });

  it('defaults hideEmptySegments to true and omits removed color/font/innerArcs options', () => {
    expect(DEFAULT_SETTINGS.hideEmptySegments).toBe(true);
    expect(resolveConfig({}).hideEmptySegments).toBe(true);
    expect(resolveConfig({ fanDegree: '360', showDescendants: true }).fanDegree).toBe(270);
    expect(resolveConfig({ fanDegree: '360', showDescendants: false }).fanDegree).toBe(360);

    const schema = buildSettingsSchema('en');
    const keys = schema.sections.flatMap((sec) => sec.fields.map((f) => f.key));
    expect(keys).toContain('hideEmptySegments');
    expect(keys).not.toContain('paternalColor');
    expect(keys).not.toContain('maternalColor');
    expect(keys).not.toContain('fontScale');
    expect(keys).not.toContain('innerArcs');
  });

  it('completes OAKS protocol lifecycle, settings/theme/locale switches, and cleanup', async () => {
    const host = createMockPluginHost<'hub'>({
      dataFormat: 'hub',
      defaultData: sampleHub,
      allowedQueries: ['getAncestors', 'getDescendants', 'getPeople'],
    });

    const handle = createPlugin<'hub'>(createWebtreesFanChartCallbacks(), { port: host.port });
    const ready = await host.init({
      rootPersonId: 'I1',
      selectedPersonId: 'I1',
      locale: 'en',
      theme: 'light',
    });

    expect(ready.supportedExports).toEqual(['svg', 'png', 'print-html']);
    expect(host.queries.some((q) => q.method === 'getAncestors')).toBe(true);
    expect(host.queries.some((q) => q.method === 'getDescendants')).toBe(true);

    await host.setSettings({ generations: '5', fanDegree: '240', showDescendants: false });
    await host.setTheme('dark');
    await host.setLocale('pl');
    await host.setLocale('de');
    expect(host.settingsSchemas.length).toBeGreaterThanOrEqual(2);

    await host.setRootPerson(null);
    expect(host.fatalErrors).toEqual([]);

    host.close();
    handle.destroy();
  });
});
