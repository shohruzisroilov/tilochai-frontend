import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TRANSLATIONS } from '../src/i18n/translations.js';
import { translate } from '../src/i18n/index.js';

const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.tsx?$/.test(f) ? [p] : [];
  });

const SRC = fileURLToPath(new URL('../src', import.meta.url));

describe('Interfeys matnlari (faqat inglizcha)', () => {
  it('asosiy kalitlar bor', () => {
    assert.equal(TRANSLATIONS['nav.invite'], 'Invite');
    assert.equal(TRANSLATIONS['nav.profile'], 'Profile');
    assert.equal(TRANSLATIONS['home.getPremium'], 'Get Premium');
  });

  it('translate {o\'zgaruvchi}ni qo\'yadi, noma\'lum kalit o\'zi qaytadi', () => {
    assert.equal(translate('rep.title', { name: 'Aziza' }), 'Report Aziza');
    assert.equal(translate('no.such.key'), 'no.such.key');
  });

  // Ishlatilmagan kalitlar 2026-12-01 da tozalangan. Kodda t('kalit') bo'lib, lug'atda yo'q
  // bo'lsa foydalanuvchi ekranda kalitning o'zini ko'radi, shuning uchun bu tekshiriladi.
  it("koddagi har bir t('...') kaliti lug'atda bor", () => {
    const missing = new Set<string>();
    for (const file of walk(SRC)) {
      for (const m of readFileSync(file, 'utf8').matchAll(/\bt\('([\w.]+)'/g)) {
        if (!(m[1] in TRANSLATIONS)) missing.add(m[1]);
      }
    }
    assert.deepEqual([...missing], []);
  });

  // Ilova 2026-12-01 dan faqat inglizcha. Ochiq landing (PublicLanding) Telegram'dan tashqaridagi
  // o'zbek tilli mehmonlar va qidiruv tizimlari uchun alohida, u bu tekshiruvga kirmaydi.
  it("ilova ichida o'zbekcha interfeys qoldig'i yo'q", () => {
    const leftovers: string[] = [];
    for (const file of walk(SRC)) {
      if (/PublicLanding\.tsx$/.test(file)) continue;
      const src = readFileSync(file, 'utf8');
      if (/\btr(Now)?\(|useTr\b|i18n\/uz|i18n\/messages/.test(src)) leftovers.push(file);
    }
    assert.deepEqual(leftovers, []);
  });
});
