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

function micErrorMessage(err: any) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return translate(undefined, 'mic.denied');
    case 'NotFoundError':
    case 'OverconstrainedError':
      return translate(undefined, 'mic.notFound');
    case 'NotReadableError':
    case 'AbortError':
      return translate(undefined, 'mic.busy');
    default:
      return translate(undefined, 'mic.unsupported');
  }
}

export async function ensureMicPermission(): Promise<boolean> {
  warmAudio();
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw Object.assign(new Error('mediaDevices unavailable'), { name: 'UnsupportedError' });
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch (err: any) {
    console.warn('Microphone error:', err?.name, err?.message);
    const errMsg = micErrorMessage(err);
    useAppStore.getState().setMicErrorModal({ isOpen: true, errorMsg: errMsg });
    return false;
  }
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
      if (!(await ensureMicPermission())) return;
      if (useAppStore.getState().matchingStatus === 'searching') return;

      const { partnerPref, minLevel, maxLevel } = useAppStore.getState();
      useAppStore.getState().setNoPartnerYet(false);
      useAppStore.getState().setMatchingStatus('searching');
      trackEvent('match_start', { minLevel: minLevel || 1, maxLevel: maxLevel || 6 });
      startMatching(partnerPref || 'any', minLevel || 1, maxLevel || 6);

      clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        if (useAppStore.getState().matchingStatus === 'searching') {
          useAppStore.getState().setMatchingStatus('timeout');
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
