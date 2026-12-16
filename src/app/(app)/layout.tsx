import { getAppData } from "@/lib/data";
import { AppProvider } from "@/components/app-provider";
import { ToastProvider } from "@/components/toast";
import { AppShell } from "@/components/app-shell";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const data = await getAppData();

  return (
    <AppProvider initialData={data}>
      <ToastProvider>
        <AppShell>{children}</AppShell>
      </ToastProvider>
    </AppProvider>
  );
}
