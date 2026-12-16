"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  LockKeyhole,
  MessageSquareText,
  Pencil,
  Phone,
  Trash2,
  UserRound,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import { useScopedData } from "@/components/scoped-data";
import { useToast } from "@/components/toast";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { Modal } from "@/components/modal";
import { ProgressRing } from "@/components/page-header";
import { DiscipleForm, discipleToInput } from "@/components/disciple-form";
import { buildLeaderPath } from "@/lib/disciples";
import { cn, formatDate, formatDateTime, trackStatusLabels } from "@/lib/utils";
import type { TrackStatus } from "@/types";

export default function DiscipleProfilePage() {
  const params = useParams<{ id: string }>();
  const data = useScopedData();
  const { saveDisciple, deleteDisciple, saveNote, deleteNote, uploadPhoto } = useApp();
  const toast = useToast();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const person = data.disciples.find((item) => item.id === params.id);
  const role = data.currentUser.role;
  const canManage = role === "admin" || role === "lider_geracao" || role === "lider_celula";
  const canEditPersonal = canManage || person?.profileId === data.currentUser.id;

  if (!person) {
    return (
      <div className="card grid min-h-72 place-items-center p-8 text-center">
        <div>
          <UserRound className="mx-auto size-9 text-muted" />
          <h1 className="mt-4 font-display text-2xl font-semibold">Perfil não encontrado</h1>
          <p className="mt-2 text-sm text-muted">Você não tem permissão para visualizar esta pessoa.</p>
          <Link className="btn btn-primary mt-5" href="/discipulos"><ArrowLeft className="size-4" /> Voltar</Link>
        </div>
      </div>
    );
  }

  const path = data.leaderPath.length ? data.leaderPath : buildLeaderPath(person, data.disciples);
  const cell = data.cells.find((item) => item.id === person.cellId);
  const generation = data.generations.find((item) => item.id === person.generationId);
  const completed = person.track.filter((item) => item.status === "concluido").length;
  const percentage = data.trackSteps.length ? (completed / data.trackSteps.length) * 100 : 0;
  const notes = data.notes.filter((note) => note.discipleId === person.id);
  const canSeeNotes = canManage;

  async function handleDelete() {
    if (!person) return;
    if (!window.confirm(`Excluir permanentemente ${person.name}? Esta ação não pode ser desfeita.`)) return;
    const result = await deleteDisciple(person.id);
    if (!result.ok) { toast(result.error, "error"); return; }
    toast("Cadastro excluído.");
    router.push("/discipulos");
  }

  async function updateTrack(stepId: string, status: TrackStatus, date?: string | null) {
    if (!person) return;
    const input = discipleToInput(person, data);
    const track = data.trackSteps.map((step) => step.id === stepId
      ? { stepId, status, date: status === "concluido" ? date || new Date().toISOString().slice(0, 10) : null }
      : input.track.find((item) => item.stepId === step.id) ?? { stepId, status: "nao_iniciado" as TrackStatus, date: null });
    const result = await saveDisciple(person.id, { ...input, track });
    if (!result.ok) toast(result.error, "error");
    else toast("Trilho atualizado.");
  }

  async function submitNote() {
    if (!person || noteBody.trim().length < 2) return;
    setNoteSaving(true);
    try {
      const result = await saveNote(person.id, noteBody.trim());
      if (!result.ok) { toast(result.error, "error"); return; }
      setNoteBody("");
      setNoteOpen(false);
      toast("Observação salva.");
    } finally { setNoteSaving(false); }
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/discipulos" className="btn btn-ghost -ml-2 px-2"><ArrowLeft className="size-4" /> Discípulos</Link>
        <div className="flex gap-2">
          {canEditPersonal && <button className="btn btn-secondary" onClick={() => setEditing(true)}><Pencil className="size-4" /> Editar</button>}
          {canManage && <button className="btn btn-danger" onClick={handleDelete}><Trash2 className="size-4" /> Excluir</button>}
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="h-20 bg-sidebar bg-[radial-gradient(circle_at_20%_0%,rgba(111,211,155,.35),transparent_45%)]" />
        <div className="-mt-12 px-5 pb-5 sm:px-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <Avatar src={person.photoUrl} name={person.name} size="xl" className="border-4 border-surface" />
            <div className="min-w-0 flex-1 pt-2">
              <div className="flex flex-wrap gap-2">
                <Badge dot tone={person.generalStatus === "ativo" ? "green" : "red"}>{person.generalStatus === "ativo" ? "Ativo" : "Inativo"}</Badge>
                <Badge tone="gray">{cell?.name ?? "Sem célula"}</Badge>
                <Badge tone="gray">{generation?.name ?? "Sem geração"}</Badge>
              </div>
              <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{person.name}</h1>
              <p className="mt-2 text-sm font-semibold text-muted">
                {person.birthDate ? `${formatDate(person.birthDate)} · ${Math.max(0, new Date().getFullYear() - new Date(person.birthDate).getFullYear())} anos` : "Data de nascimento não informada"}
                {person.phone && <> · <a href={`https://wa.me/55${person.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary"><Phone className="size-3.5" /> {person.phone}</a></>}
              </p>
            </div>
            <ProgressRing value={percentage} label="do trilho" />
          </div>

          <div className="mt-7 border-t border-border pt-5">
            <p className="eyebrow">Caminho de liderança</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              {path.map((item, index) => {
                const inner = (
                  <>
                    <Avatar src={item.photoUrl} name={item.name} size="xs" />
                    <span className="truncate">{item.name}</span>
                  </>
                );
                const linkable = role !== "discipulo" || item.id === person.id;
                return (
                  <span key={item.id} className="flex min-w-0 items-center gap-2">
                    {index > 0 && <ChevronRight className="size-4 shrink-0 text-muted" />}
                    {linkable ? (
                      <Link href={`/discipulos/${item.id}`} className="flex max-w-full items-center gap-2 rounded-full border border-border bg-surface-soft px-3 py-2 text-sm font-bold hover:border-primary">{inner}</Link>
                    ) : (
                      <span className="flex max-w-full items-center gap-2 rounded-full border border-border bg-surface-soft px-3 py-2 text-sm font-bold">{inner}</span>
                    )}
                  </span>
                );
              })}
              <span className="flex items-center gap-2 rounded-full bg-primary-soft px-3 py-2 text-xs font-extrabold text-primary">
                <UserRound className="size-3.5" /> {generation?.name ?? "Geração"}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">Participação</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Situação da caminhada</h2>
            </div>
            <Badge tone={person.participation === "alto" ? "green" : person.participation === "medio" ? "amber" : "gray"}>
              Nível {person.participation === "medio" ? "médio" : person.participation}
            </Badge>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatusCard label="Geral" value={person.generalStatus} />
            <StatusCard label="Na célula" value={person.cellStatus} />
            <StatusCard label="Nos cultos" value={person.servicesStatus} />
            <StatusCard label="Na geração" value={person.generationStatus} />
          </div>
          <div className="mt-5 space-y-3 border-t border-border pt-5 text-sm">
            <DetailRow icon={CalendarDays} label="Entrada na rede" value={formatDate(person.joinedAt)} />
            <DetailRow icon={ClipboardCheck} label="Participação" value={person.participation === "alto" ? "Alta" : person.participation === "medio" ? "Média" : "Baixa"} />
            <DetailRow icon={UserRound} label="Líder direto" value={path[1]?.name ?? "Não definido"} />
          </div>
        </section>

        <section className="card overflow-hidden lg:col-span-5">
          <header className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <p className="eyebrow">Trilho</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Etapas</h2>
            </div>
            <span className="text-sm font-extrabold text-primary">{completed}/{data.trackSteps.length}</span>
          </header>
          <ol className="divide-y divide-border">
            {data.trackSteps.map((step) => {
              const progress = person.track.find((item) => item.stepId === step.id);
              const status = progress?.status ?? "nao_iniciado";
              return (
                <li key={step.id} className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full", status === "concluido" ? "bg-primary text-white dark:text-sidebar" : status === "em_andamento" ? "bg-accent-soft text-[#8a5b14] dark:text-accent" : "bg-surface-soft text-muted")}>
                      {status === "concluido" ? <CheckCircle2 className="size-4" /> : <span className="text-[0.7rem] font-extrabold">{step.position}</span>}
                    </span>
                    <div className="min-w-0 flex-1">
                      <strong className="block text-sm">{step.name}</strong>
                      <span className="text-[0.7rem] font-bold text-muted">{trackStatusLabels[status]}{progress?.date ? ` · ${formatDate(progress.date)}` : ""}</span>
                      {canManage && (
                        <div className="mt-2 flex gap-2">
                          <select className="field min-h-9 py-1 text-xs" value={status} onChange={(event) => updateTrack(step.id, event.target.value as TrackStatus, progress?.date)}>
                            <option value="nao_iniciado">Não iniciado</option>
                            <option value="em_andamento">Em andamento</option>
                            <option value="concluido">Concluído</option>
                          </select>
                          {status === "concluido" && <input className="field min-h-9 w-36 py-1 text-xs" type="date" value={progress?.date ?? ""} onChange={(event) => updateTrack(step.id, "concluido", event.target.value)} aria-label={`Data de conclusão de ${step.name}`} />}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
            {!data.trackSteps.length && <li className="px-5 py-8 text-center text-sm text-muted">Nenhuma etapa configurada.</li>}
          </ol>
        </section>
      </div>

      {canSeeNotes && (
        <section className="card mt-4 overflow-hidden">
          <header className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <p className="eyebrow">Uso restrito à liderança</p>
              <h2 className="mt-1 flex items-center gap-2 font-display text-xl font-semibold"><MessageSquareText className="size-5 text-primary" /> Observações</h2>
            </div>
            <button className="btn btn-secondary" onClick={() => setNoteOpen(true)}><Pencil className="size-4" /> Adicionar</button>
          </header>
          <div className="divide-y divide-border">
            {notes.map((note) => (
              <article key={note.id} className="flex gap-3 px-5 py-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">{note.authorName.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.7rem] font-extrabold text-muted">{note.authorName} · {formatDateTime(note.createdAt)}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{note.body}</p>
                </div>
                <button className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger" onClick={() => { if (window.confirm("Excluir esta observação?")) void deleteNote(note.id); }} aria-label="Excluir observação"><Trash2 className="size-3.5" /></button>
              </article>
            ))}
            {!notes.length && <p className="px-5 py-8 text-center text-sm text-muted">Nenhuma observação registrada.</p>}
          </div>
        </section>
      )}

      <section className="card mt-4 p-5">
        <div className="flex items-start gap-3">
          <LockKeyhole className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <h2 className="font-semibold">Consentimento e privacidade</h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Termo {person.consent.termVersion} aceito em {formatDate(person.consent.grantedAt.slice(0, 10))}.
              {person.consent.isMinor && <> Responsável registrado: <strong className="text-foreground">{person.consent.guardianName}</strong>.</>}
            </p>
          </div>
        </div>
      </section>

      {editing && (
        <DiscipleForm
          person={person}
          personalOnly={role === "discipulo"}
          saving={saving}
          onClose={() => setEditing(false)}
          onSave={async (input, file) => {
            setSaving(true);
            try {
              const result = await saveDisciple(person.id, input);
              if (!result.ok) { toast(result.error, "error"); return; }
              if (file) {
                const upload = await uploadPhoto("disciples", person.id, file);
                if (!upload.ok || !upload.data) { toast(upload.ok ? "A foto não foi recebida." : upload.error, "error"); return; }
                const updated = await saveDisciple(person.id, { ...input, photoPath: upload.data.path, photoUrl: upload.data.url });
                if (!updated.ok) { toast(updated.error, "error"); return; }
              }
              toast("Cadastro atualizado.");
              setEditing(false);
            } finally { setSaving(false); }
          }}
        />
      )}

      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title="Nova observação" description="Visível apenas para a liderança autorizada.">
        <textarea className="field min-h-36 resize-y" value={noteBody} onChange={(event) => setNoteBody(event.target.value)} placeholder="Escreva o acompanhamento desta pessoa..." autoFocus />
        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button className="btn btn-secondary" onClick={() => setNoteOpen(false)}>Cancelar</button>
          <button className="btn btn-primary" disabled={noteSaving || noteBody.trim().length < 2} onClick={submitNote}>{noteSaving ? "Salvando..." : "Salvar observação"}</button>
        </div>
      </Modal>
    </>
  );
}

function StatusCard({ label, value }: { label: string; value: "ativo" | "inativo" }) {
  return (
    <div className="rounded-xl bg-surface-soft p-3">
      <p className="text-[0.68rem] font-extrabold text-muted">{label}</p>
      <div className="mt-2 flex items-center gap-1.5 text-sm font-extrabold capitalize">
        <span className={cn("size-2 rounded-full", value === "ativo" ? "bg-primary" : "bg-danger")} /> {value}
      </div>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="size-4 text-primary" />
      <span className="flex-1 text-muted">{label}</span>
      <strong className="text-right text-foreground">{value}</strong>
    </div>
  );
}
