'use client';
/**
 * Keyboard behaviour every dialog needs: move focus in on open, keep Tab inside,
 * close on Escape, and hand focus back to whatever opened it.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Open dialogs, innermost last: only that one reacts to keys.
const stack: HTMLElement[] = [];

export function useDialogFocus(ref: RefObject<HTMLElement>, onClose: () => void) {
  // Read during the first render: an autoFocus child steals focus before effects run.
  const [opener] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)));
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    stack.push(dialog);
    if (!dialog.contains(document.activeElement)) dialog.focus();

    function onKey(e: KeyboardEvent) {
      if (!dialog || stack[stack.length - 1] !== dialog || e.isComposing) return;
      if (e.key === 'Escape') {
        // Blur first so fields that save on blur don't lose what was typed.
        (document.activeElement as HTMLElement | null)?.blur();
        close.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      const at = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && at <= 0) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === -1 || at === items.length - 1)) { e.preventDefault(); first.focus(); }
    }

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(dialog), 1);
      // A board card that changed column is a new element: find it by its task id.
      const taskId = opener?.dataset.taskId;
      const target = opener?.isConnected ? opener : taskId ? document.querySelector<HTMLElement>(`[data-task-id="${taskId}"]`) : null;
      target?.focus();
    };
  }, [ref, opener]);
}
