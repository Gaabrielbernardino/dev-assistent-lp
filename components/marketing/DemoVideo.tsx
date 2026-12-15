"use client";

import { useRef, useState } from "react";

/** player do vídeo de demonstração: poster + botão de play; controles nativos aparecem após iniciar */
export function DemoVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);

  const start = () => {
    const v = ref.current;
    if (!v) return;
    setStarted(true);
    void v.play();
  };

  return (
    <div className="group relative aspect-video w-full overflow-hidden rounded-[inherit] bg-ink">
      <video
        ref={ref}
        src={src}
        poster={poster}
        preload="metadata"
        playsInline
        controls={started}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setStarted(false);
        }}
        className="size-full object-cover"
      />
      {!playing && !started && (
        <button
          type="button"
          onClick={start}
          aria-label="Reproduzir vídeo de demonstração do Dev Assistant"
          className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-ink/35 via-transparent to-transparent transition-colors hover:from-ink/45 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
        >
          <span className="relative flex size-20 items-center justify-center rounded-full bg-white text-ink shadow-[0_12px_40px_-8px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-110 md:size-24">
            <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-white/40 [animation-duration:2.4s]" />
            <svg viewBox="0 0 24 24" className="relative size-8 -translate-x-px md:size-9" fill="currentColor" aria-hidden>
              <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11-6.86a1 1 0 0 0 0-1.7l-11-6.86A1 1 0 0 0 8 5.14Z" />
            </svg>
          </span>
          <span className="absolute bottom-5 left-5 rounded-full bg-black/40 px-3.5 py-1.5 text-sm font-medium text-white backdrop-blur-md">
            Veja em 30 segundos
          </span>
        </button>
      )}
    </div>
  );
}
