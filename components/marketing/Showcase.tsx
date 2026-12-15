import type { ReactNode } from "react";
import { DownloadLink } from "../hero/DownloadLink";
import { GITHUB_URL, MAC_ARM64_DOWNLOAD_URL, MAC_X64_DOWNLOAD_URL, WINDOWS_DOWNLOAD_URL } from "../hero/Hero";
import { DemoVideo } from "./DemoVideo";
import { Reveal } from "./Reveal";

const AGENTS = ["Claude Code", "Codex", "Cursor", "Antigravity"];

const STATS = [
  { value: "4", label: "agentes de código em um só lugar" },
  { value: "100%", label: "das ações de alto impacto passam pelo seu aval" },
  { value: "Tempo real", label: "acompanhe cada arquivo que o agente toca" },
];

const STEPS = [
  { n: "01", title: "Você pede", text: "Descreva a tarefa em linguagem natural: “Implemente cupom de desconto no checkout”." },
  { n: "02", title: "Os agentes executam", text: "O agente certo lê o código, edita os arquivos e roda as ferramentas enquanto você acompanha." },
  { n: "03", title: "Você decide", text: "Revise o diff e aprove commit e push. Nada de alto impacto acontece sem a sua confirmação." },
];

function Icon({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-11 items-center justify-center rounded-2xl bg-ink text-white shadow-[0_8px_20px_-8px_rgba(18,19,23,0.6)]">
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </span>
  );
}

function FeatureCard({ icon, title, text, className = "", children }: { icon: ReactNode; title: string; text: string; className?: string; children?: ReactNode }) {
  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-ink/10 bg-white p-6 shadow-[0_1px_0_rgba(18,19,23,0.03)] transition-all duration-300 hover:-translate-y-1 hover:border-ink/20 hover:shadow-[0_24px_48px_-24px_rgba(18,19,23,0.25)] md:p-8 ${className}`}
    >
      <Icon>{icon}</Icon>
      <h3 className="mt-5 text-xl font-medium tracking-tight">{title}</h3>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-soft text-pretty">{text}</p>
      {children}
    </article>
  );
}

export function Showcase() {
  return (
    <section id="produto" className="relative isolate overflow-hidden bg-[#f7f9fc] py-24 md:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(50% 30% at 50% 0%, rgba(83,109,254,0.10), transparent 70%), radial-gradient(35% 25% at 90% 45%, rgba(52,168,255,0.07), transparent 70%)",
        }}
      />

      <div className="mx-auto w-full max-w-6xl px-5 md:px-8">
        {/* cabeçalho */}
        <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3.5 py-1.5 text-sm font-medium text-ink-soft shadow-sm">
            <span className="size-1.5 rounded-full bg-[#536dfe]" />
            Veja em ação
          </span>
          <h2 className="mt-6 text-[clamp(2rem,4.4vw,3.6rem)] font-medium leading-[1.06] tracking-[-0.03em] text-balance">
            Uma IDE para cada agente? <span className="text-[#536dfe]">Aqui é tudo em uma.</span>
          </h2>
          <p className="mt-5 max-w-2xl text-[clamp(1rem,1.3vw,1.15rem)] leading-relaxed text-ink-soft text-pretty">
            Alternar entre janelas, IDEs e modelos a cada tarefa só rouba o seu foco.{" "}
            <span className="font-medium text-[#536dfe]">
              No Dev Assistant, você pede, acompanha e revisa tudo em um único lugar.
            </span>
          </p>
        </Reveal>

        {/* vídeo */}
        <Reveal delay={0.1} className="relative mt-14 md:mt-16">
          <div
            aria-hidden
            className="absolute -inset-x-6 -bottom-10 -top-6 -z-10 rounded-[3rem] bg-gradient-to-br from-[#536dfe]/25 via-[#34a8ff]/15 to-[#7c4dff]/25 blur-3xl"
          />
          <div className="overflow-hidden rounded-[1.75rem] border border-ink/10 bg-white p-1.5 shadow-[0_40px_80px_-30px_rgba(18,19,23,0.35)] md:rounded-[2rem] md:p-2">
            <div className="overflow-hidden rounded-[1.25rem] md:rounded-[1.5rem]">
              <DemoVideo src="/video/dev-assistant-demo.mp4" poster="/video/dev-assistant-poster.jpg" />
            </div>
          </div>
        </Reveal>

        {/* números */}
        <Reveal delay={0.1}>
          <dl className="mt-10 grid gap-3 sm:grid-cols-3 md:mt-12">
            {STATS.map((s) => (
              <div key={s.label} className="rounded-2xl border border-ink/10 bg-white/70 px-6 py-5 backdrop-blur">
                <dt className="text-2xl font-medium tracking-tight">{s.value}</dt>
                <dd className="mt-1 text-sm leading-snug text-ink-soft">{s.label}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        {/* recursos */}
        <div className="mt-24 md:mt-32">
          <Reveal className="max-w-2xl">
            <h3 className="text-[clamp(1.7rem,3.2vw,2.6rem)] font-medium leading-[1.1] tracking-[-0.025em] text-balance">
              Tudo que você precisa para delegar com confiança.
            </h3>
          </Reveal>

          <div className="mt-10 grid gap-4 md:grid-cols-6">
            <Reveal className="md:col-span-4">
              <FeatureCard
                className="h-full"
                icon={<><path d="M12 3v4m0 10v4M3 12h4m10 0h4" /><circle cx="12" cy="12" r="3.2" /></>}
                title="Todos os agentes, uma só central"
                text="Use Claude Code, Codex, Cursor e Antigravity no mesmo fluxo, em todos os seus projetos, sem decorar um painel diferente para cada ferramenta."
              >
                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Agentes compatíveis">
                  {AGENTS.map((a) => (
                    <li key={a} className="rounded-full border border-ink/10 bg-mist px-3.5 py-1.5 text-sm font-medium text-ink">
                      {a}
                    </li>
                  ))}
                </ul>
              </FeatureCard>
            </Reveal>

            <Reveal delay={0.08} className="md:col-span-2">
              <FeatureCard
                className="h-full"
                icon={<><path d="M12 3 4 6v6c0 4.5 3.2 7.6 8 9 4.8-1.4 8-4.5 8-9V6l-8-3Z" /><path d="m9 12 2 2 4-4" /></>}
                title="Seu aval, sempre"
                text="Antes de um commit e push, o Dev Assistant explica o que vai fazer e espera a sua confirmação."
              />
            </Reveal>

            <Reveal className="md:col-span-2">
              <FeatureCard
                className="h-full"
                icon={<><path d="M3 12h4l2.5-6 5 12L17 12h4" /></>}
                title="Acompanhe ao vivo"
                text="Veja o que o agente está lendo, editando e escrevendo, passo a passo e com o tempo decorrido."
              />
            </Reveal>

            <Reveal delay={0.08} className="md:col-span-4">
              <FeatureCard
                className="h-full"
                icon={<><path d="M7 4v10a3 3 0 0 0 3 3h7" /><circle cx="7" cy="4" r="1.5" /><circle cx="18" cy="17" r="1.5" /><path d="M7 9h6" /></>}
                title="Revise cada alteração antes de aceitar"
                text="Arquivos alterados na solicitação, com linhas adicionadas e removidas e o diff completo à mão, para você aprovar com segurança."
              >
                <div className="mt-6 overflow-hidden rounded-2xl bg-ink font-mono text-[13px] leading-6 text-white/80" aria-hidden>
                  <div className="flex gap-3 bg-[#0f2a1c] px-4 text-[#7ee2a8]"><span className="select-none opacity-60">+</span>import {"{ findCoupon }"} from &quot;./coupons&quot;;</div>
                  <div className="flex gap-3 bg-[#3a1717] px-4 text-[#ff9b9b]"><span className="select-none opacity-60">−</span>const total = items.reduce(…);</div>
                  <div className="flex gap-3 bg-[#0f2a1c] px-4 text-[#7ee2a8]"><span className="select-none opacity-60">+</span>const discount = findCoupon(coupon)?.percent ?? 0;</div>
                </div>
              </FeatureCard>
            </Reveal>
          </div>
        </div>

        {/* como funciona */}
        <div className="mt-24 md:mt-32">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-medium uppercase tracking-[0.14em] text-ink-soft">Como funciona</span>
            <h3 className="mt-3 text-[clamp(1.7rem,3.2vw,2.6rem)] font-medium leading-[1.1] tracking-[-0.025em] text-balance">
              Você pede. Você decide.
            </h3>
          </Reveal>
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.n}>
                <Reveal delay={i * 0.08} className="h-full">
                  <div className="relative h-full rounded-3xl border border-ink/10 bg-white p-7">
                    <span className="text-sm font-medium tabular-nums text-[#536dfe]">{s.n}</span>
                    <h4 className="mt-4 text-xl font-medium tracking-tight">{s.title}</h4>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-soft text-pretty">{s.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>

        {/* CTA final */}
        <Reveal className="mt-24 md:mt-32">
          <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-14 text-center text-white md:px-12 md:py-20">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(60% 80% at 50% 120%, rgba(83,109,254,0.55), transparent 70%), radial-gradient(35% 50% at 10% 0%, rgba(52,168,255,0.25), transparent 70%), radial-gradient(35% 50% at 90% 0%, rgba(124,77,255,0.25), transparent 70%)",
              }}
            />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-sm font-medium backdrop-blur">
                Versão Beta · Windows e Mac
              </span>
              <h3 className="mx-auto mt-6 max-w-2xl text-[clamp(1.9rem,4vw,3.2rem)] font-medium leading-[1.06] tracking-[-0.03em] text-balance">
                Comece a delegar hoje.
              </h3>
              <p className="mx-auto mt-4 max-w-xl text-[clamp(1rem,1.3vw,1.15rem)] leading-relaxed text-white/70 text-pretty">
                Baixe o Dev Assistant e coloque seus agentes para trabalhar, com você no controle de cada decisão.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <DownloadLink
                  href={WINDOWS_DOWNLOAD_URL}
                  className="inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-medium text-ink transition-transform hover:scale-[1.03] active:scale-[0.98]"
                >
                  Baixar para Windows
                </DownloadLink>
                <DownloadLink
                  href={MAC_ARM64_DOWNLOAD_URL}
                  className="inline-flex h-12 items-center rounded-full border border-white/25 bg-white/10 px-6 text-[15px] font-medium text-white backdrop-blur transition-colors hover:bg-white/20"
                >
                  Mac (Apple Silicon)
                </DownloadLink>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center rounded-full px-5 text-[15px] font-medium text-white/80 transition-colors hover:text-white"
                >
                  Ver no GitHub →
                </a>
              </div>
              <p className="mt-4 text-xs text-white/60">
                Mac Intel?{" "}
                <DownloadLink href={MAC_X64_DOWNLOAD_URL} className="underline underline-offset-4 decoration-white/40 transition-colors hover:text-white">
                  Baixe a versão x64
                </DownloadLink>
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
