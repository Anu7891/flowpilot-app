'use client';
/**
 * Reusable modal dialog. Replaces the modal-scrim/modal markup that was copy
 * pasted across screens. Adds what those inline copies lacked: Escape-to-close,
 * scrim-click-close, body-scroll lock, focus trap and proper dialog a11y.
 *
 * Content goes inside — including <form>, since submit still works through it.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { useDialogFocus } from './useDialogFocus';

export default function Modal({
  onClose,
  children,
  labelledBy,
}: {
  onClose: () => void;
  children: ReactNode;
  /** id of the heading inside, for aria-labelledby. */
  labelledBy?: string;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  useDialogFocus(dialog, onClose);
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // lock background scroll while open
    return () => { document.body.style.overflow = prevOverflow; };
  }, []);

  return (
    <div className="modal-scrim" onClick={onClose}>
      <div ref={dialog} tabIndex={-1} className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
