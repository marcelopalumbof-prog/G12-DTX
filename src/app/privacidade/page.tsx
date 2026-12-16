import Link from "next/link";
import { ArrowLeft, EyeOff, ShieldCheck, Trash2, UserCheck } from "lucide-react";

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5">
          <Link href="/" className="font-display text-lg font-semibold">Gerações</Link>
          <Link href="/entrar" className="btn btn-secondary"><ArrowLeft className="size-4" /> Acesso</Link>
        </div>
      </header>
      <article className="mx-auto max-w-3xl px-5 py-10">
        <p className="eyebrow">Privacidade e LGPD</p>
        <h1 className="mt-2 font-display text-4xl font-semibold">Seus dados, tratados com cuidado</h1>
        <p className="mt-4 text-base leading-7 text-muted">
          Este aplicativo trata dados pessoais e informações sobre convicção religiosa, categoria sensível pela Lei Geral de Proteção de Dados (Lei 13.709/2018). O acesso é limitado ao perfil e à necessidade de cada função.
        </p>

        <section className="mt-9 space-y-4">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-primary" /> Consentimento explícito</h2>
            <p className="mt-2 text-sm leading-6 text-muted">O termo identifica a finalidade: gestão de discipulado, células, gerações e acompanhamento. Para menores, também exigimos o consentimento do responsável legal, com nome registrado.</p>
          </div>
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold"><EyeOff className="size-5 text-primary" /> Acesso restrito</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Discípulos veem somente o próprio perfil. Cada nível de liderança vê apenas o escopo que administra. Observações de acompanhamento ficam visíveis exclusivamente para a liderança autorizada.</p>
          </div>
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold"><UserCheck className="size-5 text-primary" /> Correção</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Você pode corrigir nome, telefone, data de nascimento e foto pelo próprio perfil. Quando um dado estiver vinculado a uma função da igreja, solicite a correção à liderança.</p>
          </div>
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Trash2 className="size-5 text-danger" /> Exclusão</h2>
            <p className="mt-2 text-sm leading-6 text-muted">É possível solicitar a exclusão do cadastro e dos acompanhamentos. O responsável pode solicitar a exclusão dos dados do menor. A liderança administrativa processa a solicitação e confirma o resultado.</p>
          </div>
        </section>

        <section className="mt-9 border-t border-border pt-7 text-sm leading-6 text-muted">
          <h2 className="font-semibold text-foreground">Retenção e segurança</h2>
          <p className="mt-2">As fotos ficam em armazenamento privado e são servidas por links temporários. Os registros de acompanhamento são mantidos enquanto houver vínculo vigente ou obrigação legal de conservação. Você pode retirar o consentimento a qualquer momento; isso não apaga automaticamente dados cuja manutenção seja exigida por lei, mas interrompe novos usos.</p>
          <p className="mt-4">Para exercer seus direitos, fale com a administração da sua igreja. Encaminhe a solicitação pelo canal oficial informado pela instituição.</p>
        </section>
      </article>
    </main>
  );
}
