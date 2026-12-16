"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, GitFork, Minus, Plus, Search, Users } from "lucide-react";
import { useScopedData } from "@/components/scoped-data";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { buildLeaderPath } from "@/lib/disciples";
import { cn } from "@/lib/utils";
import type { Disciple } from "@/types";

export default function LeadershipTreePage() {
  const data = useScopedData();
  const [generationFilter, setGenerationFilter] = useState("");
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());

  const people = useMemo(
    () => data.disciples.filter((person) => !generationFilter || person.generationId === generationFilter),
    [data.disciples, generationFilter],
  );
  const roots = useMemo(() => {
    const ids = new Set(people.map((person) => person.id));
    return people.filter((person) => !person.leaderId || !ids.has(person.leaderId)).sort((a, b) => a.name.localeCompare(b.name));
  }, [people]);
  const queryMatches = query.trim()
    ? people.filter((person) => person.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()))
    : [];

  function toggle(id: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const expandAll = collapsed.size === 0;

  return (
    <>
      <PageHeader
        eyebrow="Estrutura de liderança"
        title="Árvore de discípulos"
        description="Cada nível mostra quem cuida de quem. Toque em uma pessoa para abrir ou recolher a equipe abaixo dela."
        action={
          <button className="btn btn-secondary" onClick={() => {
            if (collapsed.size === 0) setCollapsed(new Set(people.map((person) => person.id)));
            else setCollapsed(new Set());
          }}>
            {expandAll ? <Minus className="size-4" /> : <Plus className="size-4" />} {expandAll ? "Recolher tudo" : "Expandir tudo"}
          </button>
        }
      />

      <div className="card mb-5 p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input className="field pl-10" type="search" placeholder="Localizar pessoa na árvore" aria-label="Localizar pessoa" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <select className="field sm:w-64" value={generationFilter} onChange={(event) => setGenerationFilter(event.target.value)} aria-label="Filtrar geração">
            <option value="">Todas as gerações</option>
            {data.generations.map((generation) => <option key={generation.id} value={generation.id}>{generation.name}</option>)}
          </select>
        </div>
      </div>

      {queryMatches.length ? (
        <section className="card overflow-hidden">
          <header className="border-b border-border px-5 py-4">
            <p className="eyebrow">Resultado da busca</p>
            <h2 className="mt-1 font-display text-xl font-semibold">{queryMatches.length} {queryMatches.length === 1 ? "pessoa" : "pessoas"}</h2>
          </header>
          <div className="divide-y divide-border">
            {queryMatches.map((person) => {
              const depth = buildLeaderPath(person, people).length - 1;
              return <TreeRow key={person.id} person={person} depth={depth} />;
            })}
          </div>
        </section>
      ) : roots.length ? (
        <div className="space-y-5">
          {roots.map((root) => (
            <TreeGroup key={root.id} root={root} people={people} data={data} collapsed={collapsed} toggle={toggle} depth={0} />
          ))}
        </div>
      ) : (
        <EmptyState icon={GitFork} title="Nenhuma liderança encontrada" description="Ajuste o filtro para visualizar a estrutura da rede." />
      )}

      <div className="mt-5 flex flex-wrap gap-4 text-[0.7rem] font-bold text-muted">
        <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-primary" /> Ativo</span>
        <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-danger" /> Inativo</span>
        <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-accent" /> Participação média</span>
        <span className="flex items-center gap-2"><Users className="size-3.5" /> Número interno indica discípulos diretos</span>
      </div>
    </>
  );
}

function TreeGroup({ root, people, data, collapsed, toggle, depth }: {
  root: Disciple;
  people: Disciple[];
  data: ReturnType<typeof useScopedData>;
  collapsed: Set<string>;
  toggle(id: string): void;
  depth: number;
}) {
  const generation = data.generations.find((item) => item.id === root.generationId);
  const children = people.filter((person) => person.leaderId === root.id).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <p className="eyebrow">{generation?.name ?? "Geração"}</p>
          <h2 className="mt-1 truncate font-display text-xl font-semibold">{root.name}</h2>
        </div>
        <Badge tone="green">{people.filter((person) => person.generationId === root.generationId).length} pessoas</Badge>
      </div>
      <ul className="space-y-3">
        <TreeNode person={root} childrenNodes={children} people={people} data={data} collapsed={collapsed} toggle={toggle} depth={depth} />
      </ul>
    </section>
  );
}

function TreeNode({ person, childrenNodes, people, data, collapsed, toggle, depth }: {
  person: Disciple;
  childrenNodes: Disciple[];
  people: Disciple[];
  data: ReturnType<typeof useScopedData>;
  collapsed: Set<string>;
  toggle(id: string): void;
  depth: number;
}) {
  const isOpen = !collapsed.has(person.id);
  const cell = data.cells.find((item) => item.id === person.cellId);

  return (
    <li className="relative">
      <div className={cn("card relative z-10 flex items-center gap-3 p-3 transition", person.generalStatus === "inativo" && "opacity-75")}>
        <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => childrenNodes.length && toggle(person.id)} aria-expanded={isOpen}>
          <span className="relative">
            <Avatar src={person.photoUrl} name={person.name} size="md" />
            <span className={cn("absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface", person.generalStatus === "ativo" ? "bg-primary" : "bg-danger")} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <strong className="truncate text-sm">{person.name}</strong>
              {depth > 0 && <span className="rounded-full bg-surface-soft px-1.5 py-0.5 text-[0.6rem] font-extrabold text-muted md:hidden">Nível {depth + 1}</span>}
            </span>
            <span className="mt-0.5 block truncate text-[0.7rem] font-semibold text-muted">{cell?.name ?? "Sem célula"} · {person.participation === "medio" ? "participação média" : `participação ${person.participation}`}</span>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-2">
          {!!childrenNodes.length && (
            <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-[0.7rem] font-extrabold text-primary" title={`${childrenNodes.length} discípulos diretos`}>
              {childrenNodes.length}
            </span>
          )}
          {!!childrenNodes.length && (
            <button className="grid size-9 place-items-center rounded-lg border border-border text-muted hover:text-foreground" onClick={() => toggle(person.id)} aria-label={isOpen ? `Recolher equipe de ${person.name}` : `Expandir equipe de ${person.name}`}>
              {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
            </button>
          )}
          <a className="grid size-9 place-items-center rounded-lg border border-border text-muted hover:text-foreground" href={`/discipulos/${person.id}`} aria-label={`Abrir perfil de ${person.name}`}>
            <GitFork className="size-4" />
          </a>
        </div>
      </div>

      {isOpen && childrenNodes.length > 0 && (
        <ul className="relative ml-5 space-y-3 border-l-2 border-dashed border-border pl-4 pt-3 sm:ml-8 sm:pl-6">
          {childrenNodes.map((child) => (
            <TreeNode
              key={child.id}
              person={child}
              childrenNodes={people.filter((item) => item.leaderId === child.id).sort((a, b) => a.name.localeCompare(b.name))}
              people={people}
              data={data}
              collapsed={collapsed}
              toggle={toggle}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function TreeRow({ person, depth }: { person: Disciple; depth: number }) {
  return <div className="px-5 py-4"><div className="flex items-center gap-3" style={{ marginLeft: Math.min(depth, 6) * 14 }}><Avatar src={person.photoUrl} name={person.name} size="sm" /><div className="min-w-0"><strong className="block truncate text-sm">{person.name}</strong><span className="text-[0.7rem] font-bold text-muted">Nível {depth + 1}</span></div></div></div>;
}
