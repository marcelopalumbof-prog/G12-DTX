"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, ListFilter, Pencil, Search, UserPlus, Users } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { useScopedData } from "@/components/scoped-data";
import { useToast } from "@/components/toast";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { DiscipleForm } from "@/components/disciple-form";
import { cn } from "@/lib/utils";
import type { Disciple } from "@/types";

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function DisciplesPage() {
  const data = useScopedData();
  const { saveDisciple, uploadPhoto } = useApp();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [cellFilter, setCellFilter] = useState("");
  const [leaderFilter, setLeaderFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [stepFilter, setStepFilter] = useState("");
  const [stepStatus, setStepStatus] = useState("");
  const [editing, setEditing] = useState<Disciple | "novo" | null>(null);
  const [saving, setSaving] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const canCreate = data.currentUser.role !== "discipulo";

  const filtered = useMemo(() => data.disciples.filter((person) => {
    if (query && !normalize(person.name).includes(normalize(query)) && !person.phone.includes(query.replace(/\D/g, ""))) return false;
    if (cellFilter && person.cellId !== cellFilter) return false;
    if (leaderFilter && person.leaderId !== leaderFilter) return false;
    if (statusFilter && person.generalStatus !== statusFilter) return false;
    if (stepFilter) {
      const status = person.track.find((item) => item.stepId === stepFilter)?.status ?? "nao_iniciado";
      if (stepStatus && status !== stepStatus) return false;
    }
    return true;
  }), [data.disciples, query, cellFilter, leaderFilter, statusFilter, stepFilter, stepStatus]);

  const activeFilters = [cellFilter, leaderFilter, statusFilter, stepFilter].filter(Boolean).length;

  return (
    <>
      <PageHeader
        eyebrow="Pessoas da rede"
        title="Discípulos"
        description="Busque, filtre e acompanhe cada pessoa no escopo do seu acesso."
        action={canCreate && <button className="btn btn-primary" onClick={() => setEditing("novo")}><UserPlus className="size-4" /> Novo discípulo</button>}
      />

      <div className="card mb-4 p-3 sm:p-4">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input className="field pl-10" type="search" placeholder="Buscar por nome ou telefone" aria-label="Buscar discípulos" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <button className={cn("btn btn-secondary sm:hidden", activeFilters > 0 && "border-primary text-primary")} onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}>
            <ListFilter className="size-4" />{activeFilters ? ` ${activeFilters}` : ""}
          </button>
        </div>

        <div className={cn("mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4", !filtersOpen && "hidden sm:grid")}>
          <FilterSelect label="Célula" value={cellFilter} onChange={setCellFilter} options={data.cells.map((cell) => ({ value: cell.id, label: cell.name }))} />
          <FilterSelect label="Líder direto" value={leaderFilter} onChange={setLeaderFilter} options={data.disciples.map((person) => ({ value: person.id, label: person.name }))} />
          <FilterSelect label="Situação" value={statusFilter} onChange={setStatusFilter} options={[{ value: "ativo", label: "Ativo" }, { value: "inativo", label: "Inativo" }]} />
          <div className="grid grid-cols-2 gap-2">
            <FilterSelect label="Etapa do trilho" value={stepFilter} onChange={setStepFilter} options={data.trackSteps.map((step) => ({ value: step.id, label: step.name }))} />
            <FilterSelect label="Status" value={stepStatus} onChange={setStepStatus} options={[{ value: "concluido", label: "Concluído" }, { value: "em_andamento", label: "Em andamento" }, { value: "nao_iniciado", label: "Não iniciado" }]} />
          </div>
        </div>

        {(query || activeFilters) && (
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs font-bold text-muted">
            <span>{filtered.length} {filtered.length === 1 ? "pessoa encontrada" : "pessoas encontradas"}</span>
            <button className="text-primary" onClick={() => { setQuery(""); setCellFilter(""); setLeaderFilter(""); setStatusFilter(""); setStepFilter(""); setStepStatus(""); }}>Limpar filtros</button>
          </div>
        )}
      </div>

      {filtered.length ? (
        <>
          <div className="card hidden overflow-hidden md:block">
            <table className="w-full text-left">
              <thead className="border-b border-border bg-surface-soft text-[0.7rem] font-extrabold text-muted">
                <tr>
                  <th className="px-4 py-3">Pessoa</th>
                  <th className="px-4 py-3">Célula / líder</th>
                  <th className="px-4 py-3">Trilho</th>
                  <th className="px-4 py-3">Situação</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((person) => {
                  const cell = data.cells.find((item) => item.id === person.cellId);
                  const leader = data.disciples.find((item) => item.id === person.leaderId);
                  const completed = person.track.filter((item) => item.status === "concluido").length;
                  const total = data.trackSteps.length || 1;
                  return (
                    <tr key={person.id} className="hover:bg-surface-soft">
                      <td className="px-4 py-3.5">
                        <Link href={`/discipulos/${person.id}`} className="flex items-center gap-3">
                          <Avatar src={person.photoUrl} name={person.name} size="sm" />
                          <span className="min-w-0">
                            <strong className="block truncate text-sm">{person.name}</strong>
                            <span className="block text-[0.7rem] font-semibold text-muted">{person.phone || "Telefone não informado"}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="block text-sm font-bold">{cell?.name ?? "Sem célula"}</span>
                        <span className="block text-[0.7rem] font-semibold text-muted">{leader?.name ?? "Sem líder direto"}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-soft"><div className="h-full bg-primary" style={{ width: `${(completed / total) * 100}%` }} /></div>
                          <span className="text-xs font-extrabold">{completed}/{data.trackSteps.length}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5"><Badge dot tone={person.generalStatus === "ativo" ? "green" : "red"}>{person.generalStatus === "ativo" ? "Ativo" : "Inativo"}</Badge></td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1">
                          {canCreate && <button className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface" onClick={() => setEditing(person)} aria-label={`Editar ${person.name}`}><Pencil className="size-4" /></button>}
                          <Link className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface" href={`/discipulos/${person.id}`} aria-label={`Abrir perfil de ${person.name}`}><ChevronRight className="size-4" /></Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {filtered.map((person) => {
              const cell = data.cells.find((item) => item.id === person.cellId);
              const completed = person.track.filter((item) => item.status === "concluido").length;
              return (
                <Link key={person.id} href={`/discipulos/${person.id}`} className="card flex items-center gap-3 p-4">
                  <Avatar src={person.photoUrl} name={person.name} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <strong className="truncate text-sm">{person.name}</strong>
                      <Badge tone={person.generalStatus === "ativo" ? "green" : "red"}>{person.generalStatus === "ativo" ? "Ativo" : "Inativo"}</Badge>
                    </span>
                    <span className="mt-1 block truncate text-xs font-semibold text-muted">{cell?.name ?? "Sem célula"} · {completed}/{data.trackSteps.length} no trilho</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted" />
                </Link>
              );
            })}
          </div>
        </>
      ) : (
        <EmptyState icon={Users} title="Nenhum discípulo encontrado" description="Ajuste a busca ou os filtros para localizar pessoas no seu escopo." action={<button className="btn btn-secondary" onClick={() => { setQuery(""); setCellFilter(""); setLeaderFilter(""); setStatusFilter(""); setStepFilter(""); setStepStatus(""); }}>Limpar filtros</button>} />
      )}

      {editing && (
        <DiscipleForm
          person={editing === "novo" ? null : editing}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={async (input, file) => {
            setSaving(true);
            try {
              const id = editing === "novo" ? null : editing.id;
              const result = await saveDisciple(id, input);
              if (!result.ok) { toast(result.error, "error"); return; }
              if (file && result.data) {
                const upload = await uploadPhoto("disciples", result.data, file);
                if (!upload.ok || !upload.data) { toast(upload.ok ? "A foto não foi recebida." : upload.error, "error"); return; }
                const updated = await saveDisciple(result.data, { ...input, photoPath: upload.data.path, photoUrl: upload.data.url });
                if (!updated.ok) { toast(updated.error, "error"); return; }
              }
              toast(editing === "novo" ? "Discípulo criado." : "Cadastro atualizado.");
              setEditing(null);
            } finally { setSaving(false); }
          }}
        />
      )}
    </>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange(value: string): void; options: Array<{ value: string; label: string }> }) {
  return (
    <label className="min-w-0">
      <span className="mb-1.5 block text-[0.7rem] font-extrabold text-muted">{label}</span>
      <select className="field" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Todos</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
