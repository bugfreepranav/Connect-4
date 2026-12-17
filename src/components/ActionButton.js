import React from 'react';

/**
 * Reusable accessible button supporting visual variants and states.
 */
export function ActionButton({
  children,
  onClick,
  disabled = false,
  variant = 'secondary',
  size = 'md',
  type = 'button',
  ariaLabel,
  className = '',
}) {
  return (
    <button
      type={type}
      className={`action-btn action-btn--${variant} action-btn--${size} ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

export default ActionButton;
