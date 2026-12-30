import { type ReactNode, useEffect, useRef } from "react";

/** Fades its children in the first time they scroll into view. */
export function Reveal({
  as: Tag = "div",
  className = "",
  children,
}: {
  as?: "div" | "li" | "section";
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      (el as HTMLElement).classList.add("seen");
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add("seen");
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={(el: HTMLElement | null) => {
        ref.current = el;
      }}
      className={`reveal ${className}`}
    >
      {children}
    </Tag>
  );
}
