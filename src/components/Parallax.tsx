import { useEffect, useRef, type ReactNode } from "react";

/** Scroll-linked layer. Uses translate3d and rAF. No background-attachment. */
export function Parallax({
  speed = 0.35,
  className = "",
  clip = true,
  children,
}: {
  speed?: number;
  className?: string;
  clip?: boolean;
  children: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = layer.current;
    const root = frame.current;
    if (!node || !root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      node.style.transform = "translate3d(0, 0, 0)";
      return;
    }
    let raf = 0;
    const paint = () => {
      raf = 0;
      const rect = root.getBoundingClientRect();
      const view = window.innerHeight || 1;
      const progress = (rect.top + rect.height * 0.5 - view * 0.5) / view;
      const y = Math.max(-90, Math.min(90, progress * -140 * speed));
      node.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [speed]);

  return (
    <div ref={frame} className={`${clip ? "overflow-hidden" : ""} ${className}`}>
      <div ref={layer} className="h-full will-change-transform">
        {children}
      </div>
    </div>
  );
}
