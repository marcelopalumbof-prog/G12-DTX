"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpenCheck,
  Building2,
  ChevronRight,
  GitFork,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useApp } from "./app-provider";
import { ThemeToggle } from "./theme-toggle";
import { roleLabels, cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { Role } from "@/types";

interface NavItem { href: string; label: string; icon: LucideIcon }

const allItems: NavItem[] = [
  { href: "/painel", label: "Painel", icon: LayoutDashboard },
  { href: "/geracoes", label: "Gerações", icon: Sparkles },
  { href: "/celulas", label: "Células", icon: Building2 },
  { href: "/discipulos", label: "Discípulos", icon: Users },
  { href: "/arvore", label: "Árvore", icon: GitFork },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
  { href: "/perfil", label: "Meu perfil", icon: BookOpenCheck },
];

function allowedItems(role: string) {
  if (role === "admin") return allItems.filter((item) => item.href !== "/perfil");
  if (role === "lider_geracao") return allItems.filter((item) => !["/configuracoes", "/perfil"].includes(item.href));
  if (role === "lider_celula") return allItems.filter((item) => !["/configuracoes", "/perfil"].includes(item.href));
  return allItems.filter((item) => ["/painel", "/perfil"].includes(item.href));
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { data, signOut } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const items = allowedItems(data.currentUser.role);
  const primary = items.filter((item) => ["/painel", "/discipulos", "/arvore", "/geracoes", "/celulas", "/perfil"].includes(item.href)).slice(0, 4);
  const remaining = items.filter((item) => !primary.some((row) => row.href === item.href));

  async function handleSignOut() {
    if (!window.confirm("Deseja sair do aplicativo?")) return;
    await signOut();
    router.push("/entrar");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <Link href="/painel" className="flex h-20 items-center gap-3 px-6">
          <BrandMark />
          <span>
            <strong className="block font-display text-lg leading-none">Gerações</strong>
            <span className="text-[0.7rem] font-bold text-muted">discipulado em rede</span>
          </span>
        </Link>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navegação principal">
          {items.map((item) => (
            <NavLink key={item.href} item={item} active={pathname.startsWith(item.href)} />
          ))}
        </nav>

        <div className="border-t border-border p-4">
          <DemoRoleSwitcher />
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="min-w-0">
              <strong className="block truncate text-sm">{data.currentUser.name}</strong>
              <span className="block truncate text-[0.7rem] font-semibold text-muted">{roleLabels[data.currentUser.role]}</span>
            </span>
            <ThemeToggle />
          </div>
          <button className="btn btn-ghost w-full justify-start px-2 text-sm" onClick={handleSignOut}>
            <LogOut className="size-4" /> Sair
          </button>
        </div>
      </aside>

      <header className="no-print sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:hidden">
        <Link href="/painel" className="flex items-center gap-2">
          <BrandMark small />
          <strong className="font-display text-lg">Gerações</strong>
        </Link>
        <ThemeToggle />
      </header>

      <main className="min-h-dvh pb-28 lg:ml-64 lg:pb-8">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10 lg:py-8">{children}</div>
      </main>

      <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden" aria-label="Navegação inferior">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {primary.map((item) => (
            <MobileLink key={item.href} item={item} active={pathname.startsWith(item.href)} />
          ))}
          <button
            className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[0.67rem] font-bold", moreOpen ? "text-primary" : "text-muted")}
            onClick={() => setMoreOpen(!moreOpen)}
            aria-expanded={moreOpen}
          >
            {moreOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            {moreOpen ? "Fechar" : "Mais"}
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div className="no-print fixed inset-0 z-50 bg-black/45 lg:hidden" onMouseDown={(event) => event.target === event.currentTarget && setMoreOpen(false)}>
          <div className="rise-in absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-border bg-surface p-4 pb-[max(20px,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <strong className="font-display text-lg">Mais opções</strong>
              <button className="icon-button" onClick={() => setMoreOpen(false)} aria-label="Fechar menu"><X className="size-5" /></button>
            </div>
            <DemoRoleSwitcher compact onSelect={() => setMoreOpen(false)} />
            <div className="space-y-1">
              {remaining.map((item) => (
                <button
                  key={item.href}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-bold hover:bg-surface-soft"
                  onClick={() => { setMoreOpen(false); router.push(item.href); }}
                >
                  <item.icon className="size-5 text-primary" /> {item.label}
                  <ChevronRight className="ml-auto size-4 text-muted" />
                </button>
              ))}
              <button className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-bold text-danger hover:bg-danger-soft" onClick={handleSignOut}>
                <LogOut className="size-5" /> Sair
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold transition",
        active ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-soft hover:text-foreground",
      )}
      aria-current={active ? "page" : undefined}
    >
      <item.icon className="size-5" aria-hidden="true" />
      {item.label}
    </Link>
  );
}

function MobileLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[0.67rem] font-bold", active ? "text-primary" : "text-muted")}
      aria-current={active ? "page" : undefined}
    >
      <item.icon className="size-5" aria-hidden="true" />
      <span>{item.label === "Discípulos" ? "Pessoas" : item.label}</span>
    </Link>
  );
}

function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-xl bg-sidebar text-white dark:text-primary-soft", small ? "size-9" : "size-10")}>
      <Users className={small ? "size-4" : "size-5"} />
    </span>
  );
}

function DemoRoleSwitcher({ compact = false, onSelect }: { compact?: boolean; onSelect?: () => void }) {
  const { data, switchDemoRole } = useApp();
  const router = useRouter();
  if (!data.isDemo) return null;

  return (
    <label className={cn("block", compact ? "mb-3" : "mb-4")}>
      <span className="mb-1 block text-[0.65rem] font-extrabold uppercase tracking-wider text-muted">Ver como · demonstração</span>
      <select
        className="field min-h-9 py-1.5 text-xs font-bold"
        value={data.currentUser.role}
        onChange={(event) => {
          switchDemoRole(event.target.value as Role);
          onSelect?.();
          router.push("/painel");
        }}
      >
        <option value="admin">Administrador</option>
        <option value="lider_geracao">Líder de geração</option>
        <option value="lider_celula">Líder de célula</option>
        <option value="discipulo">Discípulo</option>
      </select>
    </label>
  );
}
