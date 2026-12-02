import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import useAppStore from '../src/store/useAppStore.js';

describe('Frontend App Store (Zustand)', () => {
  it('should initialize with default store values', () => {
    const state = useAppStore.getState();
    assert.equal(state.screen, 'onboarding');
    assert.equal(state.user, null);
    assert.equal(state.isAuthLoading, true);
    assert.equal(state.partnerPref, 'any');
  });

  it('should update screen state when navigate action is called', () => {
    useAppStore.getState().navigate('profile', { tab: 'settings' });
    const state = useAppStore.getState();
    assert.equal(state.screen, 'profile');
    assert.deepEqual(state.screenParams, { tab: 'settings' });
  });

  it('should update user state when setUser action is called', () => {
    const mockUser = { id: 'usr_123', displayName: 'Test User', isPremium: false };
    useAppStore.getState().setUser(mockUser as any);
    const state = useAppStore.getState();
    assert.deepEqual(state.user, mockUser as any);
  });

  it('should update partner preference when setPartnerPref is called', () => {
    useAppStore.getState().setPartnerPref('female');
    const state = useAppStore.getState();
    assert.equal(state.partnerPref, 'female');
  });

  it('should update level range, incoming call invite, and friends refresh counter', () => {
    const store = useAppStore.getState();
    const before = store.friendsRefreshKey;
    store.setLevelRange(2, 5);
    store.setIncomingCallInvite({
      roomCode: 'fr_abc',
      from: { id: 'u2', displayName: 'Ali', level: 4 },
    });
    store.bumpFriendsRefresh();

    const next = useAppStore.getState();
    assert.equal(next.minLevel, 2);
    assert.equal(next.maxLevel, 5);
    assert.equal(next.incomingCallInvite?.roomCode, 'fr_abc');
    assert.equal(next.friendsRefreshKey, before + 1);
  });

  it('should clear active call session and LiveKit credentials on clearSession', () => {
    const store = useAppStore.getState();
    store.setSession({ id: 's1', user1_id: 1, user2_id: 2 });
    store.setLivekitCredentials('tok', 'wss://lk.example.com');
    store.setCallActive(true);
    store.setPartnerConnected(true);

    store.clearSession();

    const next = useAppStore.getState();
    assert.equal(next.session, null);
    assert.equal(next.livekitToken, null);
    assert.equal(next.livekitUrl, null);
    assert.equal(next.isCallActive, false);
    assert.equal(next.partnerConnected, false);
  });

  it('should store appError and action type for reopen/open_telegram flows', () => {
    useAppStore.getState().setAppError('Session expired', 'reopen');
    const next = useAppStore.getState();
    assert.equal(next.appError, 'Session expired');
    assert.equal(next.appErrorAction, 'reopen');
  });

  it('should track meLoaded and clear transient session state on resetSessionState', () => {
    const store = useAppStore.getState();
    store.setMeLoaded(true);
    store.setUser({ id: 'u1', displayName: 'Aziza' } as any);
    store.setSession({ id: 's1', user1_id: 1, user2_id: 2 });
    store.setCallActive(true);
    assert.equal(useAppStore.getState().meLoaded, true);

    store.resetSessionState();
    const cleared = useAppStore.getState();
    assert.equal(cleared.user, null);
    assert.equal(cleared.session, null);
    assert.equal(cleared.isCallActive, false);
    assert.equal(cleared.homeLoaded, false);
    assert.equal(cleared.meLoaded, false);
  });
});
