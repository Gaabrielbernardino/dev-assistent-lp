import type { Metadata } from "next";
import { Google_Sans } from "next/font/google";
import "./globals.css";

const googleSans = Google_Sans({
  subsets: ["latin"],
  variable: "--font-google-sans",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Dev Assistant — todos os seus agentes de código, uma só central de comando",
  description:
    "Orquestre Claude Code, Codex, Cursor e Antigravity em todos os seus projetos. Você decide, os agentes entregam — e nada de alto impacto roda sem o seu aval.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={googleSans.variable}>
      <body>{children}</body>
    </html>
  );
}
