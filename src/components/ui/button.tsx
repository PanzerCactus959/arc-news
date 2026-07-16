import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "solid" | "outline" | "ghost" | "danger";
type Size = "sm" | "md";

const variants: Record<Variant, string> = {
  solid: "bg-ink text-paper hover:opacity-85",
  outline: "border border-rule bg-transparent text-ink hover:bg-paper-sunk",
  ghost: "bg-transparent text-slate hover:text-ink hover:bg-paper-sunk",
  danger: "border border-rule bg-transparent text-red-600 hover:bg-red-50 dark:hover:bg-red-950",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[12px]",
  md: "h-10 px-4 text-[13px]",
};

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }
>(function Button({ className, variant = "solid", size = "md", ...props }, ref) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium tracking-wide",
        "transition-opacity disabled:opacity-40 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
});
