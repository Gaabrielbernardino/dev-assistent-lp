"use client";

import { useEffect, useRef } from "react";
import { MASCOT_JUMP_EVENT } from "./DownloadLink";

type RGB = [number, number, number];

/** Paleta da marca (azul → índigo → violeta); também usada nas faíscas do mascote. */
export const PARTICLE_PALETTE: RGB[] = [
  [66, 133, 244],
  [83, 109, 254],
  [124, 77, 255],
  [52, 168, 255],
  [66, 133, 244],
];

/** cor das ondas pela distância da "voz": violeta perto do mascote → azul → ciano nas bordas */
const WAVE_GRADIENT: RGB[] = [
  [124, 77, 255],
  [83, 109, 254],
  [66, 133, 244],
  [52, 168, 255],
  [34, 196, 214],
];

/** cor dos pontos em repouso */
const IDLE_DOT: RGB = [138, 145, 160];

type Dot = { x: number; y: number; base: number; c: RGB };
type Wave = {
  x: number;
  y: number;
  born: number;
  amp: number;
  /** px por ms */
  speed: number;
  /** raio em que a onda some */
  reach: number;
  seed: number;
};

const TAU = Math.PI * 2;
const LENS = 130;

function gradientAt(t: number): RGB {
  const n = WAVE_GRADIENT.length - 1;
  const f = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(f);
  const k = f - i;
  const a = WAVE_GRADIENT[i];
  const b = WAVE_GRADIENT[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/**
 * Fundo "voz em ondas": uma malha hexagonal de pontos onde ondas sonoras saem
 * de trás do mascote em rajadas, como sílabas de uma fala. As frentes de onda
 * ondulam como uma forma de onda de áudio e acendem os pontos por onde passam.
 * O cursor funciona como uma lente que afasta e acende os pontos; clicar solta
 * uma marolinha, e o botão de download dispara uma rajada forte junto com o pulo.
 */
export function ParticleField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dots: Dot[] = [];
    let waves: Wave[] = [];
    let raf = 0;
    let visible = true;
    let nextEmit = 0;
    let burstLeft = 0;

    const source = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0, inside: false, last: -1e9 };
    const lens = { x: 0, y: 0, s: 0 };

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // a "voz" sai do meio do mascote, que fica colado na borda de baixo
      const mascotW = Math.min(450, Math.max(220, Math.min(w * 0.31, h * 0.44)));
      source.x = w / 2;
      source.y = h - mascotW * 0.42;
      const maxD = Math.hypot(Math.max(source.x, w - source.x), source.y);

      // malha hexagonal regular (linhas alternadas deslocadas)
      const gap = w < 640 ? 22 : 26;
      const rowH = gap * 0.866;
      dots = [];
      let row = 0;
      for (let y = rowH / 2; y < h; y += rowH, row++) {
        const offset = row % 2 ? gap / 2 : 0;
        for (let x = gap / 2 + offset - gap; x < w + gap; x += gap) {
          if (x < 0 || x > w) continue;
          const d = Math.hypot(x - source.x, y - source.y);
          dots.push({
            x,
            y,
            // mais presentes perto do chão, quase sumindo atrás do título
            base: 0.07 + 0.2 * Math.pow(y / h, 1.6),
            c: gradientAt(d / maxD),
          });
        }
      }
    };

    const reachOfVoice = () => Math.hypot(w / 2, source.y) + 60;

    const emitVoice = (t: number, amp: number, speed = 0.15, delay = 0) => {
      waves.push({
        x: source.x,
        y: source.y,
        born: t + delay,
        amp,
        speed,
        reach: reachOfVoice(),
        seed: Math.random() * TAU,
      });
    };

    /** rajadas curtas com pausas, no ritmo de uma fala */
    const schedule = (t: number) => {
      if (t < nextEmit) return;
      if (burstLeft <= 0) burstLeft = 2 + Math.floor(Math.random() * 3);
      emitVoice(t, 0.45 + Math.random() * 0.5);
      burstLeft--;
      nextEmit = t + (burstLeft > 0 ? 180 + Math.random() * 220 : 1400 + Math.random() * 1200);
    };

    const draw = (t: number) => {
      if (!reduce) schedule(t);

      const lensOn = pointer.inside && t - pointer.last < 2500 ? 1 : 0;
      if (lens.s < 0.01 && lensOn) {
        lens.x = pointer.x;
        lens.y = pointer.y;
      }
      lens.x += (pointer.x - lens.x) * 0.2;
      lens.y += (pointer.y - lens.y) * 0.2;
      lens.s += (lensOn - lens.s) * 0.07;

      waves = waves.filter((wv) => (t - wv.born) * wv.speed < wv.reach);

      ctx.clearRect(0, 0, w, h);

      for (const p of dots) {
        let I = 0;
        let ox = 0;
        let oy = 0;

        for (const wv of waves) {
          const r = (t - wv.born) * wv.speed;
          if (r <= 0) continue;
          const width = 20 + r * 0.05;
          const dx = p.x - wv.x;
          const dy = p.y - wv.y;
          const d = Math.hypot(dx, dy) || 1;
          const diff = d - r;
          const limit = width * 3 + 10 * wv.amp;
          if (diff > limit || diff < -limit) continue;
          // frente de onda ondulada, como a forma de onda de um áudio
          const wobble = Math.sin(Math.atan2(dy, dx) * 7 + wv.seed + t / 360) * 9 * wv.amp;
          const k = (diff - wobble) / width;
          const life = 1 - r / wv.reach;
          const v = Math.exp(-k * k) * wv.amp * life * life;
          I += v;
          ox += (dx / d) * v * 8;
          oy += (dy / d) * v * 8;
        }

        if (lens.s > 0.01) {
          const dx = p.x - lens.x;
          const dy = p.y - lens.y;
          const d = Math.hypot(dx, dy);
          if (d < LENS) {
            const f = 1 - d / LENS;
            const v = f * f * lens.s;
            I += v * 0.6;
            ox += (dx / (d || 1)) * v * 18;
            oy += (dy / (d || 1)) * v * 18;
          }
        }

        if (I > 1.4) I = 1.4;
        const alpha = Math.min(1, p.base + I * 0.75);
        const mix = Math.min(1, I * 1.6);
        const r = IDLE_DOT[0] + (p.c[0] - IDLE_DOT[0]) * mix;
        const g = IDLE_DOT[1] + (p.c[1] - IDLE_DOT[1]) * mix;
        const b = IDLE_DOT[2] + (p.c[2] - IDLE_DOT[2]) * mix;

        ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x + ox, p.y + oy, 0.9 + I * 1.9, 0, TAU);
        ctx.fill();
      }
    };

    const loop = (t: number) => {
      if (visible) draw(t);
      raf = requestAnimationFrame(loop);
    };

    const toLocal = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
    };

    const onMove = (e: PointerEvent) => {
      const p = toLocal(e);
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.inside = p.inside;
      pointer.last = performance.now();
    };

    const onDown = (e: PointerEvent) => {
      const p = toLocal(e);
      if (!p.inside) return;
      waves.push({ x: p.x, y: p.y, born: performance.now(), amp: 0.75, speed: 0.22, reach: 300, seed: Math.random() * TAU });
    };

    const onLeave = () => {
      pointer.inside = false;
    };

    // download clicado: rajada forte saindo do mascote junto com o pulo
    const onJump = () => {
      const now = performance.now();
      emitVoice(now, 1.25, 0.3);
      emitVoice(now, 1.05, 0.3, 150);
      emitVoice(now, 0.85, 0.3, 300);
      nextEmit = now + 1600;
      burstLeft = 0;
    };

    build();
    const ro = new ResizeObserver(() => {
      build();
      if (reduce) draw(0);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    if (reduce) {
      // quadro estático com algumas ondas congeladas
      for (const r of [170, 330, 500]) {
        waves.push({ x: source.x, y: source.y, born: -r / 0.15, amp: 0.7, speed: 0.15, reach: reachOfVoice(), seed: r });
      }
      draw(0);
    } else {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener(MASCOT_JUMP_EVENT, onJump);
      document.documentElement.addEventListener("pointerleave", onLeave);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener(MASCOT_JUMP_EVENT, onJump);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={`pointer-events-none ${className}`} />;
}
