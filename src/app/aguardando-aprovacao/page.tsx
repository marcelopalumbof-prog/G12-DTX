import { redirect } from "next/navigation";
import { getAppData } from "@/lib/data";
import { SignOutButton } from "@/components/sign-out-button";

export default async function PendingPage() {
  let name = "";
  try {
    const data = await getAppData();
    name = data.currentUser.name;
    if (!data.isDemo) redirect("/painel");
  } catch {
    // Mantém a página pública quando o usuário ainda não tem um perfil completo.
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-5 text-foreground">
      <div className="card w-full max-w-lg p-7 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-accent-soft text-[#8a5b14] dark:text-accent">⏳</span>
        <p className="eyebrow mt-5">Cadastro recebido</p>
        <h1 className="mt-2 font-display text-3xl font-semibold">Aprovação pendente</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          {name ? <>{name}, seu acesso foi criado. </> : null}A liderança precisa aprovar seu cadastro antes que você consiga entrar.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a className="btn btn-primary" href="/painel">Ver demonstração</a>
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}
