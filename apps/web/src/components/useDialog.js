import { useEffect, useRef } from 'react';
export default function useDialog(open, selector, onClose) {
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const panel = document.querySelector(selector);
    if (!panel) return;
    const previous = document.activeElement;
    const focusable = () => [...panel.querySelectorAll('button:not(:disabled),input,select,textarea,a[href],[tabindex="0"]')].filter(el => el.getClientRects().length);
    focusable()[0]?.focus();
    function key(event) {
      if (event.key === 'Escape') { event.stopPropagation(); close.current(); }
      if (event.key !== 'Tab') return;
      const elements = focusable(), first = elements[0], last = elements.at(-1);
      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
    }
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); previous?.focus(); };
  }, [open, selector]);
}
