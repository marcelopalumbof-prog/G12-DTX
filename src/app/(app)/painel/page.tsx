"use client";

import Link from "next/link";
import { CalendarDays, CheckCircle2, GitFork, Users, UserRoundCheck, Activity, ArrowUpRight } from "lucide-react";
import { useScopedData } from "@/components/scoped-data";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { PageHeader, ProgressRing, StatCard } from "@/components/page-header";
import { getMonthBirthdays, buildLeaderPath } from "@/lib/disciples";
import { dayLabels, formatDate, getAge } from "@/lib/utils";

export default function DashboardPage() {
  const data = useScopedData();
  const user = data.currentUser;
  const people = data.disciples;

  if (user.role === "discipulo") return <OwnProfileDashboard />;

  const active = people.filter((person) => person.generalStatus === "ativo").length;
  const inactive = people.length - active;
  const trackCells = people.flatMap((person) => person.track);
  const completed = trackCells.filter((item) => item.status === "concluido").length;
  const inProgress = trackCells.filter((item) => item.status === "em_andamento").length;
  const averageProgress = trackCells.length ? Math.round(((completed + inProgress * 0.5) / trackCells.length) * 100) : 0;
  const birthdays = getMonthBirthdays(people);
  const upcoming = data.cells.slice(0, 3);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const month = new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(new Date());

  return (
    <>
      <PageHeader
        eyebrow={`${data.settings.churchName} · ${month}`}
        title={`${greeting}, ${user.name.split(" ")[0]}`}
        description="A visão de hoje da rede de discipulado, atualizada de acordo com o seu acesso."
        action={<Link className="btn btn-primary" href="/discipulos"><Users className="size-4" /> Ver discípulos</Link>}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="relative overflow-hidden rounded-[20px] bg-sidebar p-5 text-white sm:p-7 lg:col-span-7">
          <div className="absolute -right-12 -top-16 size-64 rounded-full bg-primary/25 blur-2xl" aria-hidden="true" />
          <div className="relative flex h-full flex-col justify-between gap-7 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-extrabold text-primary-soft">Rede de discipulado</p>
              <strong className="mt-2 block font-display text-6xl font-medium leading-none sm:text-7xl">{people.length}</strong>
              <p className="mt-2 text-sm font-semibold text-white/65">pessoas acompanhadas no seu escopo</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">{data.cells.length} células</span>
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">{data.generations.length} gerações</span>
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">{active} ativos</span>
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-2xl bg-black/15 p-4">
              <ProgressRing value={averageProgress} size={104} stroke={9} label="do trilho" />
              <div className="max-w-36">
                <p className="text-xs font-extrabold text-white/70">Progresso geral</p>
                <strong className="mt-1 block text-sm leading-5">{completed} etapas concluídas</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 lg:col-span-5 lg:grid-cols-1">
          <StatCard icon={UserRoundCheck} label="Ativos" value={active} detail={`${people.length ? Math.round((active / people.length) * 100) : 0}% da rede`} tone="green" />
          <StatCard icon={Activity} label="Inativos" value={inactive} detail="precisam de atenção" tone="red" />
          <div className="col-span-2 lg:col-span-1">
            <StatCard icon={CheckCircle2} label="Etapas concluídas" value={completed} detail={`${inProgress} em andamento`} tone="gray" />
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="card overflow-hidden lg:col-span-2">
          <header className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <p className="eyebrow">Próximos encontros</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Células em movimento</h2>
            </div>
            <Link href="/celulas" className="btn btn-ghost text-xs">Ver todas <ArrowUpRight className="size-4" /></Link>
          </header>
          <div className="divide-y divide-border">
            {upcoming.map((cell) => {
              const leader = people.find((person) => person.id === cell.leaderId);
              const count = people.filter((person) => person.cellId === cell.id).length;
              return (
                <Link key={cell.id} href={`/celulas?id=${cell.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-surface-soft">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft font-display text-lg font-semibold text-primary">{dayLabels[cell.meetingDay][0]}</span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm">{cell.name}</strong>
                    <span className="block truncate text-xs font-semibold text-muted">{dayLabels[cell.meetingDay]} · {cell.meetingTime} · {cell.meetingPlace}</span>
                  </span>
                  <span className="hidden text-right sm:block">
                    <strong className="block text-sm">{count}/{cell.discipleLimit}</strong>
                    <span className="block text-[0.68rem] font-bold text-muted">{leader?.name ?? "Sem líder"}</span>
                  </span>
                </Link>
              );
            })}
            {!upcoming.length && <p className="px-5 py-8 text-center text-sm text-muted">Nenhuma célula no seu escopo.</p>}
          </div>
        </section>

        <section className="card overflow-hidden">
          <header className="border-b border-border px-5 py-4">
            <p className="eyebrow">{month}</p>
            <h2 className="mt-1 flex items-center gap-2 font-display text-xl font-semibold"><CalendarDays className="size-5 text-accent" /> Aniversariantes</h2>
          </header>
          <div className="divide-y divide-border">
            {birthdays.slice(0, 5).map((person) => {
              const day = new Date(`${person.birthDate}T12:00:00`).getDate();
              return (
                <Link key={person.id} href={`/discipulos/${person.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-surface-soft">
                  <Avatar src={person.photoUrl} name={person.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm">{person.name}</strong>
                    <span className="text-xs font-semibold text-muted">{getAge(person.birthDate)} anos</span>
                  </span>
                  <Badge tone={day === new Date().getDate() ? "green" : "amber"}>{day}/{new Date().getMonth() + 1}</Badge>
                </Link>
              );
            })}
            {!birthdays.length && <p className="px-5 py-8 text-center text-sm text-muted">Nenhum aniversariante este mês.</p>}
          </div>
        </section>
      </div>
    </>
  );
}

function OwnProfileDashboard() {
  const data = useScopedData();
  const person = data.disciples[0];
  if (!person) {
    return <PageHeader eyebrow="Meu acompanhamento" title="Perfil em preparação" description="Ainda não há um cadastro de discípulo vinculado ao seu acesso." />;
  }
  const path = data.leaderPath.length ? data.leaderPath : buildLeaderPath(person, data.disciples);
  const cell = data.cells.find((item) => item.id === person.cellId);
  const completed = person.track.filter((item) => item.status === "concluido").length;
  const percentage = data.trackSteps.length ? (completed / data.trackSteps.length) * 100 : 0;
  const birthday = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long" }).format(new Date(`${person.birthDate}T12:00:00`));

  return (
    <>
      <PageHeader eyebrow="Minha caminhada" title={`Olá, ${person.name.split(" ")[0]}`} description="Acompanhe seu perfil, seu líder e as etapas do seu trilho." action={<Link className="btn btn-primary" href="/perfil"><GitFork className="size-4" /> Editar perfil</Link>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar src={person.photoUrl} name={person.name} size="xl" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-2">
                <Badge dot>{person.generalStatus === "ativo" ? "Ativo" : "Inativo"}</Badge>
                <Badge tone="gray">{cell?.name ?? "Sem célula"}</Badge>
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold">{person.name}</h2>
              <p className="mt-1 text-sm font-semibold text-muted">Nascimento: {formatDate(person.birthDate)} · Entrada: {formatDate(person.joinedAt)}</p>
            </div>
            <div className="shrink-0">
              <ProgressRing value={percentage} label="do trilho" />
            </div>
          </div>
          <div className="mt-6 border-t border-border pt-5">
            <p className="eyebrow">Meu líder</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-bold">
              {path.map((item, index) => (
                <span key={item.id} className="flex items-center gap-2">
                  {index > 0 && <span className="text-muted">›</span>}
                  <span className="rounded-full bg-primary-soft px-3 py-1.5 text-primary">{item.name}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="card p-5">
          <p className="eyebrow">Próximo aniversário</p>
          <p className="mt-2 font-display text-3xl font-semibold">{birthday}</p>
          <p className="mt-1 text-sm font-semibold text-muted">{getAge(person.birthDate)} anos</p>
          <div className="mt-5 space-y-3 border-t border-border pt-5">
            <div className="flex justify-between text-sm"><span className="text-muted">Participação</span><strong>{person.participation === "medio" ? "Média" : person.participation}</strong></div>
            <div className="flex justify-between text-sm"><span className="text-muted">Cultos</span><strong>{person.servicesStatus === "ativo" ? "Ativo" : "Inativo"}</strong></div>
            <div className="flex justify-between text-sm"><span className="text-muted">Geração</span><strong>{person.generationStatus === "ativo" ? "Ativa" : "Inativa"}</strong></div>
          </div>
        </section>
      </div>
    </>
  );
}
