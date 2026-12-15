"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
  type MouseEvent,
} from "react";
import peekImg from "@/public/mascot/peek.png";
import jumpImg from "@/public/mascot/jump.png";
import meta from "@/public/mascot/mascot.json";
import { MASCOT_JUMP_EVENT } from "./DownloadLink";
import { PARTICLE_PALETTE } from "./ParticleField";

/* ------------------------------------------------------------------ */
/* tipos e constantes                                                  */
/* ------------------------------------------------------------------ */

type Side = "left" | "right";
type Pose = "peek" | "jump";
type Shape = "open" | "happy" | "closed";
type Phase = "idle" | "jump" | "return";
type EyeGeo = { side: Side; cx: number; cy: number; rx: number; ry: number };

type EyeAnim = { ox: number; oy: number; s: number; sy: number; ang: number; apex: number };
type EyeEntry = {
  geo: EyeGeo;
  pose: Pose;
  viewW: number;
  g: SVGGElement | null;
  wedge: SVGPathElement | null;
  anim: EyeAnim;
};

type Spark = { id: number; tx: number; ty: number; rot: number; color: string; delay: number };

const POSES = {
  peek: { w: meta.peek.width, h: meta.peek.height, eyes: meta.peek.eyes as EyeGeo[] },
  jump: { w: meta.jump.width, h: meta.jump.height, eyes: meta.jump.eyes as EyeGeo[] },
} as const;

/** largura da pose "pulo" relativa à pose "espiando" (deixa o visor do mesmo tamanho) */
const JUMP_WIDTH = meta.jumpScale;
/** qualidade da otimização do next/image (precisa estar em images.qualities) */
const IMG_QUALITY = 90;
const WANDER_AFTER = 3500;
const SLEEP_AFTER = 9000;

const lerpAngle = (a: number, b: number, k: number) => a + ((((b - a + 540) % 360) + 360) % 360 - 180) * k;

/* ------------------------------------------------------------------ */
/* formas dos olhos (coordenadas locais, centro em 0,0)                */
/* ------------------------------------------------------------------ */

/** entalhe "pac-man" que aponta para onde o mascote olha */
const wedgePath = (rx: number, apex: number) =>
  `M ${(apex * rx).toFixed(2)} 0 L ${2.4 * rx} ${-1.45 * rx} L ${2.4 * rx} ${1.45 * rx} Z`;

/** olho feliz "∩" (como no asset sorrindo) */
const happyPath = (rx: number, ry: number) =>
  `M ${-rx} ${0.3 * ry} A ${rx} ${ry} 0 0 1 ${rx} ${0.3 * ry} Q 0 ${-0.35 * ry} ${-rx} ${0.3 * ry} Z`;

/** olho apertado ">" / "<" quando cutucado */
const closedPath = (rx: number, ry: number, side: Side) => {
  const d = side === "left" ? 1 : -1;
  return `M ${-0.55 * rx * d} ${-0.5 * ry} L ${0.45 * rx * d} 0 L ${-0.55 * rx * d} ${0.5 * ry}`;
};

/* ------------------------------------------------------------------ */
/* olho                                                                */
/* ------------------------------------------------------------------ */

type Register = (key: string, info: Pick<EyeEntry, "geo" | "pose" | "viewW">, part: "g" | "wedge", el: SVGGElement | SVGPathElement | null) => void;

function Eye({
  uid,
  pose,
  geo,
  viewW,
  shape,
  register,
}: {
  uid: string;
  pose: Pose;
  geo: EyeGeo;
  viewW: number;
  shape: Shape;
  register: Register;
}) {
  const key = `${pose}-${geo.side}`;
  const maskId = `${uid}-${key}-notch`;
  const { rx, ry } = geo;

  const gRef = useCallback(
    (el: SVGGElement | null) => register(key, { geo, pose, viewW }, "g", el),
    [register, key, geo, pose, viewW],
  );
  const wedgeRef = useCallback(
    (el: SVGPathElement | null) => register(key, { geo, pose, viewW }, "wedge", el),
    [register, key, geo, pose, viewW],
  );

  return (
    <g ref={gRef} transform={`translate(${geo.cx} ${geo.cy})`}>
      {shape === "open" && (
        <>
          <mask id={maskId} maskUnits="userSpaceOnUse" x={-rx * 3} y={-ry * 3} width={rx * 6} height={ry * 6}>
            <rect x={-rx * 3} y={-ry * 3} width={rx * 6} height={ry * 6} fill="white" />
            <path ref={wedgeRef} d={wedgePath(rx, 0.1)} fill="black" />
          </mask>
          <ellipse rx={rx} ry={ry} fill="#fff" mask={`url(#${maskId})`} />
        </>
      )}
      {shape === "happy" && <path d={happyPath(rx, ry)} fill="#fff" />}
      {shape === "closed" && (
        <path
          d={closedPath(rx, ry, geo.side)}
          fill="none"
          stroke="#fff"
          strokeWidth={rx * 0.34}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

function EyesLayer({
  uid,
  pose,
  shapeFor,
  register,
  svgRef,
}: {
  uid: string;
  pose: Pose;
  shapeFor: (side: Side) => Shape;
  register: Register;
  svgRef: React.RefObject<SVGSVGElement | null>;
}) {
  const { w, h, eyes } = POSES[pose];
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${w} ${h}`}
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      aria-hidden
    >
      {eyes.map((geo) => (
        <Eye key={geo.side} uid={uid} pose={pose} geo={geo} viewW={w} shape={shapeFor(geo.side)} register={register} />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* mascote                                                             */
/* ------------------------------------------------------------------ */

export function Mascot() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const [entered, setEntered] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [jumpId, setJumpId] = useState(0);
  const [hover, setHover] = useState(false);
  const [poked, setPoked] = useState<Side | null>(null);
  const [sleepy, setSleepy] = useState(false);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [fx, setFx] = useState<{ name: "hop" | "wince"; id: number } | null>(null);

  const peekSvgRef = useRef<SVGSVGElement>(null);
  const jumpSvgRef = useRef<SVGSVGElement>(null);
  const eyesRef = useRef(new Map<string, EyeEntry>());
  const pointerRef = useRef({ x: 0, y: 0, has: false, last: 0 });
  const stateRef = useRef({
    sleepy: false,
    phase: "idle" as Phase,
    blinks: [] as [number, number][],
    surpriseUntil: 0,
  });
  const timers = useRef(new Set<number>());
  const counter = useRef(0);

  /* ---------- utilitários ---------- */

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  const playFx = useCallback((name: "hop" | "wince") => {
    counter.current += 1;
    setFx({ name, id: counter.current });
  }, []);

  const register = useCallback<Register>((key, info, part, el) => {
    const map = eyesRef.current;
    let entry = map.get(key);
    if (!entry) {
      entry = { ...info, g: null, wedge: null, anim: { ox: 0, oy: 0, s: 1, sy: 1, ang: 180, apex: 0.1 } };
      map.set(key, entry);
    }
    if (part === "g") entry.g = el as SVGGElement | null;
    else entry.wedge = el as SVGPathElement | null;
  }, []);

  useEffect(() => {
    stateRef.current.sleepy = sleepy;
    stateRef.current.phase = phase;
  }, [sleepy, phase]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, []);

  /* ---------- entrada ---------- */

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setEntered(true);
  }, []);

  /* ---------- piscadas aleatórias ---------- */

  useEffect(() => {
    let id = 0;
    const schedule = () => {
      id = window.setTimeout(() => {
        const s = stateRef.current;
        if (!s.sleepy) {
          const now = performance.now();
          s.blinks.push([now, now + 140]);
          if (Math.random() < 0.25) s.blinks.push([now + 260, now + 400]);
        }
        schedule();
      }, 2000 + Math.random() * 3800);
    };
    schedule();
    return () => window.clearTimeout(id);
  }, []);

  /* ---------- acordar ---------- */

  const wakeRef = useRef<() => void>(() => {});
  wakeRef.current = () => {
    const s = stateRef.current;
    if (!s.sleepy) return;
    s.sleepy = false;
    s.surpriseUntil = performance.now() + 800;
    setSleepy(false);
  };

  /* ---------- ponteiro ---------- */

  useEffect(() => {
    pointerRef.current.last = performance.now();
    const onMove = (e: PointerEvent) => {
      const p = pointerRef.current;
      p.x = e.clientX;
      p.y = e.clientY;
      p.has = true;
      p.last = performance.now();
      wakeRef.current();
    };
    const onLeave = () => {
      pointerRef.current.has = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    const onScroll = () => wakeRef.current();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  /* ---------- loop de animação: olhos seguem o mouse (o corpo fica parado na dobra) ---------- */

  useEffect(() => {
    let raf = 0;
    let prev = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(64, now - prev);
      prev = now;
      const k = (base: number) => 1 - Math.pow(1 - base, dt / 16.67);

      const s = stateRef.current;
      const p = pointerRef.current;
      s.blinks = s.blinks.filter(([, end]) => end > now);
      const blinking = s.blinks.some(([start, end]) => now >= start && now <= end);
      const surprised = now < s.surpriseUntil;
      const tracking = p.has && now - p.last < WANDER_AFTER;

      if (!s.sleepy && s.phase === "idle" && now - p.last > SLEEP_AFTER) {
        s.sleepy = true;
        setSleepy(true);
      }

      const rects: Partial<Record<Pose, DOMRect>> = {
        peek: peekSvgRef.current?.getBoundingClientRect(),
        jump: s.phase === "jump" ? jumpSvgRef.current?.getBoundingClientRect() : undefined,
      };

      eyesRef.current.forEach((entry) => {
        const rect = rects[entry.pose];
        if (!rect || rect.width === 0 || !entry.g) return;
        const { geo, anim } = entry;
        const scale = rect.width / entry.viewW;
        const ex = rect.left + geo.cx * scale;
        const ey = rect.top + geo.cy * scale;

        let dx: number;
        let dy: number;
        if (s.sleepy) {
          dx = 0;
          dy = 90;
        } else if (tracking) {
          dx = p.x - ex;
          dy = p.y - ey;
        } else {
          // olhando em volta quando ninguém mexe o mouse
          dx = Math.cos(now / 1500) * 320;
          dy = Math.sin(now / 2100) * 150 - 40;
        }
        const dist = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, dist / 260);
        const ux = dx / dist;
        const uy = dy / dist;
        const near = tracking && dist < 150;

        const tOx = ux * reach * geo.rx * 0.62;
        const tOy = uy * reach * geo.ry * 0.5;
        const tS = near || surprised ? 1.16 : 1;
        const tSy = blinking ? 0.06 : s.sleepy ? 0.2 : 1;
        const tApex = near ? 0.62 : 0.06 + (1 - reach) * 0.4;
        const tAng = (Math.atan2(dy, dx) * 180) / Math.PI;

        anim.ox += (tOx - anim.ox) * k(0.16);
        anim.oy += (tOy - anim.oy) * k(0.16);
        anim.s += (tS - anim.s) * k(0.18);
        anim.sy += (tSy - anim.sy) * k(blinking ? 0.6 : 0.25);
        anim.apex += (tApex - anim.apex) * k(0.15);
        anim.ang = lerpAngle(anim.ang, tAng, k(0.2));

        entry.g.setAttribute(
          "transform",
          `translate(${(geo.cx + anim.ox).toFixed(2)} ${(geo.cy + anim.oy).toFixed(2)}) scale(${anim.s.toFixed(3)} ${(anim.s * anim.sy).toFixed(3)})`,
        );
        if (entry.wedge) {
          entry.wedge.setAttribute("transform", `rotate(${anim.ang.toFixed(1)})`);
          entry.wedge.setAttribute("d", wedgePath(geo.rx, anim.apex));
        }
      });

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* ---------- interações ---------- */

  const jump = () => {
    setPhase("jump");
    setJumpId((n) => n + 1);
    later(() => {
      const list: Spark[] = Array.from({ length: 18 }, (_, i) => {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2;
        const d = 90 + Math.random() * 150;
        const [r, g, b] = PARTICLE_PALETTE[i % PARTICLE_PALETTE.length];
        counter.current += 1;
        return {
          id: counter.current,
          tx: Math.cos(a) * d,
          ty: Math.sin(a) * d,
          rot: Math.random() * 360,
          color: `rgb(${r},${g},${b})`,
          delay: Math.random() * 90,
        };
      });
      setSparks(list);
      later(() => setSparks([]), 1200);
    }, 330);
    later(() => setPhase("return"), 960);
    later(() => setPhase("idle"), 1500);
  };

  /* o pulo é disparado pelos botões de download (ver DownloadLink) */
  const jumpRef = useRef<() => void>(() => {});
  jumpRef.current = () => {
    wakeRef.current();
    if (phase !== "idle") return;
    setPoked(null);
    jump();
  };

  useEffect(() => {
    const onJump = () => jumpRef.current();
    window.addEventListener(MASCOT_JUMP_EVENT, onJump);
    return () => window.removeEventListener(MASCOT_JUMP_EVENT, onJump);
  }, []);

  const poke = (side: Side) => {
    setPoked(side);
    playFx("wince");
    later(() => setPoked(null), 1100);
  };

  /* clicar no mascote só cutuca os olhos; o pulo fica para o download */
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    wakeRef.current();
    const svg = peekSvgRef.current;
    if (phase !== "idle" || poked || !svg || e.detail === 0) return;
    const rect = svg.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * POSES.peek.w;
    const vy = ((e.clientY - rect.top) / rect.height) * POSES.peek.h;
    const hit = POSES.peek.eyes.find(
      (geo) => ((vx - geo.cx) / (geo.rx * 1.5)) ** 2 + ((vy - geo.cy) / (geo.ry * 1.4)) ** 2 <= 1,
    );
    if (hit) poke(hit.side);
  };

  const onEnter = () => {
    setHover(true);
    if (stateRef.current.sleepy || phase !== "idle") return;
    playFx("hop");
  };

  const onFxEnd = (e: AnimationEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) setFx(null);
  };

  const peekShape = (side: Side): Shape =>
    poked === side ? "closed" : (hover && !sleepy) || phase !== "idle" ? "happy" : "open";

  return (
    <div className={`mascot-stage relative ${sleepy ? "mascot-sleepy" : ""}`}>
      <div
        className={entered ? "" : "mascot-rise"}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) setEntered(true);
        }}
      >
        <button
          type="button"
          onClick={onClick}
          onPointerEnter={onEnter}
          onPointerLeave={() => setHover(false)}
          aria-label="Mascote do Dev Assistant — cutuque um olho"
          className="group relative block w-full cursor-pointer outline-none"
        >
          {/* pose espiando — foco de teclado: brilho que segue a silhueta */}
          <div className="relative transition-[filter] duration-200 group-focus-visible:drop-shadow-[0_0_14px_rgba(83,109,254,0.75)]">
            <div className="mascot-duck" data-ducking={phase === "jump"}>
              <div className={fx ? `mascot-${fx.name}` : ""} onAnimationEnd={onFxEnd}>
                <div className="mascot-breathe relative">
                  <Image
                    src={peekImg}
                    alt=""
                    priority
                    quality={IMG_QUALITY}
                    draggable={false}
                    sizes="(max-width: 768px) 80vw, 560px"
                    className="block h-auto w-full select-none drop-shadow-[0_30px_40px_rgba(18,19,23,0.18)]"
                  />
                  <EyesLayer uid={uid} pose="peek" shapeFor={peekShape} register={register} svgRef={peekSvgRef} />
                </div>
              </div>
            </div>
          </div>

          {/* pose pulando (pré-carregada, só aparece durante o pulo) */}
          <div
            className="pointer-events-none absolute left-1/2 -translate-x-1/2"
            style={{ width: `${JUMP_WIDTH * 100}%`, bottom: 0 }}
          >
            <div key={jumpId} className={`relative ${phase === "jump" ? "mascot-jump" : "invisible"}`}>
              <Image
                src={jumpImg}
                alt=""
                quality={IMG_QUALITY}
                draggable={false}
                sizes="(max-width: 768px) 90vw, 640px"
                className="block h-auto w-full select-none"
              />
              <EyesLayer uid={uid} pose="jump" shapeFor={() => "happy"} register={register} svgRef={jumpSvgRef} />
            </div>
          </div>

          {/* faíscas */}
          {sparks.map((s) => (
            <span
              key={s.id}
              aria-hidden
              className="spark pointer-events-none absolute left-1/2 top-[8%] h-3 w-1 rounded-full"
              style={
                {
                  background: s.color,
                  "--tx": `${s.tx}px`,
                  "--ty": `${s.ty}px`,
                  "--rot": `${s.rot}deg`,
                  "--delay": `${s.delay}ms`,
                } as CSSProperties
              }
            />
          ))}

          {/* zzz */}
          {sleepy && (
            <span aria-hidden className="pointer-events-none absolute left-[64%] top-[2%] text-ink-soft">
              {[0, 0.85, 1.7].map((d, i) => (
                <span
                  key={d}
                  className="zzz absolute font-medium"
                  style={{ animationDelay: `${d}s`, fontSize: `${14 + i * 5}px` }}
                >
                  z
                </span>
              ))}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
