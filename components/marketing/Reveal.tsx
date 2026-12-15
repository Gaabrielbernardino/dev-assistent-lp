"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** revela o conteúdo ao entrar na tela. Sem JS (ou já visível na carga) o conteúdo aparece normalmente. */
export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setState("hidden");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("shown");
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${state === "hidden" ? "reveal-hidden" : state === "shown" ? "reveal-shown" : ""} ${className}`}
      style={{ transitionDelay: state === "shown" ? `${delay}s` : undefined }}
    >
      {children}
    </div>
  );
}
