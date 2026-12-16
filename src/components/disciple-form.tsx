"use client";

import { FormEvent, useState } from "react";
import { Camera, ShieldCheck } from "lucide-react";
import { useScopedData } from "./scoped-data";
import { Modal } from "./modal";
import { cn, formatDate } from "@/lib/utils";
import type { ActivityStatus, Disciple, DiscipleInput, Participation, TrackStatus } from "@/types";

export function discipleToInput(person: Disciple, data: ReturnType<typeof useScopedData>): DiscipleInput {
  return {
    name: person.name,
    photoUrl: person.photoUrl,
    photoPath: person.photoPath,
    birthDate: person.birthDate,
    phone: person.phone,
    cellId: person.cellId,
    generationId: person.generationId,
    leaderId: person.leaderId,
    joinedAt: person.joinedAt,
    generalStatus: person.generalStatus,
    cellStatus: person.cellStatus,
    servicesStatus: person.servicesStatus,
    generationStatus: person.generationStatus,
    participation: person.participation,
    track: data.trackSteps.map((step) => person.track.find((item) => item.stepId === step.id) ?? { stepId: step.id, status: "nao_iniciado" as TrackStatus, date: null }),
    consent: person.consent,
  };
}

export function DiscipleForm({
  person,
  personalOnly = false,
  onClose,
  onSave,
  saving,
}: {
  person: Disciple | null;
  personalOnly?: boolean;
  onClose(): void;
  onSave(input: DiscipleInput, file?: File): Promise<void>;
  saving: boolean;
}) {
  const data = useScopedData();
  const [name, setName] = useState(person?.name ?? "");
  const [birthDate, setBirthDate] = useState(person?.birthDate ?? "");
  const [phone, setPhone] = useState(person?.phone ?? "");
  const [joinedAt, setJoinedAt] = useState(person?.joinedAt ?? new Date().toISOString().slice(0, 10));
  const [cellId, setCellId] = useState(person?.cellId ?? "");
  const [leaderId, setLeaderId] = useState(person?.leaderId ?? "");
  const [generalStatus, setGeneralStatus] = useState<ActivityStatus>(person?.generalStatus ?? "ativo");
  const [cellStatus, setCellStatus] = useState<ActivityStatus>(person?.cellStatus ?? "ativo");
  const [servicesStatus, setServicesStatus] = useState<ActivityStatus>(person?.servicesStatus ?? "ativo");
  const [generationStatus, setGenerationStatus] = useState<ActivityStatus>(person?.generationStatus ?? "ativo");
  const [participation, setParticipation] = useState<Participation>(person?.participation ?? "medio");
  const [consented, setConsented] = useState(person?.consent.granted ?? false);
  const [isMinor, setIsMinor] = useState(person?.consent.isMinor ?? false);
  const [guardianName, setGuardianName] = useState(person?.consent.guardianName ?? "");
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  const [showLeadership, setShowLeadership] = useState(!personalOnly);

  const selectedCell = data.cells.find((cell) => cell.id === cellId);
  const generationId = selectedCell?.generationId ?? person?.generationId ?? "";
  const leaderCandidates = data.disciples.filter((item) => item.id !== person?.id && item.generationId === generationId);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) { setError("Informe o nome completo."); return; }
    if (birthDate && new Date(birthDate) > new Date()) { setError("A data de nascimento não pode estar no futuro."); return; }
    if (!consented) { setError("O consentimento LGPD é obrigatório para manter o cadastro."); return; }
    if (isMinor && guardianName.trim().length < 2) { setError("Informe o nome do responsável legal."); return; }

    const input: DiscipleInput = {
      name: name.trim(),
      photoUrl: person?.photoUrl ?? null,
      photoPath: person?.photoPath ?? null,
      birthDate,
      phone: phone.trim(),
      cellId: cellId || null,
      generationId: generationId || null,
      leaderId: leaderId || null,
      joinedAt,
      generalStatus,
      cellStatus,
      servicesStatus,
      generationStatus,
      participation,
      track: data.trackSteps.map((step) => person?.track.find((item) => item.stepId === step.id) ?? { stepId: step.id, status: "nao_iniciado", date: null }),
      consent: {
        granted: true,
        isMinor,
        guardianName: isMinor ? guardianName.trim() : null,
        termVersion: person?.consent.termVersion ?? "1.0",
        grantedAt: person?.consent.grantedAt ?? new Date().toISOString(),
      },
    };
    await onSave(input, file);
  }

  return (
    <Modal open onClose={onClose} title={person ? "Editar discípulo" : "Novo discípulo"} description={personalOnly ? "Dados pessoais e consentimento." : "Cadastro, vínculos e acompanhamento inicial."} wide>
      <form onSubmit={submit} className="space-y-6">
        <section>
          <h3 className="mb-4 font-semibold">Dados pessoais</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="disciple-name">Nome completo</label>
              <input id="disciple-name" className="field" value={name} onChange={(event) => setName(event.target.value)} required />
            </div>
            <div>
              <label className="label" htmlFor="disciple-birth">Data de nascimento</label>
              <input id="disciple-birth" className="field" type="date" max={new Date().toISOString().slice(0, 10)} value={birthDate} onChange={(event) => setBirthDate(event.target.value)} required />
            </div>
            <div>
              <label className="label" htmlFor="disciple-phone">Telefone / WhatsApp</label>
              <input id="disciple-phone" className="field" type="tel" inputMode="tel" placeholder="(11) 99999-9999" value={phone} onChange={(event) => setPhone(event.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="disciple-joined">Data de entrada</label>
              <input id="disciple-joined" className="field" type="date" max={new Date().toISOString().slice(0, 10)} value={joinedAt} onChange={(event) => setJoinedAt(event.target.value)} required />
            </div>
            <div>
              <span className="label">Foto</span>
              <label className="field flex cursor-pointer items-center gap-3">
                <Camera className="size-4 text-primary" />
                <span className="truncate text-sm">{file?.name ?? "Escolher foto"}</span>
                <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0])} />
              </label>
            </div>
          </div>
        </section>

        {!personalOnly && (
          <>
            <section className="border-t border-border pt-5">
              <button type="button" className="flex items-center gap-2 text-sm font-bold text-primary" onClick={() => setShowLeadership(!showLeadership)} aria-expanded={showLeadership}>
                {showLeadership ? "Ocultar vínculos" : "Mostrar vínculos e acompanhamento"}
              </button>
              {showLeadership && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="disciple-cell">Célula</label>
                    <select id="disciple-cell" className="field" value={cellId} onChange={(event) => { setCellId(event.target.value); setLeaderId(""); }}>
                      <option value="">Sem célula</option>
                      {data.cells.map((cell) => <option key={cell.id} value={cell.id}>{cell.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="disciple-leader">Líder direto</label>
                    <select id="disciple-leader" className="field" value={leaderId} onChange={(event) => setLeaderId(event.target.value)}>
                      <option value="">Sem líder direto</option>
                      {leaderCandidates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                    {selectedCell && <p className="mt-1.5 text-[0.7rem] font-semibold text-muted">Geração: {data.generations.find((item) => item.id === generationId)?.name ?? "—"}</p>}
                  </div>
                  <StatusField label="Situação geral" value={generalStatus} onChange={setGeneralStatus} />
                  <StatusField label="Na célula" value={cellStatus} onChange={setCellStatus} />
                  <StatusField label="Nos cultos" value={servicesStatus} onChange={setServicesStatus} />
                  <StatusField label="Na geração" value={generationStatus} onChange={setGenerationStatus} />
                  <div>
                    <label className="label" htmlFor="disciple-participation">Nível de participação</label>
                    <select id="disciple-participation" className="field" value={participation} onChange={(event) => setParticipation(event.target.value as Participation)}>
                      <option value="baixo">Baixo</option>
                      <option value="medio">Médio</option>
                      <option value="alto">Alto</option>
                    </select>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        <section className="border-t border-border pt-5">
          <h3 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-primary" /> Consentimento LGPD</h3>
          <div className="mt-3 space-y-3 rounded-xl bg-primary-soft p-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-5">
              <input className="mt-1 size-4 shrink-0 accent-primary" type="checkbox" checked={consented} onChange={(event) => setConsented(event.target.checked)} />
              <span>Li e aceito o uso dos dados para discipulado, células, gerações e acompanhamento, conforme a <a href="/privacidade" target="_blank" className="font-bold underline">política de privacidade</a>.</span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-5">
              <input className="mt-1 size-4 shrink-0 accent-primary" type="checkbox" checked={isMinor} onChange={(event) => { setIsMinor(event.target.checked); if (!event.target.checked) setGuardianName(""); }} />
              <span>Esta pessoa é menor de idade.</span>
            </label>
            {isMinor && (
              <div>
                <label className="label" htmlFor="guardian-name">Nome do responsável legal</label>
                <input id="guardian-name" className="field bg-surface" value={guardianName} onChange={(event) => setGuardianName(event.target.value)} placeholder="Responsável que autorizou" required />
              </div>
            )}
            <p className="text-[0.7rem] font-semibold text-muted">Termo versão {person?.consent.termVersion ?? "1.0"} · registrado em {formatDate(person?.consent.grantedAt.slice(0, 10))}</p>
          </div>
        </section>

        {error && <p className="text-sm font-bold text-danger" role="alert">{error}</p>}
        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className={cn("btn btn-primary", saving && "opacity-70")} disabled={saving}>{saving ? "Salvando..." : person ? "Salvar alterações" : "Criar discípulo"}</button>
        </div>
      </form>
    </Modal>
  );
}

function StatusField({ label, value, onChange }: { label: string; value: ActivityStatus; onChange(value: ActivityStatus): void }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-surface-soft p-1">
        {(["ativo", "inativo"] as ActivityStatus[]).map((status) => (
          <button key={status} type="button" className={cn("min-h-9 rounded-md px-3 text-xs font-extrabold capitalize", value === status ? "bg-surface text-foreground shadow-sm" : "text-muted")} onClick={() => onChange(status)}>{status}</button>
        ))}
      </div>
    </div>
  );
}
