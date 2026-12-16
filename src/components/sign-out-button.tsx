"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  async function signOut() {
    await createClient()?.auth.signOut();
    router.push("/entrar");
    router.refresh();
  }
  return <button className="btn btn-secondary" onClick={signOut}><LogOut className="size-4" /> Sair</button>;
}
