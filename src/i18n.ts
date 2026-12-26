/*!
 * Webtrees Fan Chart — Localization strings
 * Ported from magicsunday/webtrees-fan-chart
 * Copyright (C) Rico Sonntag <mail@ricosonntag.de>
 * Licensed under the GNU General Public License v3.0 or later.
 */

export interface FanStrings {
  title: string;
  secLayout: string;
  secColors: string;
  secDetails: string;
  fGens: string;
  fAngle: string;
  fDescendants: string;
  fHideEmpty: string;
  fFamilyColors: string;
  fDisplayMode: string;
  optNamesImages: string;
  optNamesOnly: string;
  optImagesOnly: string;
  fMarriages: string;
  fPlaces: string;
  fPlaceLevels: string;
  optPlaceFull: string;
  optPlace1: string;
  optPlace2: string;
  optPlace3: string;
  fDetailedDates: string;
  optYearsOnly: string;
  optUpToGen: (n: number) => string;
  recenterBtn: string;
  empty: string;
  loadError: string;
  zoomIn: string;
  zoomOut: string;
  center: string;
  zoomControls: string;
}

/** Returns localized UI strings for Polish, German, or English fallback. */
export function getStrings(locale: string): FanStrings {
  if (locale.startsWith('pl')) {
    return {
      title: 'Wachlarz Webtrees',
      secLayout: 'Układ wachlarza',
      secColors: 'Kolory i wygląd',
      secDetails: 'Daty i miejsca',
      fGens: 'Pokolenia',
      fAngle: 'Kąt wachlarza',
      fDescendants: 'Pokaż partnerów i dzieci',
      fHideEmpty: 'Ukryj puste segmenty',
      fFamilyColors: 'Kolory linii rodzinnych',
      fDisplayMode: 'Tryb wyświetlania',
      optNamesImages: 'Imiona i zdjęcia',
      optNamesOnly: 'Tylko imiona',
      optImagesOnly: 'Tylko zdjęcia',
      fMarriages: 'Daty ślubów rodziców i partnerów',
      fPlaces: 'Pokaż miejsca w segmentach',
      fPlaceLevels: 'Szczegółowość miejsc',
      optPlaceFull: 'Pełna nazwa',
      optPlace1: '1 poziom (miejscowość)',
      optPlace2: '2 poziomy',
      optPlace3: '3 poziomy',
      fDetailedDates: 'Pełne daty (DD.MM.RRRR)',
      optYearsOnly: 'Tylko lata',
      optUpToGen: (n) => `Do pokolenia ${n}`,
      recenterBtn: 'Ustaw jako osobę główną',
      empty: 'Wybierz osobę, aby wyświetlić wachlarz przodków.',
      loadError: 'Nie udało się wczytać danych z bieżącego źródła.',
      zoomIn: 'Powiększ',
      zoomOut: 'Pomniejsz',
      center: 'Wyśrodkuj widok',
      zoomControls: 'Sterowanie powiększeniem',
    };
  }
  if (locale.startsWith('de')) {
    return {
      title: 'Webtrees Fächerdiagramm',
      secLayout: 'Fächer-Layout',
      secColors: 'Farben & Darstellung',
      secDetails: 'Daten & Orte',
      fGens: 'Generationen',
      fAngle: 'Öffnungswinkel',
      fDescendants: 'Partner & Kinder anzeigen',
      fHideEmpty: 'Leere Segmente ausblenden',
      fFamilyColors: 'Familienfarben anzeigen',
      fDisplayMode: 'Anzeigemodus',
      optNamesImages: 'Namen und Bilder',
      optNamesOnly: 'Nur Namen',
      optImagesOnly: 'Nur Bilder',
      fMarriages: 'Heiratsdaten anzeigen',
      fPlaces: 'Orte in Segmenten anzeigen',
      fPlaceLevels: 'Ortsdetails',
      optPlaceFull: 'Vollständiger Name',
      optPlace1: '1 Ebene (Ort)',
      optPlace2: '2 Ebenen',
      optPlace3: '3 Ebenen',
      fDetailedDates: 'Vollständige Daten',
      optYearsOnly: 'Nur Jahre',
      optUpToGen: (n) => `Bis Generation ${n}`,
      recenterBtn: 'Diagramm für diese Person anzeigen',
      empty: 'Wählen Sie eine Person für das Fächerdiagramm.',
      loadError: 'Daten konnten nicht aus der aktuellen Quelle geladen werden.',
      zoomIn: 'Vergrößern',
      zoomOut: 'Verkleinern',
      center: 'Ansicht zentrieren',
      zoomControls: 'Zoom-Steuerung',
    };
  }
  return {
    title: 'Webtrees Fan Chart',
    secLayout: 'Fan Layout',
    secColors: 'Colors & Appearance',
    secDetails: 'Dates & Places',
    fGens: 'Generations',
    fAngle: 'Fan size (degrees)',
    fDescendants: 'Show partners & children',
    fHideEmpty: 'Hide empty segments',
    fFamilyColors: 'Show family branch colors',
    fDisplayMode: 'Display mode',
    optNamesImages: 'Names and images',
    optNamesOnly: 'Names only',
    optImagesOnly: 'Images only',
    fMarriages: 'Show marriage dates',
    fPlaces: 'Show places in arcs',
    fPlaceLevels: 'Place detail level',
    optPlaceFull: 'Full place name',
    optPlace1: 'Lowest 1 level',
    optPlace2: 'Lowest 2 levels',
    optPlace3: 'Lowest 3 levels',
    fDetailedDates: 'Detailed birth/death dates',
    optYearsOnly: 'Years only',
    optUpToGen: (n) => `Up to generation ${n}`,
    recenterBtn: 'Show chart for this person',
    empty: 'Select a person to render the Webtrees fan chart.',
    loadError: 'Could not load ancestor data from the current source.',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    center: 'Reset view',
    zoomControls: 'Zoom controls',
  };
}
