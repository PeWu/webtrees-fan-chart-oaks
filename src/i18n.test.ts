import { describe, expect, it } from 'vitest';
import { getStrings, LOCALES, resolveLocale, SUPPORTED_LOCALES } from './i18n.js';
import { buildSettingsSchema } from './settings.js';

const EXPECTED_LOCALES = [
  'bg',
  'cs',
  'de',
  'en',
  'es',
  'fi',
  'fr',
  'hu',
  'it',
  'nl',
  'pl',
  'pt',
  'ru',
  'sv',
  'uk',
] as const;

describe('i18n', () => {
  it('supports all 15 expected locales', () => {
    expect([...SUPPORTED_LOCALES]).toEqual([...EXPECTED_LOCALES]);
    expect(Object.keys(LOCALES).sort()).toEqual([...EXPECTED_LOCALES]);
  });

  it('resolves exact, regional, POSIX, and fallback locale tags', () => {
    for (const locale of EXPECTED_LOCALES) {
      expect(resolveLocale(locale)).toBe(locale);
      expect(getStrings(locale)).toBe(LOCALES[locale]);
    }

    expect(resolveLocale('fr-FR')).toBe('fr');
    expect(resolveLocale('pt_BR')).toBe('pt');
    expect(resolveLocale('uk_UA.UTF-8')).toBe('uk');
    expect(resolveLocale('de_DE@euro')).toBe('de');
    expect(resolveLocale('  PL-pl  ')).toBe('pl');
    expect(resolveLocale('zh-CN')).toBe('en');
    expect(resolveLocale('')).toBe('en');
    expect(resolveLocale(undefined)).toBe('en');
    expect(resolveLocale('toString')).toBe('en');
    expect(resolveLocale('__proto__')).toBe('en');
    expect(getStrings('ja-JP')).toBe(LOCALES.en);
  });

  it('has exact key, type, non-empty value, and placeholder parity with English', () => {
    const en = LOCALES.en;
    const enKeys = Object.keys(en).sort();

    for (const locale of SUPPORTED_LOCALES) {
      const strings = LOCALES[locale];
      expect(Object.keys(strings).sort()).toEqual(enKeys);

      for (const key of enKeys as (keyof typeof en)[]) {
        expect(typeof strings[key]).toBe(typeof en[key]);
        if (typeof en[key] === 'string') {
          const val = strings[key] as string;
          expect(val.trim().length, `${locale}.${key} should be non-empty`).toBeGreaterThan(0);
        }
      }

      for (const n of [1, 2, 3, 4]) {
        const label = strings.optUpToGen(n);
        expect(
          label.trim().length,
          `${locale}.optUpToGen(${n}) should be non-empty`,
        ).toBeGreaterThan(0);
        expect(label, `${locale}.optUpToGen(${n}) should include ${n}`).toContain(String(n));
      }

      if (locale !== 'en') {
        expect(strings.title).not.toBe(en.title);
        expect(strings.empty).not.toBe(en.empty);
        expect(strings.loadError).not.toBe(en.loadError);
      }

      const schema = buildSettingsSchema(locale);
      expect(schema.sections).toHaveLength(3);
      for (const section of schema.sections) {
        expect(section.title.trim().length).toBeGreaterThan(0);
        for (const field of section.fields) {
          expect(field.label.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
});
