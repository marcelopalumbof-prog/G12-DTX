"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastKind = "success" | "error";
interface ToastItem { id: number; message: string; kind: ToastKind }
const ToastContext = createContext<{ toast(message: string, kind?: ToastKind): void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const toast = useCallback((message: string, kind: ToastKind = "success") => {
    const id = nextId.current++;
    setItems((current) => [...current, { id, message, kind }]);
    setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 4200);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-3 top-3 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:top-5" aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className="rise-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold shadow-2xl">
            <span className={cn("mt-0.5 shrink-0", item.kind === "success" ? "text-primary" : "text-danger")}>
              {item.kind === "success" ? <CheckCircle2 className="size-5" /> : <CircleAlert className="size-5" />}
            </span>
            <span className="flex-1">{item.message}</span>
            <button className="btn-ghost -m-2 grid size-8 place-items-center" onClick={() => setItems((current) => current.filter((row) => row.id !== item.id))} aria-label="Fechar aviso">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast precisa estar dentro de ToastProvider.");
  return context.toast;
}
