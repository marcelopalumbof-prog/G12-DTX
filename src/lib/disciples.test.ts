import { describe, expect, it } from "vitest";
import type { Disciple } from "@/types";
import { buildLeaderPath, getDescendantIds, getMonthBirthdays, trackCompletion, wouldCreateCycle } from "./disciples";

const people: Disciple[] = [
  make("top", null, null, "2020-01-01"),
  make("middle", "top", null, "2020-02-02"),
  make("bottom", "middle", null, "2020-03-03"),
  make("other", "top", null, "2021-12-12"),
];

function make(id: string, leaderId: string | null, cellId: string | null, birthDate: string): Disciple {
  return {
    id,
    name: id,
    photoUrl: null,
    birthDate,
    phone: "",
    cellId,
    generationId: "g1",
    leaderId,
    joinedAt: "2024-01-01",
    generalStatus: "ativo",
    cellStatus: "ativo",
    servicesStatus: "ativo",
    generationStatus: "ativo",
    participation: "medio",
    track: [{ stepId: "t1", status: id === "bottom" ? "concluido" : "em_andamento", date: "2025-01-01" }],
    consent: { granted: true, isMinor: false, guardianName: null, termVersion: "1.0", grantedAt: "2024-01-01T00:00:00.000Z" },
  };
}

describe("escada de liderança", () => {
  it("monta o caminho do discípulo até o líder do topo", () => {
    expect(buildLeaderPath(people[2], people).map((person) => person.id)).toEqual(["bottom", "middle", "top"]);
  });

  it("impede ciclos ao promover um líder", () => {
    expect(wouldCreateCycle("top", "bottom", people)).toBe(true);
    expect(wouldCreateCycle("bottom", "other", people)).toBe(false);
    expect(wouldCreateCycle("bottom", "bottom", people)).toBe(true);
  });

  it("encontra todos os descendentes sem níveis limitados", () => {
    expect([...getDescendantIds("top", people)].sort()).toEqual(["bottom", "middle", "other"]);
    expect([...getDescendantIds("bottom", people)]).toEqual([]);
  });
});

describe("painel", () => {
  it("filtra aniversariantes do mês", () => {
    expect(getMonthBirthdays(people, new Date("2021-12-10T12:00:00")).map((person) => person.id)).toEqual(["other"]);
  });

  it("calcula o progresso do trilho", () => {
    expect(trackCompletion(people, "t1")).toEqual({ completed: 1, total: 4, percentage: 25 });
  });
});
