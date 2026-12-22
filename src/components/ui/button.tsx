import { cloneElement, isValidElement, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from "react";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50";
const variants: Record<string, string> = {
  default: "bg-primary text-primary-foreground hover:bg-navy-950",
  outline: "border border-navy-900/10 bg-white hover:bg-sand-100",
  ghost: "hover:bg-sand-100",
  secondary: "bg-secondary text-secondary-foreground",
};
const sizes: Record<string, string> = {
  default: "h-9 px-4 py-2",
  sm: "h-8 px-3 text-xs",
  icon: "size-9",
};

function cn(...parts: Array<string | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function Button({
  variant = "default",
  size = "default",
  className,
  asChild,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  asChild?: boolean;
  children?: ReactNode;
}) {
  const cls = cn(base, variants[variant], sizes[size], className);
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{ className?: string }>;
    return cloneElement(child, { className: cn(cls, child.props.className) });
  }
  return (
    <button className={cls} {...props}>
      {children}
    </button>
  );
}
