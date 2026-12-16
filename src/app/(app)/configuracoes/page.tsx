"use client";

import { FormEvent, useState } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Link2,
  LockKeyhole,
  Moon,
  Pencil,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import { useScopedData } from "@/components/scoped-data";
import { useToast } from "@/components/toast";
import { Modal } from "@/components/modal";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/badge";
import { roleLabels, cn } from "@/lib/utils";
import type { TrackStep } from "@/types";

type Tab = "aparencia" | "trilho" | "acessos" | "privacidade";

export default function SettingsPage() {
  const data = useScopedData();
  const { saveSettings, saveTrackStep, deleteTrackStep, createInvite, approveInvite, revokeInvite, decidePending, setTheme } = useApp();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("aparencia");
  const [churchName, setChurchName] = useState(data.settings.churchName);
  const [generationLimit, setGenerationLimit] = useState(data.settings.defaultGenerationLimit);
  const [cellLimit, setCellLimit] = useState(data.settings.defaultCellLimit);
  const [savingSettings, setSavingSettings] = useState(false);
  const [stepModal, setStepModal] = useState<TrackStep | "novo" | null>(null);
  const [inviteModal, setInviteModal] = useState(false);
  const [tokenModal, setTokenModal] = useState("");
  const isAdmin = data.currentUser.role === "admin";

  async function saveAppearance() {
    if (generationLimit < 1 || generationLimit > 500 || cellLimit < 1 || cellLimit > 500) {
      toast("Os limites devem estar entre 1 e 500.", "error");
      return;
    }
    setSavingSettings(true);
    try {
      const result = await saveSettings({ churchName, defaultGenerationLimit: generationLimit, defaultCellLimit: cellLimit });
      if (!result.ok) { toast(result.error, "error"); return; }
      toast("Configurações salvas.");
    } finally { setSavingSettings(false); }
  }

  const tabs: Array<{ id: Tab; label: string; icon: typeof Settings2 }> = [
    { id: "aparencia", label: "Aparência e limites", icon: Settings2 },
    { id: "trilho", label: "Etapas do trilho", icon: Sparkles },
    { id: "acessos", label: "Acessos", icon: KeyRound },
    { id: "privacidade", label: "Privacidade", icon: ShieldCheck },
  ];

  return (
    <>
      <PageHeader eyebrow="Administração" title="Configurações" description="Personalize o aplicativo, organize o trilho e gerencie quem entra na rede." />
      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        <nav className="flex gap-1 overflow-x-auto border-b border-border pb-1 lg:flex-col lg:border-b-0 lg:border-r lg:pb-0 lg:pr-4" aria-label="Seções de configurações">
          {tabs.map((item) => (
            <button key={item.id} className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-left text-sm font-bold", tab === item.id ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-soft hover:text-foreground")} onClick={() => setTab(item.id)}>
              <item.icon className="size-4" /> {item.label}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {tab === "aparencia" && (
            <div className="space-y-5">
              <section className="card p-5">
                <h2 className="font-display text-xl font-semibold">Tema do aplicativo</h2>
                <p className="mt-1 text-sm leading-6 text-muted">A preferência fica salva neste dispositivo.</p>
                <div className="mt-4 grid grid-cols-3 gap-3 sm:max-w-lg">
                  {([
                    { value: "claro", label: "Claro", icon: Sun },
                    { value: "escuro", label: "Escuro", icon: Moon },
                    { value: "sistema", label: "Sistema", icon: Settings2 },
                  ] as const).map((option) => (
                    <button key={option.value} className={cn("soft-panel flex min-h-24 flex-col items-center justify-center gap-2 text-sm font-extrabold", option.value === "sistema" && "border-primary bg-primary-soft text-primary")} onClick={() => { void setTheme(option.value); }}>
                      <option.icon className="size-6" /> {option.label}
                    </button>
                  ))}
                </div>
              </section>

              {isAdmin && (
                <section className="card p-5">
                  <h2 className="font-display text-xl font-semibold">Limites e identidade</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">Os limites padrão são usados ao criar novas gerações e células.</p>
                  <form className="mt-5 grid gap-4 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); void saveAppearance(); }}>
                    <label className="sm:col-span-3">
                      <span className="label">Nome da igreja</span>
                      <input className="field" value={churchName} onChange={(event) => setChurchName(event.target.value)} required />
                    </label>
                    <label>
                      <span className="label">Limite padrão por geração</span>
                      <input className="field" type="number" min={1} max={500} value={generationLimit} onChange={(event) => setGenerationLimit(Number(event.target.value))} />
                    </label>
                    <label>
                      <span className="label">Limite padrão por célula</span>
                      <input className="field" type="number" min={1} max={500} value={cellLimit} onChange={(event) => setCellLimit(Number(event.target.value))} />
                    </label>
                    <div className="flex items-end">
                      <button className="btn btn-primary w-full" disabled={savingSettings}>{savingSettings ? "Salvando..." : "Salvar"}</button>
                    </div>
                  </form>
                </section>
              )}
            </div>
          )}

          {tab === "trilho" && (
            <section className="card overflow-hidden">
              <header className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold">Etapas do trilho</h2>
                  <p className="mt-1 text-sm text-muted">A ordem define o progresso exibido no perfil.</p>
                </div>
                <button className="btn btn-primary" onClick={() => setStepModal("novo")}><Plus className="size-4" /> Nova etapa</button>
              </header>
              <ol className="divide-y divide-border">
                {[...data.trackSteps].sort((a, b) => a.position - b.position).map((step) => (
                  <li key={step.id} className="flex items-center gap-3 px-5 py-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft font-display font-semibold text-primary">{step.position}</span>
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate text-sm">{step.name}</strong>
                      <span className="text-[0.7rem] font-bold text-muted">{step.active ? "Ativa no perfil" : "Oculta"}</span>
                    </div>
                    <button className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-soft hover:text-foreground" onClick={() => setStepModal(step)} aria-label={`Editar ${step.name}`}><Pencil className="size-4" /></button>
                    <button className="grid size-9 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger" onClick={() => { if (window.confirm(`Excluir ${step.name}? Os progressos vinculados também serão removidos.`)) void deleteTrackStep(step.id); }} aria-label={`Excluir ${step.name}`}><Trash2 className="size-4" /></button>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {tab === "acessos" && (
            <div className="space-y-5">
              <section className="card overflow-hidden">
                <header className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-xl font-semibold">Convites e aprovações</h2>
                    <p className="mt-1 text-sm text-muted">Novos líderes entram por convite aprovado ou solicitação revisada.</p>
                  </div>
                  <button className="btn btn-primary" onClick={() => setInviteModal(true)}><Plus className="size-4" /> Convidar</button>
                </header>

                {!!data.pendingAccounts.length && (
                  <div className="border-b border-border bg-accent-soft/60 p-5">
                    <p className="eyebrow">Solicitações aguardando revisão</p>
                    <div className="mt-3 space-y-3">
                      {data.pendingAccounts.map((account) => (
                        <div key={account.id} className="flex flex-col gap-3 rounded-xl bg-surface p-3 sm:flex-row sm:items-center">
                          <div className="min-w-0 flex-1">
                            <strong className="block truncate text-sm">{account.name}</strong>
                            <span className="block truncate text-xs font-semibold text-muted">{account.email} · {roleLabels[account.role]}</span>
                          </div>
                          <div className="flex gap-2">
                            <button className="btn btn-secondary flex-1 text-xs" onClick={() => { void decidePending(account.id, "aprovado").then((result) => { if (result.ok) toast("Acesso aprovado."); else toast(result.error, "error"); }); }}><Check className="size-4" /> Aprovar</button>
                            <button className="btn btn-danger flex-1 text-xs" onClick={() => { void decidePending(account.id, "rejeitado").then((result) => { if (result.ok) toast("Solicitação rejeitada."); else toast(result.error, "error"); }); }}><X className="size-4" /> Recusar</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="divide-y divide-border">
                  {data.invites.map((invite) => (
                    <div key={invite.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <strong className="block truncate text-sm">{invite.email}</strong>
                        <span className="text-xs font-semibold text-muted">{roleLabels[invite.role]} · criado em {new Intl.DateTimeFormat("pt-BR").format(new Date(invite.createdAt))}</span>
                      </div>
                      <Badge tone={invite.status === "aceito" ? "green" : invite.status === "pendente" ? "amber" : "gray"}>{invite.status}</Badge>
                      <div className="flex gap-2">
                        {invite.status === "pendente" && (
                          <button className="btn btn-secondary flex-1 text-xs" onClick={async () => { const result = await approveInvite(invite.id); if (!result.ok) { toast(result.error, "error"); return; } setTokenModal(result.data ?? ""); toast("Convite aprovado."); }}>
                            <Check className="size-4" /> Aprovar
                          </button>
                        )}
                        {invite.status === "aprovado" && <button className="btn btn-secondary flex-1 text-xs" onClick={() => setTokenModal(crypto.randomUUID())}><Link2 className="size-4" /> Ver link</button>}
                        {["pendente", "aprovado"].includes(invite.status) && (
                          <button className="grid size-10 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger" onClick={async () => { const result = await revokeInvite(invite.id); if (result.ok) toast("Convite revogado."); else toast(result.error, "error"); }} aria-label="Revogar convite"><Trash2 className="size-4" /></button>
                        )}
                      </div>
                    </div>
                  ))}
                  {!data.invites.length && <p className="px-5 py-8 text-center text-sm text-muted">Nenhum convite emitido.</p>}
                </div>
              </section>
            </div>
          )}

          {tab === "privacidade" && (
            <div className="space-y-4">
              <section className="card p-5">
                <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary"><ShieldCheck className="size-6" /></span>
                <h2 className="mt-4 font-display text-xl font-semibold">Dados sensíveis da LGPD</h2>
                <p className="mt-2 text-sm leading-6 text-muted">As convicções religiosas são tratadas como dado sensível. O acesso é controlado por perfil, as fotos ficam em bucket privado e as observações da liderança não são exibidas ao discípulo.</p>
                <a className="btn btn-secondary mt-4" href="/privacidade" target="_blank"><LockKeyhole className="size-4" /> Ler política de privacidade</a>
              </section>
              <section className="card p-5">
                <h2 className="font-semibold">Direitos do titular</h2>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-muted">
                  <li><strong className="text-foreground">Correção:</strong> o próprio discípulo edita dados pessoais e foto no perfil.</li>
                  <li><strong className="text-foreground">Exclusão:</strong> a liderança remove cadastro, observações e acompanhamentos.</li>
                  <li><strong className="text-foreground">Consentimento:</strong> exigido para todos, com responsável para menores.</li>
                  <li><strong className="text-foreground">Retenção:</strong> o consentimento pode ser revogado pela administração.</li>
                </ul>
              </section>
              <section className="card p-5">
                <div className="flex items-center gap-3"><UserCheck className="size-5 text-primary" /><h2 className="font-semibold">Resumo de acessos</h2></div>
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  {(Object.keys(roleLabels) as Array<keyof typeof roleLabels>).map((role) => (
                    <div key={role} className="soft-panel flex items-center justify-between gap-3 p-3">
                      <span className="font-bold">{roleLabels[role]}</span>
                      <span className="text-xs font-semibold text-muted">{role === "admin" ? "tudo" : role === "lider_geracao" ? "sua geração" : role === "lider_celula" ? "sua célula" : "próprio perfil"}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>

      {stepModal && (
        <TrackStepModal
          step={stepModal === "novo" ? null : stepModal}
          onClose={() => setStepModal(null)}
          onSave={async (input) => {
            const result = await saveTrackStep(stepModal === "novo" ? null : stepModal.id, input);
            if (!result.ok) { toast(result.error, "error"); return; }
            toast(stepModal === "novo" ? "Etapa criada." : "Etapa atualizada.");
            setStepModal(null);
          }}
        />
      )}

      <InviteModal
        open={inviteModal}
        onClose={() => setInviteModal(false)}
        onSave={async (input) => {
          const result = await createInvite(input);
          if (!result.ok) { toast(result.error, "error"); return; }
          toast("Convite criado. Aguarde a aprovação para gerar o link.");
          setInviteModal(false);
        }}
      />

      <Modal open={!!tokenModal} onClose={() => setTokenModal("")} title="Link do convite" description="Compartilhe apenas com a pessoa convidada. O link expira em 7 dias.">
        <div className="soft-panel flex items-center gap-2 p-3">
          <input className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none" readOnly value={`${typeof window !== "undefined" ? window.location.origin : ""}/convite?token=${tokenModal}`} />
          <button className="icon-button shrink-0" onClick={async () => { await navigator.clipboard.writeText(`${window.location.origin}/convite?token=${tokenModal}`); toast("Link copiado."); }} aria-label="Copiar link"><Copy className="size-4" /></button>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted">No modo de demonstração o link não cria um usuário Supabase. Com o projeto conectado, o convite é validado no banco antes de liberar o acesso.</p>
        <button className="btn btn-primary mt-5 w-full" onClick={() => setTokenModal("")}>Concluir</button>
      </Modal>
    </>
  );
}

function TrackStepModal({ step, onClose, onSave }: { step: TrackStep | null; onClose(): void; onSave(input: { name: string; position: number; active: boolean }): Promise<void> }) {
  const data = useScopedData();
  const [name, setName] = useState(step?.name ?? "");
  const [position, setPosition] = useState(step?.position ?? data.trackSteps.length + 1);
  const [active, setActive] = useState(step?.active ?? true);
  const [saving, setSaving] = useState(false);

  return (
    <Modal open onClose={onClose} title={step ? "Editar etapa" : "Nova etapa"} description="O trilho é configurável para acompanhar a prática da sua igreja.">
      <form className="space-y-4" onSubmit={async (event) => { event.preventDefault(); if (name.trim().length < 2) return; setSaving(true); try { await onSave({ name: name.trim(), position, active }); } finally { setSaving(false); } }}>
        <label><span className="label">Nome da etapa</span><input className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Encontro com Deus" required /></label>
        <div className="grid grid-cols-2 gap-4">
          <label><span className="label">Posição</span><input className="field" type="number" min={1} max={99} value={position} onChange={(event) => setPosition(Number(event.target.value))} /></label>
          <label className="flex items-end gap-2 pb-2 text-sm font-bold"><input className="size-4 accent-primary" type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /> Exibir no perfil</label>
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? "Salvando..." : "Salvar etapa"}</button>
        </div>
      </form>
    </Modal>
  );
}

function InviteModal({ open, onClose, onSave }: { open: boolean; onClose(): void; onSave(input: { email: string; role: "lider_geracao" | "lider_celula" | "discipulo"; generationId?: string | null; cellId?: string | null }): Promise<void> }) {
  const data = useScopedData();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"lider_geracao" | "lider_celula" | "discipulo">("lider_celula");
  const [generationId, setGenerationId] = useState(data.generations[0]?.id ?? "");
  const [cellId, setCellId] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.includes("@")) return;
    setSaving(true);
    try { await onSave({ email, role, generationId: generationId || null, cellId: cellId || null }); } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Convidar pessoa" description="O convite entra em espera e pode ser aprovado pela administração.">
      <form onSubmit={submit} className="space-y-4">
        <label><span className="label">E-mail</span><input className="field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="pessoa@igreja.com.br" required /></label>
        <label><span className="label">Perfil pretendido</span>
          <select className="field" value={role} onChange={(event) => setRole(event.target.value as typeof role)}>
            <option value="lider_geracao">Líder de geração</option>
            <option value="lider_celula">Líder de célula</option>
            <option value="discipulo">Discípulo</option>
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className="label">Geração</span>
            <select className="field" value={generationId} onChange={(event) => { setGenerationId(event.target.value); setCellId(""); }}>
              {data.generations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label><span className="label">Célula (opcional)</span>
            <select className="field" value={cellId} onChange={(event) => setCellId(event.target.value)}>
              <option value="">Não definir</option>
              {data.cells.filter((item) => item.generationId === generationId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? "Criando..." : "Criar convite"}</button>
        </div>
      </form>
    </Modal>
  );
}
