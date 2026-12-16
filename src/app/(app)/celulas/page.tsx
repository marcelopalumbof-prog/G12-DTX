/* eslint-disable @next/next/no-img-element */
"use client";

import { FormEvent, useMemo, useState } from "react";
import { Building2, Camera, Clock3, MapPin, Pencil, Plus } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { useScopedData } from "@/components/scoped-data";
import { useToast } from "@/components/toast";
import { Modal } from "@/components/modal";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { cn, dayLabels } from "@/lib/utils";
import type { Cell } from "@/types";

export default function CellsPage() {
  const data = useScopedData();
  const { saveCell, uploadPhoto } = useApp();
  const toast = useToast();
  const [generationFilter, setGenerationFilter] = useState("");
  const [editing, setEditing] = useState<Cell | "nova" | null>(null);
  const [saving, setSaving] = useState(false);
  const role = data.currentUser.role;
  const canCreate = role === "admin" || role === "lider_geracao";

  const cells = useMemo(
    () => data.cells.filter((cell) => !generationFilter || cell.generationId === generationFilter),
    [data.cells, generationFilter],
  );

  async function save(input: Parameters<typeof saveCell>[1], file: File | undefined, id: string | null) {
    const result = await saveCell(id, input);
    if (!result.ok) { toast(result.error, "error"); return false; }
    if (file && result.data) {
      const upload = await uploadPhoto("cells", result.data, file);
      if (!upload.ok || !upload.data) { toast(upload.ok ? "A foto não foi recebida." : upload.error, "error"); return false; }
      const updated = await saveCell(result.data, { ...input, photoPath: upload.data.path, photoUrl: upload.data.url });
      if (!updated.ok) { toast(updated.error, "error"); return false; }
    }
    return true;
  }

  return (
    <>
      <PageHeader
        eyebrow="Comunidades locais"
        title="Células"
        description="Reuniões, liderança e ocupação de cada célula da sua geração."
        action={canCreate && <button className="btn btn-primary" onClick={() => setEditing("nova")}><Plus className="size-4" /> Nova célula</button>}
      />

      {data.generations.length > 1 && (
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrar por geração">
          <FilterChip active={!generationFilter} onClick={() => setGenerationFilter("")}>Todas</FilterChip>
          {data.generations.map((generation) => (
            <FilterChip key={generation.id} active={generationFilter === generation.id} onClick={() => setGenerationFilter(generation.id)}>{generation.name}</FilterChip>
          ))}
        </div>
      )}

      {cells.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cells.map((cell) => {
            const generation = data.generations.find((item) => item.id === cell.generationId);
            const leader = data.disciples.find((person) => person.id === cell.leaderId);
            const people = data.disciples.filter((person) => person.cellId === cell.id);
            const occupied = Math.min(100, (people.length / cell.discipleLimit) * 100);
            const editable = role === "admin" || (role === "lider_geracao" && generation?.id === data.currentUser.generationId) || (role === "lider_celula" && data.currentUser.cellId === cell.id);

            return (
              <article key={cell.id} className="card overflow-hidden">
                <div className="relative h-28 bg-primary-soft">
                  {cell.photoUrl && <img src={cell.photoUrl} alt="" className="size-full object-cover opacity-85" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between text-white">
                    <div>
                      <Badge tone="green">{generation?.name ?? "Geração"}</Badge>
                      <h2 className="mt-2 font-display text-xl font-semibold">{cell.name}</h2>
                    </div>
                    {editable && (
                      <button className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/30 bg-black/25 backdrop-blur" onClick={() => setEditing(cell)} aria-label={`Editar ${cell.name}`}>
                        <Pencil className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex gap-4 text-xs font-semibold text-muted">
                    <span className="flex min-w-0 items-center gap-1.5"><Clock3 className="size-4 shrink-0 text-primary" /> {dayLabels[cell.meetingDay]}, {cell.meetingTime}</span>
                  </div>
                  <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-muted"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" /> {cell.meetingPlace}</p>
                  <div className="mt-4 flex items-center gap-3 border-t border-border pt-4">
                    <Avatar src={leader?.photoUrl} name={leader?.name ?? "Sem líder"} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.68rem] font-extrabold text-muted">Líder da célula</span>
                      <strong className="block truncate text-sm">{leader?.name ?? "Não definido"}</strong>
                    </span>
                    <span className="shrink-0 text-right">
                      <strong className="block font-display text-lg">{people.length}/{cell.discipleLimit}</strong>
                      <span className="block text-[0.65rem] font-bold text-muted">discípulos</span>
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-soft">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${occupied}%` }} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={Building2} title="Nenhuma célula encontrada" description="Ajuste o filtro ou cadastre uma célula para começar." action={canCreate && <button className="btn btn-primary" onClick={() => setEditing("nova")}><Plus className="size-4" /> Criar célula</button>} />
      )}

      {editing && (
        <CellModal
          cell={editing === "nova" ? null : editing}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={async (input, file) => {
            setSaving(true);
            try {
              const ok = await save(input, file, editing === "nova" ? null : editing.id);
              if (ok) { toast(editing === "nova" ? "Célula criada." : "Célula atualizada."); setEditing(null); }
            } finally { setSaving(false); }
          }}
        />
      )}
    </>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick(): void; children: React.ReactNode }) {
  return <button className={cn("btn min-h-9 shrink-0 px-3 py-1.5 text-xs", active ? "btn-primary" : "btn-secondary")} onClick={onClick}>{children}</button>;
}

function CellModal({ cell, onClose, onSave, saving }: {
  cell: Cell | null;
  onClose(): void;
  onSave(input: Parameters<typeof saveCellInput>[0], file?: File): Promise<void>;
  saving: boolean;
}) {
  const data = useScopedData();
  const [name, setName] = useState(cell?.name ?? "");
  const [generationId, setGenerationId] = useState(cell?.generationId ?? data.generations[0]?.id ?? "");
  const [leaderId, setLeaderId] = useState(cell?.leaderId ?? "");
  const [day, setDay] = useState(cell?.meetingDay ?? 3);
  const [time, setTime] = useState(cell?.meetingTime ?? "19:30");
  const [place, setPlace] = useState(cell?.meetingPlace ?? "");
  const [limit, setLimit] = useState(cell?.discipleLimit ?? data.settings.defaultCellLimit);
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  const candidates = data.disciples.filter((person) => person.generationId === generationId);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) { setError("Informe um nome com pelo menos 2 caracteres."); return; }
    if (!generationId) { setError("Escolha a geração da célula."); return; }
    if (place.trim().length < 3) { setError("Informe o local da reunião."); return; }
    if (limit < 1 || limit > 500) { setError("O limite deve estar entre 1 e 500."); return; }
    await onSave({
      name, generationId, leaderId: leaderId || null, meetingDay: day, meetingTime: time,
      meetingPlace: place, discipleLimit: limit,
      photoPath: cell?.photoPath ?? null, photoUrl: cell?.photoUrl ?? null,
    }, file);
  }

  return (
    <Modal open onClose={onClose} title={cell ? "Editar célula" : "Nova célula"} description="Defina quando e onde a comunidade se encontra." wide>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="cell-name">Nome</label>
            <input id="cell-name" className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Célula Manancial" required />
          </div>
          <div>
            <label className="label" htmlFor="cell-generation">Geração</label>
            <select id="cell-generation" className="field" value={generationId} onChange={(event) => { setGenerationId(event.target.value); setLeaderId(""); }} required>
              {data.generations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="cell-day">Dia da reunião</label>
            <select id="cell-day" className="field" value={day} onChange={(event) => setDay(Number(event.target.value))}>
              {dayLabels.map((label, index) => <option key={label} value={index}>{label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="cell-time">Horário</label>
            <input id="cell-time" className="field" type="time" value={time} onChange={(event) => setTime(event.target.value)} required />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="cell-place">Local</label>
            <input id="cell-place" className="field" value={place} onChange={(event) => setPlace(event.target.value)} placeholder="Rua, número e bairro" required />
          </div>
          <div>
            <label className="label" htmlFor="cell-leader">Líder</label>
            <select id="cell-leader" className="field" value={leaderId} onChange={(event) => setLeaderId(event.target.value)}>
              <option value="">Sem líder definido</option>
              {candidates.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="cell-limit">Limite de discípulos</label>
            <input id="cell-limit" className="field" type="number" min={1} max={500} value={limit} onChange={(event) => setLimit(Number(event.target.value))} />
          </div>
        </div>
        <div>
          <span className="label">Foto da célula</span>
          <label className="soft-panel flex cursor-pointer items-center gap-3 p-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><Camera className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-sm">{file?.name ?? "Escolher imagem"}</strong>
              <span className="block text-xs font-semibold text-muted">JPG, PNG ou WebP, até 5 MB</span>
            </span>
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0])} />
          </label>
        </div>
        {error && <p className="text-sm font-bold text-danger" role="alert">{error}</p>}
        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? "Salvando..." : "Salvar célula"}</button>
        </div>
      </form>
    </Modal>
  );
}

function saveCellInput(input: {
  name: string; generationId: string; leaderId: string | null; meetingDay: number;
  meetingTime: string; meetingPlace: string; discipleLimit: number;
  photoPath: string | null; photoUrl: string | null;
}): void { void input; }
