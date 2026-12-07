// React adapter for the Card asset. Status: NOT_RUN (no React toolchain in this repo yet).
// It only maps props to the data attributes that card.css already understands.
import * as React from "react";
import "../card.css";

type Variant = "default" | "outline" | "ghost" | "muted" | "accent" | "success" | "warning" | "danger";
type Size = "sm" | "md" | "lg";
type Radius = "none" | "sm" | "md" | "lg" | "full";

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: Variant;
  size?: Size;
  elevated?: boolean;
  bordered?: boolean;
  radius?: Radius;
}

export function Card({
  variant = "default",
  size = "md",
  elevated = true,
  bordered = false,
  radius = "lg",
  className = "",
  ...rest
}: CardProps) {
  return (
    <article
      className={`ui-card ${className}`.trim()}
      data-variant={variant}
      data-size={size}
      data-elevated={String(elevated)}
      data-bordered={String(bordered)}
      data-radius={radius}
      {...rest}
    />
  );
}

export const CardHeader = (p: React.HTMLAttributes<HTMLDivElement>) => (
  <div className="ui-card__header" {...p} />
);
export const CardTitle = (p: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h3 className="ui-card__title" {...p} />
);
export const CardDescription = (p: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className="ui-card__description" {...p} />
);
export const CardContent = (p: React.HTMLAttributes<HTMLDivElement>) => (
  <div className="ui-card__content" {...p} />
);
export const CardFooter = (p: React.HTMLAttributes<HTMLDivElement>) => (
  <div className="ui-card__footer" {...p} />
);
