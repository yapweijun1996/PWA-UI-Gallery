// React adapter for the Inline Labeled Select asset. Status: NOT_RUN (no React toolchain in this repo yet).
// A thin wrapper: it builds a <select> in a span, upgrades it with ../inline-labeled-select.js and cleans up on unmount.
// The options and appearance props remount the control; `value` moves the choice without remounting.
import * as React from "react";
import "../inline-labeled-select.css";
import { mountInlineSelect } from "../inline-labeled-select.js";

export interface InlineSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface InlineLabeledSelectProps {
  /** The visible label, shown before the value. */
  label: string;
  options: InlineSelectOption[];
  /** Controlled value. Without it the control keeps its own choice, starting at defaultValue or the first option. */
  value?: string;
  defaultValue?: string;
  /** Called after the user chooses a different option. */
  onChange?: (value: string) => void;
  /** Sent with a form, like a native select. */
  name?: string;
  disabled?: boolean;
  variant?: "outline" | "filled";
  size?: "sm" | "md";
  width?: "stable" | "auto" | "fill";
  className?: string;
}

export function InlineLabeledSelect({
  label,
  options,
  value,
  defaultValue,
  onChange,
  name,
  disabled = false,
  variant = "outline",
  size = "md",
  width = "stable",
  className,
}: InlineLabeledSelectProps) {
  const host = React.useRef<HTMLSpanElement>(null);
  const picker = React.useRef<ReturnType<typeof mountInlineSelect> | null>(null);
  // Keep the latest callback without remounting on every render.
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;
  const start = React.useRef(value ?? defaultValue ?? options[0]?.value);
  const optionKey = options.map((o) => `${o.value}:${o.label}:${o.disabled ? 1 : 0}`).join("|");

  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    const select = document.createElement("select");
    if (name) select.name = name;
    select.disabled = disabled;
    for (const o of options) {
      const opt = new Option(o.label, o.value, false, false);
      opt.disabled = !!o.disabled;
      select.append(opt);
    }
    if (start.current !== undefined) select.value = start.current;
    el.append(select);
    picker.current = mountInlineSelect(select, { label, variant, size, width, onChange: (v) => onChangeRef.current?.(v) });
    return () => {
      start.current = picker.current?.getValue() ?? start.current; // the next mount starts from the current choice
      picker.current?.destroy();
      picker.current = null;
      el.replaceChildren();
    };
    // `options` is compared by content through optionKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, optionKey, name, disabled, variant, size, width]);

  React.useEffect(() => {
    if (value !== undefined && picker.current && picker.current.getValue() !== value) picker.current.setValue(value);
  }, [value]);

  return <span ref={host} className={className} style={{ display: width === "fill" ? "block" : "inline-block", maxWidth: "100%" }} />;
}
