/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Camera, Pencil, Plus, Users, UserRound } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { useScopedData } from "@/components/scoped-data";
import { useToast } from "@/components/toast";
import { Modal } from "@/components/modal";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import type { Generation } from "@/types";
import { cn } from "@/lib/utils";

export default function GenerationsPage() {
  const data = useScopedData();
  const { saveGeneration, uploadPhoto } = useApp();
  const toast = useToast();
  const [editing, setEditing] = useState<Generation | "novo" | null>(null);
  const [saving, setSaving] = useState(false);
  const canManage = data.currentUser.role === "admin" || data.currentUser.role === "lider_geracao";

  return (
    <>
      <PageHeader
        eyebrow="Estrutura da rede"
        title="Gerações"
        description="Cada geração reúne células e lideranças sob um líder principal."
        action={canManage && (
          <button className="btn btn-primary" onClick={() => setEditing("novo")}><Plus className="size-4" /> Nova geração</button>
        )}
      />

      {data.generations.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.generations.map((generation) => {
            const people = data.disciples.filter((person) => person.generationId === generation.id);
            const active = people.filter((person) => person.generalStatus === "ativo").length;
            const cells = data.cells.filter((cell) => cell.generationId === generation.id);
            const leader = people.find((person) => person.id === generation.leaderId);
            const percentage = Math.min(100, (people.length / generation.discipleLimit) * 100);
            const editable = canManage && (data.currentUser.role === "admin" || data.currentUser.generationId === generation.id);

            return (
              <article key={generation.id} className="card overflow-hidden">
                <div className="relative h-36 bg-sidebar">
                  {generation.photoUrl && <img src={generation.photoUrl} alt="" className="size-full object-cover opacity-75" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                  <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
                    <div>
                      <Badge tone="green">{cells.length} células</Badge>
                      <h2 className="mt-2 font-display text-2xl font-semibold">{generation.name}</h2>
                    </div>
                    {editable && (
                      <button className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/30 bg-black/25 backdrop-blur" onClick={() => setEditing(generation)} aria-label={`Editar ${generation.name}`}>
                        <Pencil className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-3">
                    <Avatar src={leader?.photoUrl} name={leader?.name ?? "Sem líder"} size="md" />
                    <div className="min-w-0">
                      <p className="text-[0.7rem] font-extrabold text-muted">Líder principal</p>
                      <strong className="block truncate text-sm">{leader?.name ?? "Não definido"}</strong>
                    </div>
                    <UserRound className="ml-auto size-4 text-muted" />
                  </div>
                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between text-xs font-extrabold">
                      <span className="flex items-center gap-1.5 text-muted"><Users className="size-4" /> Discípulos</span>
                      <span>{people.length}/{generation.discipleLimit}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-soft">
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percentage}%` }} />
                    </div>
                    <p className="mt-2 text-[0.7rem] font-semibold text-muted">{active} ativos · {people.length - active} inativos</p>
                  </div>
                  <Link className="btn btn-secondary mt-5 w-full" href={`/discipulos?geracao=${generation.id}`}>Ver discípulos</Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={Users} title="Nenhuma geração cadastrada" description="Comece criando a primeira geração e definindo seu líder principal." action={canManage && <button className="btn btn-primary" onClick={() => setEditing("novo")}><Plus className="size-4" /> Criar geração</button>} />
      )}

      {editing && (
        <GenerationModal
          generation={editing === "novo" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={async (input, file) => {
            setSaving(true);
            try {
              const result = await saveGeneration(editing === "novo" ? null : editing.id, input);
              if (!result.ok) { toast(result.error, "error"); return; }
              if (file && result.data) {
                const upload = await uploadPhoto("generations", result.data, file);
                if (!upload.ok || !upload.data) { toast(upload.ok ? "A foto não foi recebida." : upload.error, "error"); return; }
                const second = await saveGeneration(result.data, { ...input, photoPath: upload.data.path, photoUrl: upload.data.url });
                if (!second.ok) { toast(second.error, "error"); return; }
              }
              toast(editing === "novo" ? "Geração criada." : "Geração atualizada.");
              setEditing(null);
            } finally {
              setSaving(false);
            }
          }}
          saving={saving}
        />
      )}
    </>
  );
}

function GenerationModal({
  generation,
  onClose,
  onSave,
  saving,
}: {
  generation: Generation | null;
  onClose(): void;
  onSave(input: { name: string; leaderId?: string | null; discipleLimit: number; photoPath?: string | null; photoUrl?: string | null }, file?: File): Promise<void>;
  saving: boolean;
}) {
  const data = useScopedData();
  const [name, setName] = useState(generation?.name ?? "");
  const [leaderId, setLeaderId] = useState(generation?.leaderId ?? "");
  const [limit, setLimit] = useState(generation?.discipleLimit ?? data.settings.defaultGenerationLimit);
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) { setError("Informe um nome com pelo menos 2 caracteres."); return; }
    if (limit < 1 || limit > 500) { setError("O limite deve estar entre 1 e 500."); return; }
    await onSave({ name, leaderId: leaderId || null, discipleLimit: limit, photoPath: generation?.photoPath ?? null, photoUrl: generation?.photoUrl ?? null }, file);
  }

  return (
    <Modal open onClose={onClose} title={generation ? "Editar geração" : "Nova geração"} description="Defina identidade, liderança e capacidade máxima.">
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label className="label" htmlFor="generation-name">Nome da geração</label>
          <input id="generation-name" className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Geração Esperança" required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="generation-leader">Líder principal</label>
            <select id="generation-leader" className="field" value={leaderId} onChange={(event) => setLeaderId(event.target.value)}>
              <option value="">Sem líder definido</option>
              {data.disciples.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="generation-limit">Limite de discípulos</label>
            <input id="generation-limit" className="field" type="number" min={1} max={500} value={limit} onChange={(event) => setLimit(Number(event.target.value))} />
          </div>
        </div>
        <div>
          <span className="label">Foto da geração</span>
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
          <button className={cn("btn btn-primary", saving && "opacity-70")} disabled={saving}>{saving ? "Salvando..." : "Salvar geração"}</button>
        </div>
      </form>
    </Modal>
  );
}
