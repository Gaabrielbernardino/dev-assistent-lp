"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { DownloadLink } from "./DownloadLink";

export type DownloadOption = {
  label: string;
  hint?: string;
  href: string;
  icon: ReactNode;
};

/** botão "Baixar" do header: abre um dropdown com as opções de download por plataforma */
export function DownloadMenu({ options }: { options: DownloadOption[] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-medium text-white transition-transform hover:scale-[1.03] active:scale-[0.98]"
      >
        Baixar
        <svg
          viewBox="0 0 16 16"
          className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="m3.5 6 4.5 4.5L12.5 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-ink/10 bg-white p-1.5 shadow-[0_16px_40px_-12px_rgba(18,19,23,0.25)]"
        >
          {options.map((opt) => (
            <DownloadLink
              key={opt.href}
              href={opt.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] text-ink transition-colors hover:bg-mist"
            >
              <span className="text-ink-soft">{opt.icon}</span>
              <span className="flex flex-col leading-tight">
                <span className="font-medium">{opt.label}</span>
                {opt.hint && <span className="text-xs text-ink-soft">{opt.hint}</span>}
              </span>
            </DownloadLink>
          ))}
        </div>
      )}
    </div>
  );
}
