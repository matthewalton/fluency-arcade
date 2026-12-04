"use client";

import { Tabs as Radix } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { playPressSound } from "@/features/sound/sound";

import u from "./ui.module.css";

/**
 * Tabs with one panel showing at a time. The arrow keys move along the tabs
 * and the tab they land on is shown, wrapping at the ends; with manual
 * activation they only move focus, and Enter picks (for tabs that are links,
 * whose panel loads). Switching tab plays the toggle UI sound. Lay out a
 * TabList and the current TabPanel anywhere inside.
 */
export function Tabs<T extends string>({
  tabs,
  value,
  onValueChange,
  activationMode,
  className,
  children,
}: {
  tabs: readonly T[];
  value: T;
  /** Left out when each tab is a link that navigates itself. */
  onValueChange?: (value: T) => void;
  activationMode?: "automatic" | "manual";
  /** Layout of the box that holds the list and the panel. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <Radix.Root
      value={value}
      activationMode={activationMode}
      onValueChange={(v) => {
        const picked = tabs.find((t) => t === v);

        if (!picked || picked === value) {
          return;
        }

        playPressSound("toggle");
        onValueChange?.(picked);
      }}
      className={className}
    >
      {children}
    </Radix.Root>
  );
}

/** The row of tabs; label is its accessible name. */
export function TabList({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Radix.List
      aria-label={label}
      className={`${u.tabList} ${className ?? ""}`}
    >
      {children}
    </Radix.List>
  );
}

/** One tab, named by its value; yellow while its panel shows. */
export function Tab({
  className,
  ...props
}: ComponentProps<typeof Radix.Trigger>) {
  return <Radix.Trigger className={`${u.tab} ${className ?? ""}`} {...props} />;
}

/** What one tab shows; only the current tab's panel is rendered. */
export function TabPanel({
  className,
  ...props
}: ComponentProps<typeof Radix.Content>) {
  return (
    <Radix.Content className={`${u.tabPanel} ${className ?? ""}`} {...props} />
  );
}
