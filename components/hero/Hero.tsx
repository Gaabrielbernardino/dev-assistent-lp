import { DownloadLink } from "./DownloadLink";
import { DownloadMenu } from "./DownloadMenu";
import { Mascot } from "./Mascot";
import { ParticleField } from "./ParticleField";

const NAV = ["Produto", "Preços", "Blog", "Docs"];
export const GITHUB_URL = "https://github.com/Gaabrielbernardino/dev-assistent";
/** instaladores anexados à release (nomes definidos em apps/desktop/electron-builder.yml) */
const RELEASE_VERSION = "0.0.9";
const RELEASE_BASE_URL = `${GITHUB_URL}/releases/download/v${RELEASE_VERSION}`;
export const WINDOWS_DOWNLOAD_URL = `${RELEASE_BASE_URL}/Dev-Assistant-Setup-${RELEASE_VERSION}.exe`;
export const MAC_ARM64_DOWNLOAD_URL = `${RELEASE_BASE_URL}/Dev-Assistant-${RELEASE_VERSION}-mac-arm64.dmg`;
export const MAC_X64_DOWNLOAD_URL = `${RELEASE_BASE_URL}/Dev-Assistant-${RELEASE_VERSION}-mac-x64.dmg`;
const GITHUB_API_URL = "https://api.github.com/repos/Gaabrielbernardino/dev-assistent";

/** estrelas do repositório; cache de 1h (API sem token = 60 req/h). Em falha, o botão aparece sem contador. */
async function getGitHubStars(): Promise<number | null> {
  try {
    const res = await fetch(GITHUB_API_URL, {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data: { stargazers_count?: unknown } = await res.json();
    return typeof data.stargazers_count === "number" ? data.stargazers_count : null;
  } catch {
    return null;
  }
}

const formatStars = (n: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n).toLowerCase();

function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M16 3c1.4 0 2-1.6 3-2 .2 1.4-.2 2.5-.8 3.2C24.6 5.4 30 11 30 18.5 30 25 24 29 16 29S2 25 2 18.5C2 10.8 8.3 3 16 3Z" fill="#121317" />
      <ellipse cx="16" cy="18" rx="9.5" ry="6.6" fill="#24262b" />
      <ellipse cx="12.4" cy="18" rx="1.9" ry="2.5" fill="#fff" />
      <ellipse cx="19.6" cy="18" rx="1.9" ry="2.5" fill="#fff" />
    </svg>
  );
}

function WindowsIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden fill="currentColor">
      <path d="M0 2.2 6.5 1.3v6.3H0V2.2Zm7.3-1L16 0v7.6H7.3V1.2ZM0 8.4h6.5v6.3L0 13.8V8.4Zm7.3 0H16V16l-8.7-1.2V8.4Z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden fill="currentColor">
      <path d="M11.18 8.5c-.02-1.83 1.5-2.71 1.57-2.75-.86-1.25-2.19-1.42-2.66-1.44-1.13-.11-2.2.66-2.77.66-.57 0-1.46-.65-2.4-.63-1.23.02-2.37.72-3 1.82-1.28 2.22-.33 5.5.92 7.3.61.88 1.34 1.87 2.3 1.83.92-.04 1.27-.6 2.39-.6 1.11 0 1.43.6 2.4.58 1-.02 1.62-.9 2.22-1.78.7-1.02.99-2.01 1.01-2.06-.02-.01-1.93-.74-1.95-2.93ZM9.35 3.12c.51-.62.85-1.47.76-2.32-.73.03-1.62.49-2.14 1.1-.47.54-.88 1.41-.77 2.24.82.06 1.64-.41 2.15-1.02Z" />
    </svg>
  );
}

function GitHubIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function ForkIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden fill="currentColor">
      <path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden fill="currentColor">
      <path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z" />
    </svg>
  );
}

async function Navbar() {
  const stars = await getGitHubStars();
  return (
    <header className="relative z-30 mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between px-5 md:px-8">
      <a href="#" className="flex items-center gap-2.5 text-[17px] font-medium tracking-tight">
        <LogoMark className="size-7" />
        Dev Assistant
      </a>
      <nav className="hidden items-center gap-1 md:flex">
        {NAV.map((item) => (
          <a
            key={item}
            href={item === "Produto" ? "#produto" : "#"}
            className="rounded-full px-4 py-2 text-[15px] text-ink-soft transition-colors hover:bg-mist hover:text-ink"
          >
            {item}
          </a>
        ))}
      </nav>
      <div className="flex items-center gap-2">
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={
            stars === null
              ? "Dev Assistant no GitHub"
              : `Dev Assistant no GitHub — ${stars} ${stars === 1 ? "estrela" : "estrelas"}`
          }
          className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-[15px] font-medium text-ink-soft transition-colors hover:bg-mist hover:text-ink sm:px-4"
        >
          <GitHubIcon className="size-[18px]" />
          <span className="hidden sm:inline">GitHub</span>
          {stars !== null && (
            <span className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-white/70 px-2 py-0.5 text-[13px] tabular-nums text-ink">
              <StarIcon />
              {formatStars(stars)}
            </span>
          )}
        </a>
        <DownloadMenu
          options={[
            { label: "Windows", hint: "Instalador .exe", href: WINDOWS_DOWNLOAD_URL, icon: <WindowsIcon /> },
            { label: "Mac (Apple Silicon)", hint: "M1, M2, M3 e M4 · .dmg", href: MAC_ARM64_DOWNLOAD_URL, icon: <AppleIcon /> },
            { label: "Mac (Intel)", hint: "Versão x64 · .dmg", href: MAC_X64_DOWNLOAD_URL, icon: <AppleIcon /> },
          ]}
        />
      </div>
    </header>
  );
}

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[max(100svh,640px)] flex-col overflow-hidden bg-white">
      {/* brilho suave no fundo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 45% at 50% 100%, rgba(83,109,254,0.10), transparent 70%), radial-gradient(40% 35% at 15% 85%, rgba(52,168,255,0.08), transparent 70%), radial-gradient(40% 35% at 85% 85%, rgba(124,77,255,0.08), transparent 70%)",
        }}
      />
      <ParticleField className="absolute inset-0 -z-10 h-full w-full" />

      <Navbar />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center px-6 pt-[clamp(32px,7vh,96px)] text-center">
        <div className="fade-up flex items-center gap-2.5 text-lg font-medium text-ink-soft" style={{ animationDelay: "0.05s" }}>
          <LogoMark className="size-7" />
          Dev Assistant
        </div>

        <h1
          className="fade-up mt-5 text-[clamp(1.4rem,min(calc((100vw-3rem)/11.5),max(5.4vw,2.4rem)),4.75rem)] font-medium whitespace-nowrap leading-[1.04] tracking-[-0.035em] text-balance"
          style={{ animationDelay: "0.15s" }}
        >
          Você decide.
          <br />
          Seus agentes entregam.
        </h1>

        <p
          className="fade-up mt-5 max-w-xl text-[clamp(1rem,1.4vw,1.2rem)] leading-relaxed text-ink-soft text-pretty"
          style={{ animationDelay: "0.3s" }}
        >
          Uma só central de comando para orquestrar Claude Code, Codex, Cursor e Antigravity em todos os seus projetos — planeja,
          executa, revisa e só pede o seu aval quando importa.
        </p>

        <div className="fade-up mt-8 flex flex-wrap items-start justify-center gap-3" style={{ animationDelay: "0.45s" }}>
          <div className="flex items-start justify-center gap-2 sm:gap-3">
            <DownloadLink
              href={WINDOWS_DOWNLOAD_URL}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-[13px] font-medium text-white sm:h-12 sm:gap-2.5 sm:px-6 sm:text-[15px] shadow-[0_8px_24px_-8px_rgba(18,19,23,0.5)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <WindowsIcon />
              <span>
                <span className="hidden sm:inline">Baixar para </span>Windows
              </span>
            </DownloadLink>
            <div className="flex flex-col items-center gap-2">
              <DownloadLink
                href={MAC_ARM64_DOWNLOAD_URL}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-[13px] font-medium text-white sm:h-12 sm:gap-2.5 sm:px-6 sm:text-[15px] shadow-[0_8px_24px_-8px_rgba(18,19,23,0.5)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
              >
                <AppleIcon />
                Mac (Apple Silicon)
              </DownloadLink>
              <p className="text-xs text-ink-soft">
                Mac Intel?{" "}
                <DownloadLink
                  href={MAC_X64_DOWNLOAD_URL}
                  className="underline underline-offset-4 decoration-ink/40 transition-colors hover:text-ink hover:decoration-ink"
                >
                  Baixe a versão x64
                </DownloadLink>
              </p>
            </div>
          </div>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center gap-2.5 rounded-full border border-ink/15 bg-white/70 px-6 text-[15px] font-medium text-ink backdrop-blur transition-colors hover:border-ink/30 hover:bg-white"
          >
            <GitHubIcon />
            Fork no GitHub
            <ForkIcon />
          </a>
        </div>
      </div>

      {/* mascote espiando por cima da dobra: a base da imagem (corte reto) é a borda inferior da hero */}
      <div className="absolute bottom-0 left-1/2 z-20 w-[clamp(220px,min(31vw,44vh),450px)] -translate-x-1/2">
        <Mascot />
      </div>
    </section>
  );
}
