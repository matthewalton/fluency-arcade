"use client";

import { ToggleGroup as Radix } from "radix-ui";
import { type ReactNode, useEffect, useRef } from "react";

import { playPressSound } from "@/lib/sound";

import u from "./ui.module.css";

/**
 * Joined buttons with exactly one chosen, like radio buttons: the arrow keys
 * move along them and the option they land on is chosen. They stop at the
 * ends, and the chosen option can't be switched off. When the value changes
 * from outside (the minigame cards' up and down keys) while the group has
 * focus, focus moves to the new choice too. Every change of the chosen option,
 * from inside or outside, plays the toggle UI sound.
 */
export function ToggleGroup<T extends string>({
  label,
  options,
  value,
  onValueChange,
  orientation = "horizontal",
  className,
  optionClassName,
  isDisabled,
  renderOption,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onValueChange: (value: T) => void;
  /** Which way the options run; the arrow keys follow it. */
  orientation?: "horizontal" | "vertical";
  /** Layout for the group, such as separate tiles instead of joined boxes. */
  className?: string;
  /** A class per option, such as its colour when chosen. */
  optionClassName?: (option: T) => string;
  /** Options that can't be chosen now; the arrow keys skip them. */
  isDisabled?: (option: T) => boolean;
  renderOption: (option: T, index: number) => ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(value);

  useEffect(() => {
    if (shown.current === value) {
      return;
    }

    shown.current = value;
    playPressSound("toggle");
    const focused = document.activeElement;

    if (!root.current?.contains(focused) || focused === root.current) {
      return;
    }

    root.current.querySelector<HTMLElement>('[data-state="on"]')?.focus();
  }, [value]);

  return (
    <Radix.Root
      ref={root}
      type="single"
      orientation={orientation}
      loop={false}
      aria-label={label}
      value={value}
      // An empty value means the chosen option was clicked again: keep it.
      onValueChange={(v) => {
        const picked = options.find((o) => o === v);

        if (picked) {
          onValueChange(picked);
        }
      }}
      className={`${u.toggleGroup} ${className ?? ""}`}
    >
      {options.map((option, i) => (
        <Radix.Item
          key={option}
          value={option}
          className={`${u.toggleItem} ${optionClassName?.(option) ?? ""}`}
          disabled={isDisabled?.(option)}
          onFocus={() => onValueChange(option)}
        >
          {renderOption(option, i)}
        </Radix.Item>
      ))}
    </Radix.Root>
  );
}

/**
 * Joined buttons any number of which can be on, like checkboxes (RANDOM's
 * game chips): the arrow keys move along them, Space or Enter switches one.
 * At least `min` stay on: the last ones on can't be switched off. Every
 * switch plays the toggle UI sound.
 */
export function MultiToggleGroup<T extends string>({
  label,
  options,
  value,
  onValueChange,
  min,
  className,
  isDisabled,
  renderOption,
}: {
  label: string;
  options: readonly T[];
  value: readonly T[];
  onValueChange: (value: T[]) => void;
  min: number;
  className?: string;
  /** Options that can't be switched now; the arrow keys skip them. */
  isDisabled?: (option: T) => boolean;
  renderOption: (option: T) => ReactNode;
}) {
  return (
    <Radix.Root
      type="multiple"
      loop={false}
      aria-label={label}
      value={[...value]}
      onValueChange={(v) => {
        const on = options.filter((o) => v.includes(o));

        if (on.length < min) {
          return;
        }

        playPressSound("toggle");
        onValueChange(on);
      }}
      className={`${u.toggleGroup} ${className ?? ""}`}
    >
      {options.map((option) => (
        <Radix.Item
          key={option}
          value={option}
          className={u.toggleItem}
          disabled={isDisabled?.(option)}
        >
          {renderOption(option)}
        </Radix.Item>
      ))}
    </Radix.Root>
  );
}
