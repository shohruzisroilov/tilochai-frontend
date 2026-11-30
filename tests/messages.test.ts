import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { localizeMessage } from '../src/i18n/messages.js';

describe('localizeMessage', () => {
  it("o'zbekcha interfeysda ma'lum xabarni tarjima qiladi", () => {
    assert.equal(localizeMessage('Friend request sent!', 'uz'), "Do'stlik so'rovi yuborildi!");
  });
  it("o'zgaruvchili xabarlar (band do'st)", () => {
    assert.equal(localizeMessage('Aziza is busy right now', 'uz'), 'Aziza hozir band');
    assert.equal(localizeMessage('Your friend is busy right now', 'uz'), "Do'stingiz hozir band");
  });
  it("do'stlik bildirishnomalari", () => {
    assert.equal(localizeMessage('Aziza sent you a friend request', 'uz'), "Aziza sizga do'stlik so'rovi yubordi");
    assert.equal(localizeMessage('Aziza is now your friend!', 'uz'), "Aziza endi do'stingiz!");
  });
  it("inglizcha interfeysda va noma'lum xabarda o'zgarmaydi", () => {
    assert.equal(localizeMessage('Friend request sent!', 'en'), 'Friend request sent!');
    assert.equal(localizeMessage('Some new server error', 'uz'), 'Some new server error');
  });
});
