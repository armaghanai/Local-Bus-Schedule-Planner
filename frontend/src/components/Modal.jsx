import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// Shared dialog shell: closes on Escape or backdrop click, and returns focus afterwards
export default function Modal({ label, onClose, children }) {
  const boxRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement;
    boxRef.current.focus();
    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);

  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={boxRef}>
        {children}
      </div>
    </div>,
    document.body
  );
}
