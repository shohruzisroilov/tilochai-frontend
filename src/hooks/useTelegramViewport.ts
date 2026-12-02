import { useEffect } from 'react';

const KEYBOARD_THRESHOLD_PX = 120;

/**
 * Telegram Mini App WebView va mobil brauzerlarda viewport balandligi, safe-area
 * inset'lari hamda virtual klaviatura ochilgandagi o'zgarishlarni CSS tokenlariga
 * bog'laydi (--visual-vh, --keyboard-inset, --tg-safe-top, --tg-safe-bottom,
 * hamda html.keyboard-open klassi).
 */
export function useTelegramViewport() {
  useEffect(() => {
    const root = document.documentElement;
    const tg = window.Telegram?.WebApp as any;

    try {
      tg?.expand?.();
      // Telegram iOS/Android Mini App'larda pastga/yuqoriga scroll qilganda oynani yopib yubormasligi uchun
      tg?.disableVerticalSwipes?.();
    } catch {}

    let lastWidth = window.innerWidth;
    let baseHeight = window.innerHeight || 0;

    const isTextFieldFocused = () => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return false;
      if (el.isContentEditable) return true;
      if (el.tagName === 'TEXTAREA') return true;
      if (el.tagName === 'INPUT') {
        const type = ((el as HTMLInputElement).type || '').toLowerCase();
        return !['checkbox', 'radio', 'file', 'button', 'submit', 'reset', 'range'].includes(type);
      }
      return false;
    };

    const syncInsets = () => {
      const safeTop = Number(tg?.safeAreaInset?.top || 0);
      const contentTop = Number(tg?.contentSafeAreaInset?.top || 0);
      const safeBottom = Number(tg?.safeAreaInset?.bottom || 0);
      const contentBottom = Number(tg?.contentSafeAreaInset?.bottom || 0);

      root.style.setProperty('--tg-safe-top', `${Math.max(0, safeTop + contentTop)}px`);
      root.style.setProperty('--tg-safe-bottom', `${Math.max(0, safeBottom + contentBottom)}px`);
    };

    const syncViewport = () => {
      const vv = window.visualViewport;
      const vvHeight = vv ? Math.round(vv.height) : window.innerHeight;
      const offsetTop = vv ? Math.round(vv.offsetTop) : 0;
      const textFocused = isTextFieldFocused();

      // Orientatsiya yoki oyna kengligi o'zgarsa (portrait <-> landscape / desktop resize),
      // eski balandlikni qayta hisoblaymiz, aks holda landscape rejim klaviatura deb o'ylanadi.
      if (window.innerWidth !== lastWidth || !textFocused || vvHeight > baseHeight) {
        lastWidth = window.innerWidth;
        baseHeight = Math.max(window.innerHeight, vvHeight);
      }

      const vvDelta = vv ? Math.max(0, window.innerHeight - vvHeight - offsetTop) : 0;
      const baseDelta = Math.max(0, baseHeight - vvHeight - offsetTop);
      const keyboardInset = vvDelta > 40 ? vvDelta : textFocused ? baseDelta : 0;
      const isKeyboardOpen =
        vvDelta >= KEYBOARD_THRESHOLD_PX || (textFocused && keyboardInset > 40);

      // On iOS Telegram WebView, visualViewport.height can exceed window.innerHeight /
      // tg.viewportStableHeight, making 100% containers taller than the visible area
      // and preventing inner scroll containers from scrolling.
      const tgStable = Number(tg?.viewportStableHeight || 0);
      const visibleHeight = isKeyboardOpen
        ? vvHeight
        : Math.min(
            window.innerHeight || vvHeight,
            vvHeight,
            tgStable > 100 ? Math.round(tgStable) : Infinity
          );

      root.style.setProperty('--visual-vh', `${visibleHeight}px`);
      root.style.setProperty('--visual-top', `${offsetTop}px`);
      root.style.setProperty('--keyboard-inset', `${keyboardInset}px`);
      root.classList.toggle('keyboard-open', Boolean(isKeyboardOpen));
    };

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return;
      if (tag === 'INPUT') {
        const type = ((target as HTMLInputElement).type || '').toLowerCase();
        if (type === 'checkbox' || type === 'radio' || type === 'file' || type === 'button' || type === 'submit') {
          return;
        }
      }
      syncViewport();
      window.setTimeout(() => {
        syncViewport();
        try {
          target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        } catch {}
      }, 240);
    };

    const handleFocusOut = () => {
      window.setTimeout(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active || (active.tagName !== 'INPUT' && active.tagName !== 'TEXTAREA')) {
          syncViewport();
        }
      }, 150);
    };

    syncInsets();
    syncViewport();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    tg?.onEvent?.('viewportChanged', syncViewport);
    tg?.onEvent?.('safeAreaChanged', syncInsets);
    tg?.onEvent?.('contentSafeAreaChanged', syncInsets);

    return () => {
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      tg?.offEvent?.('viewportChanged', syncViewport);
      tg?.offEvent?.('safeAreaChanged', syncInsets);
      tg?.offEvent?.('contentSafeAreaChanged', syncInsets);
      root.classList.remove('keyboard-open');
    };
  }, []);
}

export default useTelegramViewport;
