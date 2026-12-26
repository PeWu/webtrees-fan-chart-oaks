/**
 * OAKS HubData -> magicsunday/webtrees-fan-chart NodeDatum adapter.
 *
 * Adapted for offline OAKS v1 plugin execution from
 * magicsunday/webtrees-fan-chart (GPL-3.0-or-later).
 */

import type { HubData, HubEvent, HubFamily, HubPerson, HubPlace, SimpleDate } from '@oaksjs/plugin';

export interface FanPersonData {
  xref: string;
  url: string;
  updateUrl: string;
  generation: number;
  name: string;
  firstNames: string[];
  lastNames: string[];
  preferredName: string;
  alternativeName: string;
  isAltRtl: boolean;
  isNameRtl: boolean;
  nickname: string;
  sex: 'M' | 'F' | 'U';
  timespan: string;
  compactTimespan?: string;
  thumbnail: string;
  silhouette: string;
  birth: string;
  death: string;
  marriageDate: string;
  marriageDateOfParents: string;
  birthDateFull: string;
  deathDateFull: string;
  marriageDateFull: string;
  birthPlace: string;
  deathPlace: string;
  marriagePlace: string;
  familyColor?: string | null;
}

export interface FanNodeDatum {
  data: FanPersonData;
  parents?: FanNodeDatum[];
  partners?: FanNodeDatum[];
  children?: FanNodeDatum[];
  unassignedChildren?: FanNodeDatum[];
}

export interface AdapterOptions {
  generations: number;
  innerArcs: number;
  showPlaces: boolean;
  placeLevels: number; // 0 = full, 1..3 = lowest N comma-separated levels
  detailedDateGens: number; // 0 = year-only, 1..4 = full dates up to gen N
  showDescendants: boolean;
  locale: string;
  mediaUrls: Map<string, string>;
}

const SYMBOL_BIRTH = '\u2605';
const SYMBOL_DEATH = '\u2020';
const DATE_RANGE_SEP = '\u2013';
const RTL_RE = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;

export function mergeHubData(...datasets: HubData[]): HubData {
  const people = new Map<string, HubPerson>();
  const families = new Map<string, HubFamily>();
  const events = new Map<string, HubEvent>();
  const places = new Map<string, HubPlace>();

  for (const ds of datasets) {
    for (const p of ds.people ?? []) people.set(p.id, p);
    for (const f of ds.families ?? []) families.set(f.id, f);
    for (const e of ds.events ?? []) events.set(e.id, e);
    for (const pl of ds.places ?? []) places.set(pl.id, pl);
  }

  return {
    people: [...people.values()],
    families: [...families.values()],
    events: [...events.values()],
    places: [...places.values()],
  };
}

function formatDateFull(d: SimpleDate | undefined, locale: string): string {
  if (!d) return '';
  const fmtPart = (p: { year?: number; month?: number; day?: number }) => {
    if (p.year && p.month && p.day) {
      try {
        return new Intl.DateTimeFormat(locale, {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }).format(new Date(Date.UTC(p.year, p.month - 1, p.day)));
      } catch {
        return `${String(p.day).padStart(2, '0')}.${String(p.month).padStart(2, '0')}.${p.year}`;
      }
    }
    if (p.year && p.month) {
      return `${String(p.month).padStart(2, '0')}.${p.year}`;
    }
    return p.year ? String(p.year) : '';
  };

  const base = fmtPart(d);
  if (!base) return d.raw?.trim() ?? '';
  switch (d.qualifier) {
    case 'about':
      return `~${base}`;
    case 'before':
      return `<${base}`;
    case 'after':
      return `>${base}`;
    case 'between':
      return d.end?.year ? `${base}${DATE_RANGE_SEP}${fmtPart(d.end)}` : base;
    case 'from_to':
      return d.end?.year ? `${base}${DATE_RANGE_SEP}${fmtPart(d.end)}` : base;
    default:
      return base;
  }
}

function formatYear(d: SimpleDate | undefined): string {
  if (!d?.year) return '';
  const y = String(d.year);
  switch (d.qualifier) {
    case 'about':
      return `~${y}`;
    case 'before':
      return `<${y}`;
    case 'after':
      return `>${y}`;
    default:
      return y;
  }
}

function shortenPlace(place: string, levels: number): string {
  const cleaned = place.trim();
  if (!cleaned || levels <= 0) return cleaned;
  const parts = cleaned
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length <= levels) return parts.join(', ');
  return parts.slice(0, levels).join(', ');
}

function compactLifetime(birthYear: string, deathYear: string, isDead: boolean): string {
  if (birthYear && deathYear) return `${birthYear}${DATE_RANGE_SEP}${deathYear}`;
  if (birthYear) return `${SYMBOL_BIRTH} ${birthYear}`;
  if (deathYear) return `${SYMBOL_DEATH} ${deathYear}`;
  if (isDead) return SYMBOL_DEATH;
  return '';
}

function buildEventLine(symbol: string, dateText: string, placeText: string): string {
  const body = [dateText, placeText].filter(Boolean).join(' ');
  return body ? `${symbol} ${body}` : '';
}

function splitNameParts(person: HubPerson): {
  full: string;
  firstNames: string[];
  lastNames: string[];
  preferredName: string;
  nickname: string;
} {
  const rawGiven = person.primaryName.given?.trim() ?? '';
  const rawSurname = person.primaryName.surname?.trim() ?? '';
  const nickname = person.primaryName.nickname?.trim() ?? '';

  let givenTokens = rawGiven ? rawGiven.split(/\s+/).filter(Boolean) : [];
  let surnameTokens = rawSurname ? rawSurname.split(/\s+/).filter(Boolean) : [];

  if (givenTokens.length === 0 && surnameTokens.length === 0) {
    const cleaned = (person.primaryName.full ?? '').replace(/\//g, ' ').replace(/\s+/g, ' ').trim();
    const parts = cleaned ? cleaned.split(' ') : [];
    if (parts.length === 1) {
      givenTokens = [parts[0]!];
    } else if (parts.length > 1) {
      givenTokens = parts.slice(0, -1);
      surnameTokens = [parts[parts.length - 1]!];
    }
  }

  const pieces = [...givenTokens, ...(nickname ? [`"${nickname}"`] : []), ...surnameTokens];
  const full = pieces.join(' ').trim() || person.primaryName.full?.trim() || 'N.N.';

  return {
    full,
    firstNames: givenTokens,
    lastNames: surnameTokens,
    preferredName: '',
    nickname,
  };
}

export function buildFanTree(
  hub: HubData,
  rootPersonId: string,
  options: AdapterOptions,
): FanNodeDatum | null {
  const peopleById = new Map<string, HubPerson>(hub.people.map((p) => [p.id, p]));
  const familiesById = new Map<string, HubFamily>(hub.families.map((f) => [f.id, f]));
  const eventsById = new Map<string, HubEvent>((hub.events ?? []).map((e) => [e.id, e]));
  const placesById = new Map<string, HubPlace>((hub.places ?? []).map((p) => [p.id, p]));

  const resolveEvent = (ref: string | HubEvent): HubEvent | undefined =>
    typeof ref === 'string' ? eventsById.get(ref) : ref;
  const resolvePlace = (ev: HubEvent | undefined): string => {
    if (!ev) return '';
    const pl = ev.place ?? (ev.placeId ? placesById.get(ev.placeId) : undefined);
    return pl?.name?.trim() || pl?.title?.trim() || '';
  };

  const resolveParents = (
    fam: HubFamily | undefined,
  ): { father: HubPerson | null; mother: HubPerson | null } => {
    if (!fam) return { father: null, mother: null };
    const p1 = fam.partner1Id ? (peopleById.get(fam.partner1Id) ?? null) : null;
    const p2 = fam.partner2Id ? (peopleById.get(fam.partner2Id) ?? null) : null;
    if (p1 && p2) {
      if (p1.sex === 'M' && p2.sex !== 'M') return { father: p1, mother: p2 };
      if (p1.sex === 'F' && p2.sex !== 'F') return { father: p2, mother: p1 };
      if (p2.sex === 'M' && p1.sex !== 'M') return { father: p2, mother: p1 };
      return { father: p1, mother: p2 };
    }
    if (p1) return p1.sex === 'F' ? { father: null, mother: p1 } : { father: p1, mother: null };
    if (p2) return p2.sex === 'M' ? { father: p2, mother: null } : { father: null, mother: p2 };
    return { father: null, mother: null };
  };

  const getMarriageInfo = (fam: HubFamily | undefined, generation: number) => {
    if (!fam) return { short: '', full: '', place: '' };
    const marr = fam.events.map(resolveEvent).find((e) => e?.type === 'MARR');
    if (!marr) return { short: '', full: '', place: '' };
    const full = formatDateFull(marr.date, options.locale);
    const year = formatYear(marr.date);
    const place = resolvePlace(marr);
    // Match upstream precision: full date for detailed gens, year-only from gen 7+, hidden gen 9+
    let short = '';
    if (generation < 9) {
      if (generation <= options.detailedDateGens && full) short = full;
      else if (year) short = year;
      else if (full) short = full;
    }
    return { short, full: full || year, place };
  };

  const makePersonData = (
    person: HubPerson,
    generation: number,
    parentFamily: HubFamily | undefined,
    ownMarriageFam?: HubFamily,
  ): FanPersonData => {
    const events = person.events.map(resolveEvent).filter((e): e is HubEvent => Boolean(e));
    const birthEv =
      events.find((e) => e.type === 'BIRT') ??
      events.find((e) => e.type === 'CHR' || e.type === 'BAPM');
    const deathEv =
      events.find((e) => e.type === 'DEAT') ??
      events.find((e) => e.type === 'BURI' || e.type === 'CREM');

    const birthYear = formatYear(birthEv?.date);
    const deathYear = formatYear(deathEv?.date);
    const birthFull = formatDateFull(birthEv?.date, options.locale);
    const deathFull = formatDateFull(deathEv?.date, options.locale);
    const birthPlaceFull = resolvePlace(birthEv);
    const deathPlaceFull = resolvePlace(deathEv);
    const isDead = Boolean(deathEv);

    const isDetailed = generation > 0 && generation <= options.detailedDateGens;
    const showPlacesInArc =
      options.showPlaces && (generation <= 0 || generation <= options.innerArcs + 1);

    const compact = compactLifetime(birthYear, deathYear, isDead);
    let timespan = compact;
    if (isDetailed || showPlacesInArc) {
      const bLine = buildEventLine(
        SYMBOL_BIRTH,
        isDetailed ? birthFull || birthYear : birthYear,
        showPlacesInArc ? shortenPlace(birthPlaceFull, options.placeLevels) : '',
      );
      const dLine = buildEventLine(
        SYMBOL_DEATH,
        isDetailed ? deathFull || deathYear : deathYear,
        showPlacesInArc ? shortenPlace(deathPlaceFull, options.placeLevels) : '',
      );
      const lines = [bLine, dLine].filter(Boolean);
      timespan = lines.length > 0 ? lines.join('\n') : isDead ? SYMBOL_DEATH : '';
    }

    const parentMarr = getMarriageInfo(parentFamily, generation);
    const firstSpouseFam =
      ownMarriageFam ??
      (person.spouseFamilyIds[0] ? familiesById.get(person.spouseFamilyIds[0]) : undefined);
    const ownMarr = getMarriageInfo(firstSpouseFam, Math.max(1, generation));

    const nameParts = splitNameParts(person);
    const altName =
      (person.alternateNames ?? [])
        .map((a) => a.full?.trim())
        .find((x): x is string => Boolean(x && x !== nameParts.full)) ?? '';

    const primaryMediaId = person.primaryMediaId ?? person.mediaIds[0];
    const thumbnail = primaryMediaId ? (options.mediaUrls.get(primaryMediaId) ?? '') : '';

    return {
      xref: person.id,
      url: '',
      updateUrl: person.id,
      generation,
      name: nameParts.full,
      firstNames: nameParts.firstNames,
      lastNames: nameParts.lastNames,
      preferredName: nameParts.preferredName,
      alternativeName: altName,
      isAltRtl: RTL_RE.test(altName),
      isNameRtl: RTL_RE.test(nameParts.full),
      nickname: nameParts.nickname,
      sex: person.sex === 'M' || person.sex === 'F' ? person.sex : 'U',
      timespan,
      compactTimespan: compact,
      thumbnail,
      silhouette: '',
      birth: birthYear,
      death: deathYear,
      marriageDate: ownMarr.short,
      marriageDateOfParents: parentMarr.short,
      birthDateFull: birthFull || birthYear,
      deathDateFull: deathFull || deathYear,
      marriageDateFull: ownMarr.full,
      birthPlace: birthPlaceFull,
      deathPlace: deathPlaceFull,
      marriagePlace: ownMarr.place,
    };
  };

  const rootPerson = peopleById.get(rootPersonId) ?? hub.people[0];
  if (!rootPerson) return null;

  const buildAncestorNode = (
    person: HubPerson,
    generation: number,
    path: Set<string>,
  ): FanNodeDatum => {
    const parentFam = person.parentFamilyIds[0]
      ? familiesById.get(person.parentFamilyIds[0])
      : undefined;
    const node: FanNodeDatum = {
      data: makePersonData(person, generation, parentFam),
    };

    if (generation < options.generations && parentFam) {
      const { father, mother } = resolveParents(parentFam);
      const parents: FanNodeDatum[] = [];
      const nextPath = new Set(path);
      nextPath.add(person.id);

      if (father && !nextPath.has(father.id)) {
        parents.push(buildAncestorNode(father, generation + 1, nextPath));
      }
      if (mother && !nextPath.has(mother.id)) {
        parents.push(buildAncestorNode(mother, generation + 1, nextPath));
      }
      if (parents.length > 0) {
        node.parents = parents;
      }
    }

    return node;
  };

  const rootNode = buildAncestorNode(rootPerson, 1, new Set());

  // Attach partners & children for the lower descendant sector when enabled
  if (options.showDescendants) {
    const partners: FanNodeDatum[] = [];
    const unassignedChildren: FanNodeDatum[] = [];

    const birthSortKey = (p: HubPerson): number => {
      const b = p.events
        .map(resolveEvent)
        .find((e) => e?.type === 'BIRT' || e?.type === 'CHR' || e?.type === 'BAPM');
      return b?.date?.year
        ? b.date.year * 10000 + (b.date.month ?? 0) * 100 + (b.date.day ?? 0)
        : 99999999;
    };

    for (const fid of rootPerson.spouseFamilyIds) {
      const fam = familiesById.get(fid);
      if (!fam) continue;
      const otherId = fam.partner1Id === rootPerson.id ? fam.partner2Id : fam.partner1Id;
      const partner = otherId ? peopleById.get(otherId) : undefined;
      const children = fam.childIds
        .map((cid) => peopleById.get(cid))
        .filter((c): c is HubPerson => Boolean(c))
        .sort((a, b) => birthSortKey(a) - birthSortKey(b));

      const childNodes = children.map((c) => ({
        data: makePersonData(c, 0, fam),
      }));

      if (partner) {
        const partnerNode: FanNodeDatum = {
          data: makePersonData(partner, 0, undefined, fam),
        };
        if (childNodes.length > 0) {
          partnerNode.children = childNodes;
        }
        partners.push(partnerNode);
      } else if (childNodes.length > 0) {
        unassignedChildren.push(...childNodes);
      }
    }

    if (partners.length > 0) {
      rootNode.partners = partners;
    }
    if (unassignedChildren.length > 0) {
      rootNode.unassignedChildren = unassignedChildren;
    }
  }

  return rootNode;
}
