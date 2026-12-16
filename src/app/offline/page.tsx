import { WifiOff } from "lucide-react";

export default function Offline() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6 text-foreground">
      <div className="max-w-sm text-center">
        <WifiOff className="mx-auto size-10 text-primary" aria-hidden="true" />
        <h1 className="mt-5 font-display text-3xl font-semibold">Você está sem internet</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          O aplicativo precisa de conexão para carregar as atualizações da sua igreja.
        </p>
        <a className="btn btn-primary mt-6" href="/painel">Tentar novamente</a>
      </div>
    </main>
  );
}
