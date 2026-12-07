// React adapter for the Button asset. Status: NOT_RUN (no React toolchain in this repo yet).
// It only maps props to the data attributes that button.css already understands.
// Icons: pass an inline <svg> as a child and set icon to "start", "end" or "only". Mark decorative icons
// aria-hidden="true". Solid icons set fill="currentColor"; outline icons can leave fill out (see button.css).
import * as React from "react";
import "../button.css";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "link";
type Size = "sm" | "md" | "lg";
type Radius = "md" | "lg" | "full";
type IconPosition = "none" | "start" | "end" | "only";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  radius?: Radius;
  /** Where the icon sits. "only" means icon-only: you must pass aria-label. */
  icon?: IconPosition;
  loading?: boolean;
  block?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", radius = "md", icon = "none", loading = false, block = false, className = "", type = "button", ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`ui-btn ${className}`.trim()}
      data-variant={variant}
      data-size={size}
      data-radius={radius}
      data-icon={icon}
      data-block={String(block)}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      {...rest}
    />
  );
});
