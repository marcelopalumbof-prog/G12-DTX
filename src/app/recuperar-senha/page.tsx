"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, CircleAlert, MailCheck } from "lucide-react";
import { AuthFrame } from "@/components/auth-frame";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function RecoveryPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!isSupabaseConfigured) {
      setSent(true);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      if (!supabase) { setSent(true); return; }
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
      const response = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${appUrl}/recuperar-senha` });
      if (response.error) throw response.error;
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível enviar o e-mail agora.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame title={sent ? "Confira seu e-mail" : "Recuperar acesso"} description={sent ? "Enviamos as instruções para redefinir sua senha." : "Informe o e-mail cadastrado para receber um link de redefinição."}>
      {sent ? (
        <div className="soft-panel p-5">
          <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary"><MailCheck className="size-6" /></span>
          <h2 className="mt-4 font-display text-xl font-semibold">Link enviado</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Se o e-mail <strong className="text-foreground">{email || "informado"}</strong> estiver cadastrado, você receberá as instruções em poucos minutos.
          </p>
          <Link className="btn btn-primary mt-5 w-full" href="/entrar"><ArrowLeft className="size-4" /> Voltar para o acesso</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label" htmlFor="recovery-email">E-mail</label>
            <input id="recovery-email" className="field" type="email" autoComplete="email" placeholder="voce@igreja.com.br" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          {error && <p className="flex items-center gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-sm font-semibold text-danger" role="alert"><CircleAlert className="size-4" /> {error}</p>}
          <button className="btn btn-primary w-full" disabled={loading}>{loading ? "Enviando..." : "Enviar link"} <ArrowRight className="size-4" /></button>
          <Link className="btn btn-secondary w-full" href="/entrar"><ArrowLeft className="size-4" /> Voltar</Link>
          {!isSupabaseConfigured && <p className="text-center text-xs font-semibold text-muted">No modo de demonstração, a recuperação é simulada.</p>}
        </form>
      )}
      {sent && !isSupabaseConfigured && <CheckCircle2 className="hidden" />}
    </AuthFrame>
  );
}
