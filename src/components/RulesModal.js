import React, { useEffect, useRef } from 'react';
import ActionButton from './ActionButton';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal dialog explaining Connect Four gameplay rules.
 */
export function RulesModal({ isOpen, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousFocus = document.activeElement;
    dialogRef.current?.querySelector('button')?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="rules-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rules-modal-title"
      >
        <h2 id="rules-modal-title" className="rules-modal__title">
          How to Play Connect Four
        </h2>
        <ul className="rules-modal__list">
          <li>
            Players take turns dropping Red and Yellow discs into any of the 7
            columns on the 42-cell board.
          </li>
          <li>
            Each disc falls to the lowest open slot in the selected column.
          </li>
          <li>
            The first player to connect 4 discs horizontally, vertically, or
            diagonally wins the round.
          </li>
          <li>
            If all 42 slots fill up with no line of 4, the round ends in a draw
            and starting turns alternate next round.
          </li>
        </ul>
        <div className="rules-modal__actions">
          <ActionButton variant="primary" onClick={onClose}>
            Got It
          </ActionButton>
        </div>
      </div>
    </div>
  );
}

export default RulesModal;
