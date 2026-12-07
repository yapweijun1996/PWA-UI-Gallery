// React adapter for the Accent Color Picker asset. Status: NOT_RUN (no React toolchain in this repo yet).
// A thin wrapper: it mounts the framework-free picker from ../accent-picker.js into a div and cleans up on unmount.
// Changing variant, popover, contrast, title or surfaces remounts the picker and keeps the current draft color.
import * as React from "react";
import "../accent-picker.css";
import { mountAccentPicker } from "../accent-picker.js";

export interface AccentTokens {
  primary: string;
  onPrimary: string;
  accent: string;
  hoverShade: string;
}

export interface AccentDetail {
  hex: string;
  name: string;
  tokens: AccentTokens;
  contrast: { onPrimary: number; accent: number };
  adjusted: boolean;
  theme: "light" | "dark";
}

export interface AccentPickerProps {
  variant?: "grid" | "palette" | "advanced";
  /** Starting color (hex). Changing it moves the draft color. */
  value?: string;
  /** Color that Reset goes back to. */
  defaultValue?: string;
  /** Trigger button and floating panel instead of an inline panel. */
  popover?: boolean;
  /** Show the contrast readout. */
  contrast?: boolean;
  title?: string;
  /** Page background colors (hex) the accent text must stay readable on. Defaults to the gallery palette. */
  surfaces?: string[];
  className?: string;
  /** The draft color changed. Nothing is applied yet. */
  onChange?: (detail: AccentDetail) => void;
  /** Apply was pressed. Use detail.tokens with applyAccent() from accent-picker.js. */
  onApply?: (detail: AccentDetail) => void;
}

export function AccentPicker({
  variant = "grid",
  value = "#0d9488",
  defaultValue = "#0d9488",
  popover = false,
  contrast = true,
  title = "Theme accent",
  surfaces,
  className,
  onChange,
  onApply,
}: AccentPickerProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const picker = React.useRef<ReturnType<typeof mountAccentPicker> | null>(null);
  // Keep the latest callbacks without remounting the picker on every render.
  const handlers = React.useRef({ onChange, onApply });
  handlers.current = { onChange, onApply };
  const first = React.useRef(value);

  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    picker.current = mountAccentPicker(el, {
      variant,
      value: first.current,
      defaultValue,
      popover,
      contrast,
      title,
      surfaces,
      onChange: (d: AccentDetail) => handlers.current.onChange?.(d),
      onApply: (d: AccentDetail) => handlers.current.onApply?.(d),
    });
    return () => {
      first.current = picker.current?.getValue() ?? first.current; // the next mount starts from the current draft
      picker.current?.destroy();
      picker.current = null;
      el.replaceChildren();
      el.removeAttribute("data-accent-mounted");
      el.removeAttribute("style");
      el.className = className ?? "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `surfaces` is compared by content below
  }, [variant, defaultValue, popover, contrast, title, surfaces?.join(",")]);

  React.useEffect(() => {
    if (picker.current && picker.current.getValue() !== value.toLowerCase()) picker.current.setValue(value);
  }, [value]);

  return <div ref={host} className={className} />;
}
