import type { ReactNode, ButtonHTMLAttributes } from "react";

type ButtonVariant = "default" | "accent" | "copper" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

const variantStyles: Record<ButtonVariant, string> = {
  default: "border-border bg-panel-elevated text-foreground hover:border-accent hover:text-accent",
  accent: "border-accent/50 bg-accent/10 text-accent hover:bg-accent/20",
  copper: "border-copper/50 bg-copper/8 text-copper hover:bg-copper/15 hover:border-copper/70",
  ghost: "border-transparent text-muted-foreground hover:text-foreground hover:bg-panel-elevated",
  danger: "border-border text-muted-foreground hover:border-danger hover:text-danger",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "density-control px-2.5 text-xs",
  md: "density-control px-3 text-sm",
};

export function PixelButton({
  variant = "default",
  size = "md",
  children,
  className = "",
  ...props
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-sm border transition-colors duration-150 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
