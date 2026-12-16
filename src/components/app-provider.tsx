/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  createInviteAction,
  deleteDiscipleAction,
  deleteNoteAction,
  deleteTrackStepAction,
  decidePendingAccountAction,
  saveCellAction,
  saveDiscipleAction,
  saveGenerationAction,
  saveNoteAction,
  saveSettingsAction,
  saveTrackStepAction,
  approveInviteAction,
  revokeInviteAction,
  setProfileThemeAction,
  signOutAction,
  uploadPhotoAction,
} from "@/lib/actions";
import type { AppData, AppSettings, Cell, CellInput, Disciple, DiscipleInput, DiscipleNote, Generation, GenerationInput, Role, TrackStep, UserProfile } from "@/types";

type Result<T = string> = { ok: true; data?: T } | { ok: false; error: string };

interface AppContextValue {
  data: AppData;
  saveGeneration(id: string | null, input: GenerationInput): Promise<Result<string>>;
  saveCell(id: string | null, input: CellInput): Promise<Result<string>>;
  saveDisciple(id: string | null, input: DiscipleInput): Promise<Result<string>>;
  deleteDisciple(id: string): Promise<Result>;
  saveNote(discipleId: string, body: string, noteId?: string): Promise<Result<string>>;
  deleteNote(id: string): Promise<Result>;
  saveTrackStep(id: string | null, input: { name: string; position: number; active: boolean }): Promise<Result<string>>;
  deleteTrackStep(id: string): Promise<Result>;
  saveSettings(input: AppSettings): Promise<Result>;
  createInvite(input: { email: string; role: Exclude<Role, "admin">; generationId?: string | null; cellId?: string | null }): Promise<Result<string>>;
  approveInvite(id: string): Promise<Result<string>>;
  revokeInvite(id: string): Promise<Result>;
  decidePending(id: string, decision: "aprovado" | "rejeitado"): Promise<Result>;
  uploadPhoto(ownerType: "disciples" | "generations" | "cells", ownerId: string, file: File): Promise<Result<{ url: string; path: string }>>;
  setTheme(theme: "claro" | "escuro" | "sistema"): Promise<Result>;
  signOut(): Promise<Result>;
  /** Somente no modo demonstração: troca o perfil usado para simular escopos. */
  switchDemoRole(role: Role): void;
}

const AppContext = createContext<AppContextValue | null>(null);
const DEMO_KEY = "geracoes-demo-v1";

function localResult<T = string>(data?: T): Result<T> {
  return { ok: true, data };
}

/** Monta o usuário de demonstração de cada perfil a partir dos próprios dados fictícios. */
function demoUserFor(data: AppData, role: Role): UserProfile {
  const adminUser: UserProfile = { id: "u-admin", name: "Mariana Costa", email: "admin@geracoes.demo", role: "admin", photoUrl: data.currentUser.photoUrl };
  if (role === "admin") return adminUser;

  const generationLeader = data.disciples.find((person) => person.id === data.generations[0]?.leaderId) ?? data.disciples[0];
  const firstCell = data.cells[0];
  const cellLeader = data.disciples.find((person) => person.id === firstCell?.leaderId) ?? data.disciples[1] ?? data.disciples[0];
  const ordinary = data.disciples.find((person) => person.profileId && person.id !== generationLeader?.id && person.id !== cellLeader?.id) ?? data.disciples[0];

  const accountFor = (person?: Disciple, nextRole: Role = role): UserProfile | null => person
    ? {
        id: person.profileId ?? `u-${person.id}`,
        name: person.name,
        email: `${person.name.split(" ")[0].toLowerCase()}@geracoes.demo`,
        role: nextRole,
        photoUrl: person.photoUrl,
        generationId: person.generationId,
        cellId: person.cellId,
        discipleId: person.id,
      }
    : null;

  if (role === "lider_geracao") return accountFor(generationLeader) ?? adminUser;
  if (role === "lider_celula") return accountFor(cellLeader) ?? adminUser;
  return accountFor(ordinary, "discipulo") ?? adminUser;
}

export function AppProvider({ initialData, children }: { initialData: AppData; children: ReactNode }) {
  const [data, setData] = useState(initialData);
  const router = useRouter();

  useEffect(() => {
    if (initialData.isDemo) return;
    setData(initialData);
  }, [initialData]);
  useEffect(() => {
    if (!initialData.isDemo) return;
    try {
      const saved = localStorage.getItem(DEMO_KEY);
      if (saved) setData((current) => ({ ...current, ...JSON.parse(saved) }));
    } catch {}
  }, [initialData]);

  const persist = useCallback((updater: (current: AppData) => AppData) => {
    setData((current) => {
      const next = updater(current);
      if (current.isDemo) {
        try {
          localStorage.setItem(DEMO_KEY, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  }, []);

  const refresh = useCallback((updater: (current: AppData) => AppData, result?: Result<string>) => {
    persist(updater);
    if (!data.isDemo) router.refresh();
    return result ?? localResult();
  }, [data.isDemo, persist, router]);

  const value = useMemo<AppContextValue>(() => ({
    data,
    async saveGeneration(id, input) {
      if (data.isDemo) {
        const generatedId = id ?? `g-${crypto.randomUUID()}`;
        const item: Generation = { id: generatedId, ...input };
        persist((current) => ({
          ...current,
          generations: id ? current.generations.map((row) => row.id === id ? item : row) : [...current.generations, item],
        }));
        return localResult(generatedId);
      }
      const result = await saveGenerationAction(id, input);
      if (!result.ok || !result.data) return result.ok ? { ok: false, error: "A geração não retornou um identificador." } : result;
      return refresh((current) => ({
        ...current,
        generations: id ? current.generations.map((row) => row.id === id ? { id, ...input } : row) : [...current.generations, { id: result.data, ...input }],
      }), localResult(result.data));
    },
    async saveCell(id, input) {
      if (data.isDemo) {
        const generatedId = id ?? `c-${crypto.randomUUID()}`;
        const item: Cell = { id: generatedId, ...input };
        persist((current) => ({
          ...current,
          cells: id ? current.cells.map((row) => row.id === id ? item : row) : [...current.cells, item],
        }));
        return localResult(generatedId);
      }
      const result = await saveCellAction(id, input);
      if (!result.ok || !result.data) return result.ok ? { ok: false, error: "A célula não retornou um identificador." } : result;
      return refresh((current) => ({
        ...current,
        cells: id ? current.cells.map((row) => row.id === id ? { id, ...input } : row) : [...current.cells, { id: result.data, ...input }],
      }), localResult(result.data));
    },
    async saveDisciple(id, input) {
      if (data.isDemo) {
        const generatedId = id ?? `d-${crypto.randomUUID()}`;
        const item: Disciple = { id: generatedId, ...input };
        persist((current) => ({
          ...current,
          disciples: id ? current.disciples.map((row) => row.id === id ? item : row) : [...current.disciples, item],
        }));
        return localResult(generatedId);
      }
      const result = await saveDiscipleAction(id, input);
      if (!result.ok || !result.data) return result.ok ? { ok: false, error: "O discípulo não retornou um identificador." } : result;
      return refresh((current) => ({
        ...current,
        disciples: id ? current.disciples.map((row) => row.id === id ? { id, ...input } : row) : [...current.disciples, { id: result.data, ...input }],
      }), localResult(result.data));
    },
    async deleteDisciple(id) {
      if (data.isDemo) {
        persist((current) => ({
          ...current,
          disciples: current.disciples.filter((row) => row.id !== id).map((row) => row.leaderId === id ? { ...row, leaderId: null } : row),
          notes: current.notes.filter((note) => note.discipleId !== id),
        }));
        return localResult();
      }
      const result = await deleteDiscipleAction(id);
      if (!result.ok) return result;
      return refresh((current) => ({ ...current, disciples: current.disciples.filter((row) => row.id !== id) }));
    },
    async saveNote(discipleId, body, noteId) {
      if (data.isDemo) {
        const note: DiscipleNote = noteId
          ? { ...data.notes.find((item) => item.id === noteId)!, body, createdAt: new Date().toISOString() }
          : { id: `n-${crypto.randomUUID()}`, discipleId, authorId: data.currentUser.id, authorName: data.currentUser.name, body, createdAt: new Date().toISOString() };
        persist((current) => ({
          ...current,
          notes: noteId ? current.notes.map((item) => item.id === noteId ? note : item) : [note, ...current.notes],
        }));
        return localResult(note.id);
      }
      const result = await saveNoteAction(discipleId, body, noteId);
      if (!result.ok || !result.data) return result.ok ? { ok: false, error: "A observação não retornou um identificador." } : result;
      return refresh((current) => ({
        ...current,
        notes: [{
          id: result.data, discipleId, authorId: data.currentUser.id, authorName: data.currentUser.name, body, createdAt: new Date().toISOString(),
        }, ...current.notes],
      }), localResult(result.data));
    },
    async deleteNote(id) {
      if (data.isDemo) {
        persist((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== id) }));
        return localResult();
      }
      const result = await deleteNoteAction(id);
      if (!result.ok) return result;
      return refresh((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== id) }));
    },
    async saveTrackStep(id, input) {
      if (data.isDemo) {
        const generatedId = id ?? `t-${crypto.randomUUID()}`;
        const item: TrackStep = { id: generatedId, ...input };
        persist((current) => ({
          ...current,
          trackSteps: id ? current.trackSteps.map((row) => row.id === id ? item : row) : [...current.trackSteps, item],
        }));
        return localResult(generatedId);
      }
      const result = await saveTrackStepAction(id, input);
      if (!result.ok || !result.data) return result.ok ? { ok: false, error: "A etapa não retornou um identificador." } : result;
      return refresh((current) => ({
        ...current,
        trackSteps: id ? current.trackSteps.map((row) => row.id === id ? { id, ...input } : row) : [...current.trackSteps, { id: result.data, ...input }],
      }), localResult(result.data));
    },
    async deleteTrackStep(id) {
      if (data.isDemo) {
        persist((current) => ({
          ...current,
          trackSteps: current.trackSteps.filter((step) => step.id !== id),
          disciples: current.disciples.map((person) => ({ ...person, track: person.track.filter((item) => item.stepId !== id) })),
        }));
        return localResult();
      }
      const result = await deleteTrackStepAction(id);
      if (!result.ok) return result;
      return refresh((current) => ({
        ...current,
        trackSteps: current.trackSteps.filter((step) => step.id !== id),
        disciples: current.disciples.map((person) => ({ ...person, track: person.track.filter((item) => item.stepId !== id) })),
      }));
    },
    async saveSettings(input) {
      if (data.isDemo) {
        persist((current) => ({ ...current, settings: input }));
        return localResult();
      }
      const result = await saveSettingsAction(input);
      if (!result.ok) return result;
      return refresh((current) => ({ ...current, settings: input }));
    },
    async createInvite(input) {
      if (data.isDemo) {
        const generatedId = `i-${crypto.randomUUID()}`;
        persist((current) => ({ ...current, invites: [{ id: generatedId, ...input, status: "pendente", createdAt: new Date().toISOString() }, ...current.invites] }));
        return localResult(generatedId);
      }
      const result = await createInviteAction(input);
      if (!result.ok || !result.data) return result.ok ? { ok: false, error: "O convite não retornou um identificador." } : result;
      return refresh((current) => ({
        ...current,
        invites: [{ id: result.data, ...input, status: "pendente", createdAt: new Date().toISOString() }, ...current.invites],
      }), localResult(result.data));
    },
    async approveInvite(id) {
      const rawToken = crypto.randomUUID();
      if (data.isDemo) {
        persist((current) => ({ ...current, invites: current.invites.map((item) => item.id === id ? { ...item, status: "aprovado" as const } : item) }));
        return localResult(rawToken);
      }
      const result = await approveInviteAction(id);
      if (!result.ok || !result.data) return result.ok ? { ok: false, error: "O link do convite não pôde ser gerado." } : result;
      return refresh((current) => ({
        ...current,
        invites: current.invites.map((item) => item.id === id ? { ...item, status: "aprovado" as const } : item),
      }), localResult(result.data));
    },
    async revokeInvite(id) {
      if (data.isDemo) {
        persist((current) => ({ ...current, invites: current.invites.map((item) => item.id === id ? { ...item, status: "revogado" as const } : item) }));
        return localResult();
      }
      const result = await revokeInviteAction(id);
      if (!result.ok) return result;
      return refresh((current) => ({ ...current, invites: current.invites.map((item) => item.id === id ? { ...item, status: "revogado" as const } : item) }));
    },
    async decidePending(id, decision) {
      if (data.isDemo) {
        persist((current) => ({ ...current, pendingAccounts: current.pendingAccounts.filter((item) => item.id !== id) }));
        return localResult();
      }
      const result = await decidePendingAccountAction(id, decision);
      if (!result.ok) return result;
      return refresh((current) => ({ ...current, pendingAccounts: current.pendingAccounts.filter((item) => item.id !== id) }));
    },
    async uploadPhoto(ownerType, ownerId, file) {
      if (data.isDemo) {
        if (file.size > 5 * 1024 * 1024) return { ok: false, error: "A imagem precisa ter até 5 MB." };
        const url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
          reader.readAsDataURL(file);
        });
        return localResult({ url, path: `demo/${ownerType}/${ownerId}` });
      }
      return uploadPhotoAction(ownerType, ownerId, file);
    },
    async setTheme(theme) {
      applyTheme(theme);
      if (data.isDemo) return localResult();
      return setProfileThemeAction(theme);
    },
    async signOut() {
      if (data.isDemo) {
        localStorage.removeItem(DEMO_KEY);
        return localResult();
      }
      return signOutAction();
    },
    switchDemoRole(role) {
      if (!data.isDemo) return;
      persist((current) => ({ ...current, currentUser: demoUserFor(current, role) }));
    },
  }), [data, persist, refresh]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp precisa estar dentro de AppProvider.");
  return context;
}

export function applyTheme(theme: "claro" | "escuro" | "sistema") {
  try {
    localStorage.setItem("geracoes-tema", theme);
    const dark = theme === "escuro" || (theme === "sistema" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  } catch {}
}
