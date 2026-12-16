import type { Disciple } from "@/types";

export function buildLeaderPath(disciple: Disciple, disciples: Disciple[]) {
  const byId = new Map(disciples.map((person) => [person.id, person]));
  const path: Disciple[] = [disciple];
  const visited = new Set([disciple.id]);
  let current = disciple;

  while (current.leaderId) {
    if (visited.has(current.leaderId)) break;
    const leader = byId.get(current.leaderId);
    if (!leader) break;
    path.push(leader);
    visited.add(leader.id);
    current = leader;
  }
  return path;
}

export function wouldCreateCycle(discipleId: string, newLeaderId: string | null | undefined, disciples: Disciple[]) {
  if (!newLeaderId) return false;
  if (discipleId === newLeaderId) return true;
  const byId = new Map(disciples.map((person) => [person.id, person]));
  const visited = new Set<string>();
  let currentId: string | null | undefined = newLeaderId;

  while (currentId) {
    if (currentId === discipleId) return true;
    if (visited.has(currentId)) return true;
    visited.add(currentId);
    currentId = byId.get(currentId)?.leaderId;
  }
  return false;
}

export function getDescendantIds(leaderId: string, disciples: Disciple[]) {
  const descendants = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const disciple of disciples) {
      if (
        disciple.id !== leaderId &&
        !descendants.has(disciple.id) &&
        (disciple.leaderId === leaderId || (disciple.leaderId && descendants.has(disciple.leaderId)))
      ) {
        descendants.add(disciple.id);
        changed = true;
      }
    }
  }
  return descendants;
}

export function getMonthBirthdays(disciples: Disciple[], reference = new Date()) {
  return disciples
    .filter((person) => new Date(`${person.birthDate}T12:00:00`).getMonth() === reference.getMonth())
    .sort((a, b) => {
      const dayA = new Date(`${a.birthDate}T12:00:00`).getDate();
      const dayB = new Date(`${b.birthDate}T12:00:00`).getDate();
      return dayA - dayB;
    });
}

export function trackCompletion(disciples: Disciple[], stepId: string) {
  const total = disciples.length;
  const completed = disciples.filter(
    (person) => person.track.find((item) => item.stepId === stepId)?.status === "concluido",
  ).length;
  return { completed, total, percentage: total ? Math.round((completed / total) * 100) : 0 };
}
