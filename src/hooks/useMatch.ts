import { useEffect, useRef, useCallback } from 'react';
import useAppStore from '../store/useAppStore';
import { useSocket } from './useSocket';
import { translate } from '../i18n';
import { warmAudio } from '../utils/audio';
import { trackEvent } from '../api/endpoints';

// 2 daqiqa: foydalanuvchilar hali kam, qidiruv boshlanganda server boshqalarga "kimdir
// gaplashmoqchi" signalini yuboradi va ularga kelish uchun vaqt kerak. 35 soniyada ko'pincha
// hech kim ulgurmasdi va qidiruv "hamma band" bilan tugardi (docs/dizayn/audit.md).
const MATCH_TIMEOUT_MS = 120_000;

let micGrantedInSession = false;

export function markMicPermissionGranted() {
  micGrantedInSession = true;
}

function micErrorMessage(err: any) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return translate('mic.denied');
    case 'NotFoundError':
    case 'OverconstrainedError':
      return translate('mic.notFound');
    case 'NotReadableError':
    case 'AbortError':
      return translate('mic.busy');
    default:
      return translate('mic.unsupported');
  }
}

async function queryMicPermissionState(): Promise<PermissionState | null> {
  try {
    if (!navigator.permissions?.query) return null;
    const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    return status.state;
  } catch {
    return null;
  }
}

export async function ensureMicPermission(): Promise<boolean> {
  warmAudio();
  if (!navigator.mediaDevices?.getUserMedia) {
    const errMsg = micErrorMessage({ name: 'UnsupportedError' });
    useAppStore.getState().setMicErrorModal({ isOpen: true, errorMsg: errMsg });
    return false;
  }

  const permState = await queryMicPermissionState();
  if (permState === 'granted') {
    micGrantedInSession = true;
    return true;
  }
  if (permState === 'denied') {
    micGrantedInSession = false;
    useAppStore.getState().setMicErrorModal({ isOpen: true, errorMsg: translate('mic.denied') });
    return false;
  }
  if (micGrantedInSession) {
    return true;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      micGrantedInSession = true;
      return true;
    } catch (err: any) {
      const transient = err?.name === 'NotReadableError' || err?.name === 'AbortError';
      if (transient && attempt === 0) {
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      micGrantedInSession = false;
      console.warn('Microphone error:', err?.name, err?.message);
      const errMsg = micErrorMessage(err);
      useAppStore.getState().setMicErrorModal({ isOpen: true, errorMsg: errMsg });
      return false;
    }
  }
  return false;
}

export function useMatch() {
  const matchingStatus = useAppStore((s) => s.matchingStatus);
  const { startMatching, cancelMatching } = useSocket();
  const timeoutRef = useRef<any>(null);
  const startingRef = useRef(false);

  const startSearch = useCallback(async () => {
    if (startingRef.current || useAppStore.getState().matchingStatus === 'searching') return;
    startingRef.current = true;
    try {
      if (!(await ensureMicPermission())) {
        useAppStore.getState().setMatchingStatus('idle');
        return;
      }
      if (useAppStore.getState().matchingStatus === 'searching') return;

      const { partnerPref, minLevel, maxLevel, topRated } = useAppStore.getState();
      useAppStore.getState().setNoPartnerYet(false);
      useAppStore.getState().setMatchingStatus('searching');
      trackEvent('match_start', { minLevel: minLevel || 1, maxLevel: maxLevel || 6 });
      startMatching(partnerPref || 'any', minLevel || 1, maxLevel || 6, Boolean(topRated));

      clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        const st = useAppStore.getState();
        if (st.screen === 'matching' && st.matchingStatus === 'searching' && !st.screenParams?.roomCode) {
          st.setMatchingStatus('timeout');
          cancelMatching();
        }
      }, MATCH_TIMEOUT_MS);
    } finally {
      startingRef.current = false;
    }
  }, [startMatching, cancelMatching]);

  const cancel = useCallback(() => {
    clearTimeout(timeoutRef.current);
    cancelMatching();
    useAppStore.getState().setMatchingStatus('idle');
    useAppStore.getState().navigate('home');
  }, [cancelMatching]);

  useEffect(() => {
    if (matchingStatus === 'matched' || matchingStatus === 'idle') {
      clearTimeout(timeoutRef.current);
    }
  }, [matchingStatus]);

  useEffect(() => {
    return () => clearTimeout(timeoutRef.current);
  }, []);

  return { matchingStatus, startSearch, cancel };
}
