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
  ariaPressed,
  className = '',
}) {
  return (
    <button
      type={type}
      className={`action-btn action-btn--${variant} action-btn--${size} ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
    >
      {children}
    </button>
  );
}

export default ActionButton;
