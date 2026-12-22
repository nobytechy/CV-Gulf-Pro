import { useEffect, type ReactNode } from "react";

export function Dialog({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/50 p-4" onClick={() => onOpenChange(false)}>
      <div onClick={(event) => event.stopPropagation()}>{children}</div>
    </div>
  );
}

export function DialogContent({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`w-[min(100%,42rem)] rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-black/10 ${className}`}>{children}</div>;
}
export function DialogTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-xl font-medium">{children}</h2>;
}
export function DialogDescription({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-sm text-muted-foreground">{children}</p>;
}
