import { cloneElement, createContext, isValidElement, useContext, useState, type ReactElement, type ReactNode } from "react";

const MenuContext = createContext<{ open: boolean; setOpen: (open: boolean) => void } | null>(null);

export function DropdownMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <MenuContext.Provider value={{ open, setOpen }}>
      <div className="relative">{children}</div>
    </MenuContext.Provider>
  );
}

export function DropdownMenuTrigger({ asChild, children }: { asChild?: boolean; children: ReactNode }) {
  const menu = useContext(MenuContext);
  const toggle = () => menu?.setOpen(!menu.open);
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{ onClick?: () => void }>;
    return cloneElement(child, { onClick: toggle });
  }
  return (
    <button type="button" onClick={toggle}>
      {children}
    </button>
  );
}

export function DropdownMenuContent({ align = "end", children }: { align?: "end" | "start"; children: ReactNode }) {
  const menu = useContext(MenuContext);
  if (!menu?.open) return null;
  return (
    <div className={`absolute z-50 mt-2 min-w-52 rounded-lg border border-border bg-popover p-1 shadow-xl ${align === "end" ? "end-0" : "start-0"}`}>
      {children}
    </div>
  );
}

export function DropdownMenuItem({ children, onSelect }: { children: ReactNode; onSelect?: () => void }) {
  const menu = useContext(MenuContext);
  return (
    <button
      type="button"
      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-start text-sm hover:bg-sand-100"
      onClick={() => {
        menu?.setOpen(false);
        onSelect?.();
      }}
    >
      {children}
    </button>
  );
}
