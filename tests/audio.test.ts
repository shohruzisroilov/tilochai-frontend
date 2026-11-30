import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  getSoundSettings,
  isSoundEnabled,
  setSoundEnabled,
  stopAllCallLoops,
  updateSoundSettings,
} from '../src/utils/audio.js';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('Audio Manager & Sound Settings', () => {
  beforeEach(() => {
    (globalThis as any).localStorage = createMemoryStorage();
  });

  it('defaults to all sound categories enabled at 85% volume', () => {
    assert.deepEqual(getSoundSettings(), {
      uiSounds: true,
      callSounds: true,
      notificationSounds: true,
      masterVolume: 0.85,
    });
    assert.equal(isSoundEnabled(), true);
  });

  // Balandlik slayderi olib tashlangan: saqlangan balandlik o'qilmaydi, aks holda uni 0 ga
  // tushirgan foydalanuvchi ovozni qaytara olmasdi.
  it('persists per-category toggles and ignores a stored volume', () => {
    updateSoundSettings({ uiSounds: false, masterVolume: 0 });
    assert.deepEqual(getSoundSettings(), {
      uiSounds: false,
      callSounds: true,
      notificationSounds: true,
      masterVolume: 0.85,
    });
    assert.equal(isSoundEnabled(), true);
  });

  it('toggles all categories via setSoundEnabled and safely stops loops', () => {
    setSoundEnabled(false);
    assert.equal(isSoundEnabled(), false);
    assert.equal(getSoundSettings().callSounds, false);
    setSoundEnabled(true);
    assert.equal(isSoundEnabled(), true);
    assert.doesNotThrow(() => stopAllCallLoops());
  });
});
