"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { ArrowRight, CircleAlert, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { AuthFrame } from "@/components/auth-frame";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      if (!supabase) {
        router.push("/painel");
        return;
      }
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) {
        setError(authError.message.includes("Invalid login") ? "E-mail ou senha não conferem." : authError.message);
        return;
      }
      router.push(search.get("proximo") || "/painel");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" className="field" type="email" autoComplete="email" placeholder="voce@igreja.com.br" required value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="label mb-0" htmlFor="password">Senha</label>
          <Link href="/recuperar-senha" className="text-xs font-bold text-primary underline-offset-4 hover:underline">Esqueci a senha</Link>
          <Link href="/convite" className="text-xs font-bold text-primary underline-offset-4 hover:underline">Tenho um convite</Link>
        </div>
        <div className="relative">
          <input id="password" className="field pr-12" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Sua senha" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} />
          <button type="button" className="absolute right-1 top-1 grid size-10 place-items-center text-muted" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}>
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-sm font-semibold text-danger" role="alert">
          <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      <button className="btn btn-primary w-full" disabled={loading}>
        {loading ? "Entrando..." : "Entrar"} <ArrowRight className="size-4" />
      </button>

      {!isSupabaseConfigured && (
        <div className="soft-panel p-3.5">
          <p className="text-xs font-bold leading-5 text-muted">
            Supabase não configurado. Entre no modo de demonstração para explorar o aplicativo com dados fictícios.
          </p>
          <button type="button" className="btn btn-secondary mt-3 w-full" onClick={() => router.push("/painel")}>
            <LockKeyhole className="size-4" /> Explorar demonstração
          </button>
        </div>
      )}
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthFrame title="Bem-vindo de volta" description="Entre com seu acesso de liderança ou discipulado.">
      <Suspense><LoginForm /></Suspense>
    </AuthFrame>
  );
}
