"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight, LogOut, Moon, ShieldCheck, UserRound, Users } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { useScopedData } from "@/components/scoped-data";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { PageHeader } from "@/components/page-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { roleLabels } from "@/lib/utils";
import { useRouter } from "next/navigation";

export default function OwnProfilePage() {
  const data = useScopedData();
  const { signOut } = useApp();
  const router = useRouter();
  const person = data.disciples[0];
  const user = data.currentUser;

  async function handleSignOut() {
    if (!window.confirm("Deseja sair do aplicativo?")) return;
    await signOut();
    router.push("/entrar");
  }

  return (
    <>
      <PageHeader
        eyebrow="Conta e privacidade"
        title="Meu perfil"
        description="Seus dados pessoais, preferências e direitos de titular da LGPD."
        action={<ThemeToggle />}
      />

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
          <Avatar src={user.photoUrl ?? person?.photoUrl} name={user.name} size="xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2">
              <Badge>{roleLabels[user.role]}</Badge>
              <Badge tone="gray">{user.email || "Acesso local"}</Badge>
            </div>
            <h2 className="mt-3 font-display text-3xl font-semibold">{user.name}</h2>
            <p className="mt-1 text-sm font-semibold text-muted">{person ? `Cadastrado em ${person.joinedAt.split("-").reverse().join("/")}` : "Acesso administrativo"}</p>
          </div>
          {person && (
            <Link className="btn btn-primary shrink-0" href={`/discipulos/${person.id}`}>Ver meu discípulo <ArrowRight className="size-4" /></Link>
          )}
        </div>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><UserRound className="size-5 text-primary" /> Dados permitidos</h2>
          <p className="mt-2 text-sm leading-6 text-muted">No perfil do discípulo você pode corrigir nome, nascimento, telefone e foto. Vínculos, situações e trilho são atualizados pela liderança.</p>
          {person && <Link className="btn btn-secondary mt-4" href={`/discipulos/${person.id}`}>Abrir dados pessoais <ChevronRight className="size-4" /></Link>}
        </section>
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-primary" /> Privacidade</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Consulte como os dados religiosos são tratados e exercite seus direitos de correção ou exclusão.</p>
          <a className="btn btn-secondary mt-4" href="/privacidade" target="_blank">Abrir política <ChevronRight className="size-4" /></a>
        </section>
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Moon className="size-5 text-primary" /> Aparência</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Alterne o tema agora; a preferência fica salva neste dispositivo.</p>
          <div className="mt-4"><ThemeToggle /></div>
        </section>
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><LogOut className="size-5 text-danger" /> Sair</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Encerre a sessão para proteger o acesso em aparelhos compartilhados.</p>
          <button className="btn btn-danger mt-4" onClick={handleSignOut}><LogOut className="size-4" /> Sair do aplicativo</button>
        </section>
      </div>

      {!person && user.role === "discipulo" && (
        <section className="soft-panel mt-4 p-5">
          <h2 className="font-semibold">Cadastro de discípulo pendente</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Seu acesso ainda não está vinculado a um cadastro de discípulo. A liderança fará esse vínculo após a aprovação.</p>
          <Link className="btn btn-secondary mt-4" href="/painel"><Users className="size-4" /> Voltar ao painel</Link>
        </section>
      )}
    </>
  );
}
