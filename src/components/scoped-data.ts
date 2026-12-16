"use client";

import { useApp } from "./app-provider";
import { getDescendantIds } from "@/lib/disciples";
import type { AppData, Disciple } from "@/types";

export function useScopedData(): AppData {
  const { data } = useApp();
  return scopeData(data);
}

export function scopeData(data: AppData): AppData {
  const user = data.currentUser;
  if (user.role === "admin") return data;

  const ownDisciple = user.discipleId ? data.disciples.find((person) => person.id === user.discipleId) : undefined;

  if (user.role === "lider_geracao") {
    const disciples = data.disciples.filter((person) => person.generationId === user.generationId);
    const ids = new Set(disciples.map((person) => person.id));
    return {
      ...data,
      generations: data.generations.filter((item) => item.id === user.generationId),
      cells: data.cells.filter((item) => item.generationId === user.generationId),
      disciples,
      notes: data.notes.filter((note) => ids.has(note.discipleId)),
      invites: data.invites.filter((item) => item.generationId === user.generationId),
      pendingAccounts: [],
    };
  }

  if (user.role === "lider_celula" && user.cellId) {
    const cell = data.cells.find((item) => item.id === user.cellId);
    const descendantIds = ownDisciple ? getDescendantIds(ownDisciple.id, data.disciples) : new Set<string>();
    const discipleIds = new Set([...descendantIds, ownDisciple?.id].filter(Boolean));
    const disciples = data.disciples.filter((person) => person.id === ownDisciple?.id || person.cellId === user.cellId || descendantIds.has(person.id));
    return {
      ...data,
      generations: data.generations.filter((item) => item.id === cell?.generationId),
      cells: data.cells.filter((item) => item.id === user.cellId),
      disciples,
      notes: data.notes.filter((note) => discipleIds.has(note.discipleId)),
      invites: [],
      pendingAccounts: [],
    };
  }

  // O discípulo enxerga o próprio cadastro e apenas o caminho nominal até o
  // líder de geração: sem telefone, nascimento, situações ou observações alheias.
  const ancestors: Disciple[] = [];
  if (ownDisciple) {
    const byId = new Map(data.disciples.map((person) => [person.id, person]));
    const seen = new Set<string>([ownDisciple.id]);
    let currentId = ownDisciple.leaderId;
    while (currentId && !seen.has(currentId)) {
      seen.add(currentId);
      const leader = byId.get(currentId);
      if (!leader) break;
      ancestors.push(minimalLeader(leader));
      currentId = leader.leaderId;
    }
  }

  return {
    ...data,
    generations: data.generations.filter((item) => item.id === ownDisciple?.generationId),
    cells: data.cells.filter((item) => item.id === ownDisciple?.cellId),
    disciples: ownDisciple ? [ownDisciple] : [],
    leaderPath: ownDisciple ? [ownDisciple, ...ancestors] : [],
    notes: [],
    invites: [],
    pendingAccounts: [],
  };
}

function minimalLeader(leader: Disciple): Disciple {
  return {
    ...leader,
    phone: "",
    birthDate: "",
    joinedAt: "",
    cellId: null,
    generalStatus: "ativo",
    cellStatus: "ativo",
    servicesStatus: "ativo",
    generationStatus: "ativo",
    participation: "medio",
    track: [],
    consent: { granted: false, isMinor: false, guardianName: null, termVersion: "1.0", grantedAt: "" },
  };
}
