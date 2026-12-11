import { useEffect } from 'react';

const activeOverlays = new Set();

function syncBodyClass() {
  if (typeof document === 'undefined') return;
  document.body.classList.toggle('overlay-open', activeOverlays.size > 0);
}

/**
 * Adds/removes an overlay key so `body.overlay-open` accurately reflects
 * whether any drawer, sheet, or modal is currently open.
 */
export default function useOverlayClass(key, isOpen) {
  useEffect(() => {
    if (isOpen) {
      activeOverlays.add(key);
    } else {
      activeOverlays.delete(key);
    }
    syncBodyClass();

    return () => {
      activeOverlays.delete(key);
      syncBodyClass();
    };
  }, [key, isOpen]);
}

