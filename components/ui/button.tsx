import * as React from "react";
import { cn } from "@/lib/utils";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "secondary" | "ghost";
  size?: "default" | "sm";
};

export function Button({ className, variant="default", size="default", ...props }: Props) {
  const base = "inline-flex items-center justify-center rounded-xl text-sm font-medium transition shadow-sm disabled:opacity-50 disabled:pointer-events-none";
  const variants: Record<string,string> = {
    // sky-blue UI: primary uses deep azure for strong contrast
    default: "bg-sky-700 text-white hover:bg-sky-800",
    secondary: "bg-white/80 text-slate-900 hover:bg-white border border-slate-200",
    ghost: "bg-transparent hover:bg-white/70"
  };
  const sizes: Record<string,string> = {
    default: "h-10 px-4",
    sm: "h-8 px-3"
  };
  return <button className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}
