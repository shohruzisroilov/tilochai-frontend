import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TRANSLATIONS, DEFAULT_LANG, SUPPORTED_LANGS } from '../src/i18n/translations.js';

describe('Frontend i18n Translations', () => {
  it('should have supported languages array containing default language', () => {
    assert.equal(Array.isArray(SUPPORTED_LANGS), true);
    assert.equal(SUPPORTED_LANGS.includes(DEFAULT_LANG), true);
  });

  it('should contain core translation keys in English locale', () => {
    const en = TRANSLATIONS.en;
    assert.ok(en, 'English translation object should exist');
    assert.equal(en['nav.invite'], 'Invite');
    assert.equal(en['nav.profile'], 'Profile');
    assert.equal(en['home.getPremium'], 'Get Premium');
  });

  // Ishlatilmagan kalitlar 2026-12-01 da tozalangan. Kodda t('kalit') bo'lib, lug'atda yo'q
  // bo'lsa foydalanuvchi ekranda kalitning o'zini ko'radi, shuning uchun bu tekshiriladi.
  it("koddagi har bir t('...') kaliti lug'atda bor", () => {
    const walk = (d: string): string[] =>
      readdirSync(d).flatMap((f) => {
        const p = join(d, f);
        if (statSync(p).isDirectory()) return walk(p);
        return /\.tsx?$/.test(f) ? [p] : [];
      });
    const missing = new Set<string>();
    for (const file of walk(fileURLToPath(new URL('../src', import.meta.url)))) {
      for (const m of readFileSync(file, 'utf8').matchAll(/\bt\('([\w.]+)'/g)) {
        if (!(m[1] in TRANSLATIONS.en)) missing.add(m[1]);
      }
    }
    assert.deepEqual([...missing], []);
  });
});

describe("O'zbekcha interfeys", () => {
  it("o'zbekcha lug'atdagi har bir kalit inglizchada ham bor (xato yozilgan kalit yo'q)", () => {
    const extra = Object.keys(TRANSLATIONS.uz).filter((k) => !(k in TRANSLATIONS.en));
    assert.deepEqual(extra, []);
  });

  it("o'zbekcha matnlar {o'zgaruvchi}larni inglizcha bilan bir xil saqlaydi", () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) || []).sort().join(',');
    for (const [k, v] of Object.entries(TRANSLATIONS.uz)) {
      assert.equal(vars(v), vars(TRANSLATIONS.en[k]), k);
    }
  });
});
