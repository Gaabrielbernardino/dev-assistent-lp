"use client";

import type { ComponentProps } from "react";

/** evento global que faz o mascote pular */
export const MASCOT_JUMP_EVENT = "mascot:jump";

/** link de download: além da ação normal, avisa o mascote para pular */
export function DownloadLink({ onClick, ...props }: ComponentProps<"a">) {
  return (
    <a
      {...props}
      onClick={(e) => {
        window.dispatchEvent(new Event(MASCOT_JUMP_EVENT));
        onClick?.(e);
      }}
    />
  );
}
