import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveLang } from '../src/i18n/index.js';

describe('resolveLang', () => {
  it("avto: A1–A2 o'zbekcha, B1 dan inglizcha", () => {
    assert.equal(resolveLang('auto', 1), 'uz');
    assert.equal(resolveLang('auto', 2), 'uz');
    assert.equal(resolveLang('auto', 3), 'en');
    assert.equal(resolveLang('auto', 6), 'en');
  });
  it("daraja noma'lum bo'lsa o'zbekcha", () => {
    assert.equal(resolveLang('auto', undefined), 'uz');
  });
  it("qo'lda tanlangan til ustun", () => {
    assert.equal(resolveLang('en', 1), 'en');
    assert.equal(resolveLang('uz', 6), 'uz');
  });
});
