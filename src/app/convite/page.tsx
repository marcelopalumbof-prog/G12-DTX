"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { ArrowRight, CircleAlert, TicketCheck, Users } from "lucide-react";
import { AuthFrame } from "@/components/auth-frame";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

function InviteForm() {
  const router = useRouter();
  const search = useSearchParams();
  const token = search.get("token") ?? "";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!token) { setError("Este link de convite não é válido."); return; }
    if (name.trim().length < 2) { setError("Informe seu nome completo."); return; }
    if (password.length < 6) { setError("A senha precisa ter pelo menos 6 caracteres."); return; }
    if (!consent) { setError("É necessário aceitar o termo de privacidade."); return; }

    setLoading(true);
    try {
      const supabase = createClient();
      if (!supabase) { router.push("/painel"); return; }
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: name.trim(), invite_token: token } },
      });
      if (signUpError) { setError(signUpError.message); return; }
      if (!data.session) {
        setNotice("Confirme seu e-mail e depois use o mesmo link novamente para ativar o convite.");
        return;
      }
      const { error: acceptError } = await supabase.rpc("accept_invite", { p_token: token });
      if (acceptError) { setError(acceptError.message); return; }
      router.push("/painel");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="soft-panel p-5">
        <span className="grid size-11 place-items-center rounded-xl bg-danger-soft text-danger"><CircleAlert className="size-6" /></span>
        <h2 className="mt-4 font-display text-xl font-semibold">Convite não encontrado</h2>
        <p className="mt-2 text-sm leading-6 text-muted">Peça à liderança um novo link de convite.</p>
        <Link className="btn btn-primary mt-5 w-full" href="/entrar">Voltar ao acesso</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="soft-panel flex items-start gap-3 p-3.5 text-sm leading-5">
        <TicketCheck className="mt-0.5 size-5 shrink-0 text-primary" />
        <span>Você foi convidado para entrar na rede. Revise seus dados e ative o acesso.</span>
      </div>
      <div>
        <label className="label" htmlFor="invite-name">Nome completo</label>
        <input id="invite-name" className="field" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />
      </div>
      <div>
        <label className="label" htmlFor="invite-email">E-mail do convite</label>
        <input id="invite-email" className="field" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      </div>
      <div>
        <label className="label" htmlFor="invite-password">Crie uma senha</label>
        <input id="invite-password" className="field" type="password" autoComplete="new-password" minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} required />
      </div>
      <label className="flex cursor-pointer items-start gap-3 text-xs leading-5">
        <input className="mt-1 size-4 shrink-0 accent-primary" type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
        <span>Li e aceito o <a href="/privacidade" target="_blank" className="font-bold text-primary underline">termo de privacidade e tratamento de dados religiosos</a>.</span>
      </label>
      {error && <p className="flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-sm font-semibold text-danger" role="alert"><CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}</p>}
      {notice && <p className="rounded-lg bg-primary-soft px-3 py-2.5 text-sm font-semibold text-primary">{notice}</p>}
      <button className="btn btn-primary w-full" disabled={loading}>{loading ? "Ativando..." : "Ativar convite"} <ArrowRight className="size-4" /></button>
      <p className="text-center text-xs font-semibold text-muted">O acesso fica sujeito à validação final da liderança.</p>
    </form>
  );
}

export default function InvitePage() {
  return (
    <AuthFrame title="Aceitar convite" description="Crie seu acesso e ative o vínculo com a liderança.">
      <Suspense><InviteForm /></Suspense>
      {!isSupabaseConfigured && <p className="mt-4 text-center text-xs font-semibold text-muted">No modo de demonstração, o convite é apenas uma simulação.</p>}
      <div className="mt-5 flex items-center justify-center gap-2 text-xs font-bold text-muted"><Users className="size-4" /> Seus dados seguem a política de privacidade.</div>
    </AuthFrame>
  );
}
