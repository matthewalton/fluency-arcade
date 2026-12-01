"use client";

import { Popover as Radix } from "radix-ui";
import type { ReactNode } from "react";
import { usePortalContainer } from "./PortalRoot";
import u from "./ui.module.css";

/**
 * A button that opens a small panel of controls under it, lined up with its right edge. Unlike a Menu, the
 * panel holds ordinary controls (toggles) that stay open while they change.
 * Escape or a click outside closes it and focus goes back to the button.
 */
export function Popover({
  trigger,
  label,
  className,
  children,
}: {
  /** The opening button, usually a Button; it gets the panel's aria wiring. */
  trigger: ReactNode;
  /** The panel's accessible name. */
  label: string;
  /** Width and padding for this panel. */
  className?: string;
  children: ReactNode;
}) {
  const container = usePortalContainer();
  return (
    <Radix.Root>
      <Radix.Trigger asChild>{trigger}</Radix.Trigger>
      <Radix.Portal container={container}>
        <Radix.Content
          aria-label={label}
          align="end"
          sideOffset={8}
          collisionPadding={16}
          className={`${u.panel} ${u.popover} ${className ?? ""}`}
        >
          {children}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
