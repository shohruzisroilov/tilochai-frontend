import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDailyQuota, getLevelCode, LEVEL_CODES } from '../src/lib/utils.js';

describe('getDailyQuota', () => {
  it('defaults to 15 minutes when user has not talked today', () => {
    const q = getDailyQuota({ id: 'u1', isPremium: false, dailyMinutes: 0, bonusMinutes: 0 });
    assert.equal(q.isPremium, false);
    assert.equal(q.dailyLimit, 15);
    assert.equal(q.isUnlimited, false);
    assert.equal(q.availableMinutes, 15);
  });

  it('subtracts used minutes and adds bonus minutes', () => {
    const q = getDailyQuota({
      id: 'u2',
      isPremium: false,
      dailyLimit: 15,
      dailyMinutes: 6,
      bonusMinutes: 15,
    });
    assert.equal(q.isUnlimited, false);
    assert.equal(q.availableMinutes, 24);
  });

  it('treats dailyLimit <= 0 as unlimited instead of 0 minutes left', () => {
    const q = getDailyQuota({
      id: 'u3',
      isPremium: false,
      dailyLimit: 0,
      dailyMinutes: 0,
      availableMinutes: 0,
    });
    assert.equal(q.isUnlimited, true);
    assert.equal(q.availableMinutes, Infinity);
  });

  it('treats premium users as unlimited even when availableMinutes is null from JSON', () => {
    const q = getDailyQuota({
      id: 'u4',
      isPremium: true,
      dailyLimit: 15,
      availableMinutes: null as any,
    });
    assert.equal(q.isPremium, true);
    assert.equal(q.isUnlimited, true);
    assert.equal(q.availableMinutes, Infinity);
  });
});

describe('getLevelCode', () => {
  it('maps CEFR numeric levels 1..6 to A1..C2', () => {
    assert.equal(LEVEL_CODES[1], 'A1');
    assert.equal(getLevelCode(4), 'B2');
    assert.equal(getLevelCode(6), 'C2');
  });

  it('returns fallback when level is null, undefined, or out of range', () => {
    assert.equal(getLevelCode(null), 'B1');
    assert.equal(getLevelCode(undefined, 'A1'), 'A1');
    assert.equal(getLevelCode(99), 'B1');
  });
});
