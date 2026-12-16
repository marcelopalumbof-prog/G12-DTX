import Link from "next/link";
import { Users } from "lucide-react";

export function AuthFrame({ children, title, description }: { children: React.ReactNode; title: string; description: string }) {
  return (
    <main className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-sidebar p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <NetworkPattern />
        <Link href="/" className="relative z-10 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-primary text-white"><Users className="size-6" /></span>
          <span>
            <strong className="block font-display text-xl">Gerações</strong>
            <span className="text-xs font-semibold text-white/60">discipulado em rede</span>
          </span>
        </Link>
        <div className="relative z-10 max-w-xl">
          <p className="eyebrow text-primary-soft">Cada pessoa importa</p>
          <h1 className="mt-3 font-display text-5xl font-medium leading-[1.12]">
            A caminhada inteira, de um só olhar.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-white/70">
            Células, gerações e lideranças organizadas com cuidado, clareza e respeito à privacidade.
          </p>
        </div>
        <div className="relative z-10 flex gap-8 border-t border-white/15 pt-6 text-sm">
          <span><strong className="block font-display text-2xl">1</strong><span className="text-white/60">rede de liderança</span></span>
          <span><strong className="block font-display text-2xl">5</strong><span className="text-white/60">etapas no trilho</span></span>
          <span><strong className="block font-display text-2xl">LGPD</strong><span className="text-white/60">dados protegidos</span></span>
        </div>
      </section>

      <section className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:justify-center lg:px-16">
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-sidebar text-white"><Users className="size-4" /></span>
            <strong className="font-display text-lg">Gerações</strong>
          </Link>
        </div>
        <div className="mx-auto w-full max-w-md">
          <h2 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h2>
          <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
          <div className="mt-8">{children}</div>
        </div>
        <p className="mx-auto mt-10 max-w-md text-center text-xs leading-5 text-muted">
          Ao continuar, você concorda com os <Link href="/privacidade" className="font-bold text-primary underline-offset-4 hover:underline">termos de uso e privacidade</Link>.
        </p>
      </section>
    </main>
  );
}

function NetworkPattern() {
  return (
    <svg className="absolute inset-0 size-full opacity-30" viewBox="0 0 800 800" aria-hidden="true">
      <g fill="none" stroke="#6fd39b" strokeWidth="1.2">
        <path d="M120 170L300 250 470 160 640 300M300 250L260 460 470 540 640 300M260 460L120 620M470 160L470 540" />
        <path d="M640 300L730 520 520 680 260 460" />
      </g>
      <g fill="#6fd39b">
        <circle cx="120" cy="170" r="7" /><circle cx="300" cy="250" r="11" /><circle cx="470" cy="160" r="7" />
        <circle cx="640" cy="300" r="11" /><circle cx="260" cy="460" r="7" /><circle cx="470" cy="540" r="11" />
        <circle cx="120" cy="620" r="7" /><circle cx="730" cy="520" r="7" /><circle cx="520" cy="680" r="7" />
      </g>
    </svg>
  );
}
