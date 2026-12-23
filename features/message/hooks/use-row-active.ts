"use client";

import { type FocusEvent, type PointerEvent, useState } from "react";

/**
 * Whether a message row shows its actions: while hovered, focused with the
 * keyboard, or after a tap. Mounting them only then keeps long lists light.
 */
export function useRowActive() {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return {
    isActive: isHovered || isFocused || isMenuOpen,
    setIsMenuOpen,
    rowProps: {
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType !== "touch") setIsHovered(true);
      },
      onPointerLeave: () => setIsHovered(false),
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== "touch" || !event.currentTarget.contains(event.target as Node)) return;

        // A focused row loses its actions as soon as something else is tapped.
        if (!event.currentTarget.contains(document.activeElement)) event.currentTarget.focus({ preventScroll: true });
        setIsFocused(true);
      },
      onFocus: (event: FocusEvent) => {
        if (event.target.matches(":focus-visible")) setIsFocused(true);
      },
      onBlur: (event: FocusEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
      },
    },
  };
}
