import type { AppData, ActivityStatus, Disciple, Participation, TrackStatus } from "@/types";

const photos = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=240&h=240&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&h=240&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&h=240&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&h=240&q=80",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=240&h=240&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=240&h=240&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=240&h=240&q=80",
  "https://images.unsplash.com/photo-1547425260-76bcadfb4f2c?auto=format&fit=crop&w=240&h=240&q=80",
];

export const demoTrackSteps = [
  { id: "t1", name: "Encontro com Deus", position: 1, active: true },
  { id: "t2", name: "Reencontro", position: 2, active: true },
  { id: "t3", name: "Universidade da Vida (UV)", position: 3, active: true },
  { id: "t4", name: "Capacitação e Destino (CD)", position: 4, active: true },
  { id: "t5", name: "Batismo nas águas", position: 5, active: true },
];

const people: Array<[
  string, string, string, string | null, string | null, string | null, string,
]> = [
  ["d1", "Ana Souza", "1988-03-12", null, null, "g1", "2019-02-10"],
  ["d2", "Pedro Henrique", "1992-07-24", "d1", "c1", "g1", "2020-01-19"],
  ["d3", "Beatriz Lima", "1996-12-18", "d2", "c1", "g1", "2021-03-14"],
  ["d4", "Lucas Almeida", "1994-05-06", "d2", "c1", "g1", "2021-08-22"],
  ["d5", "Sofia Martins", "1990-09-15", "d1", "c2", "g1", "2020-04-05"],
  ["d6", "Gabriel Rocha", "1998-01-30", "d5", "c2", "g1", "2022-02-13"],
  ["d7", "Laura Ferreira", "2000-11-09", "d6", "c2", "g1", "2023-06-11"],
  ["d8", "Rafael Santos", "1991-04-21", "d1", "c3", "g1", "2020-09-20"],
  ["d9", "Camila Oliveira", "1997-12-22", "d8", "c3", "g1", "2022-05-15"],
  ["d10", "Thiago Moreira", "1995-08-02", "d8", "c3", "g1", "2022-10-09"],
  ["d11", "Isabela Ribeiro", "2001-02-17", "d3", "c1", "g1", "2024-01-21"],
  ["d12", "Mateus Carvalho", "1999-06-28", "d4", "c1", "g1", "2023-11-12"],
  ["d13", "Helena Azevedo", "2002-10-11", "d5", "c2", "g1", "2024-03-17"],
  ["d14", "Daniel Pires", "1993-12-04", "d8", "c3", "g1", "2021-12-05"],
  ["d15", "Manuela Duarte", "2003-03-26", "d9", "c3", "g1", "2025-02-09"],
  ["d16", "Enzo Barros", "2000-07-19", "d10", "c3", "g1", "2024-09-15"],
  ["d17", "Alice Teixeira", "2011-12-29", "d2", "c1", "g1", "2025-06-08"],
  ["d18", "Samuel Cardoso", "1996-09-07", "d1", "c1", "g1", "2023-02-19"],
  ["d19", "Ricardo Gomes", "1986-01-16", null, null, "g2", "2018-08-12"],
  ["d20", "Juliana Melo", "1993-05-23", "d19", "c4", "g2", "2020-07-19"],
  ["d21", "Bruno Cavalcanti", "1990-12-11", "d19", "c4", "g2", "2021-01-17"],
  ["d22", "Larissa Pacheco", "1998-08-14", "d20", "c4", "g2", "2023-04-16"],
  ["d23", "Vinícius Sales", "1997-02-01", "d20", "c4", "g2", "2024-06-09"],
  ["d24", "Nicole Farias", "2001-11-27", "d21", "c4", "g2", "2025-01-12"],
];

function trackFor(index: number) {
  const completedCounts = [5, 5, 4, 3, 5, 2, 1, 4, 3, 2, 1, 0];
  const completedCount = completedCounts[index % completedCounts.length];
  return demoTrackSteps.map((step, stepIndex) => {
    let status: TrackStatus = "nao_iniciado";
    if (stepIndex < completedCount) status = "concluido";
    else if (stepIndex === completedCount && completedCount < 5) status = "em_andamento";
    return {
      stepId: step.id,
      status,
      date: status === "concluido" ? `${2022 + Math.floor(index / 6)}-${String(stepIndex + 2).padStart(2, "0")}-${String((index % 20) + 1).padStart(2, "0")}` : null,
    };
  });
}

const disciples: Disciple[] = people.map(([id, name, birthDate, leaderId, cellId, generationId, joinedAt], index) => {
  const generalStatus: ActivityStatus = [6, 12, 17, 23].includes(index) ? "inativo" : "ativo";
  const participation: Participation = (["alto", "alto", "medio", "baixo"] as Participation[])[index % 4];
  const isMinor = id === "d17";
  return {
    id,
    profileId: ["d1", "d2", "d3", "d5", "d6", "d8", "d19", "d20"].includes(id) ? `u-${id}` : null,
    name,
    photoUrl: index < 16 || index % 2 === 0 ? photos[index % photos.length] : null,
    birthDate,
    phone: `(11) 9${String(71000000 + index * 317).slice(0, 8)}`,
    leaderId,
    cellId,
    generationId,
    joinedAt,
    generalStatus,
    cellStatus: generalStatus === "inativo" && index % 2 === 0 ? "inativo" : "ativo",
    servicesStatus: index % 7 === 0 ? "inativo" : "ativo",
    generationStatus: generalStatus,
    participation: generalStatus === "inativo" ? "baixo" : participation,
    track: trackFor(index),
    consent: {
      granted: true,
      isMinor,
      guardianName: isMinor ? "Patrícia Teixeira" : null,
      termVersion: "1.0",
      grantedAt: `${joinedAt}T12:00:00.000Z`,
    },
  };
});

export function createDemoData(): AppData {
  return {
    isDemo: true,
    currentUser: {
      id: "u-admin",
      name: "Mariana Costa",
      email: "admin@geracoes.demo",
      role: "admin",
      photoUrl: photos[4],
    },
    generations: [
      { id: "g1", name: "Geração Esperança", leaderId: "d1", discipleLimit: 80, photoUrl: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=800&q=80" },
      { id: "g2", name: "Geração Fortaleza", leaderId: "d19", discipleLimit: 60, photoUrl: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80" },
    ],
    cells: [
      { id: "c1", name: "Célula Manancial", generationId: "g1", leaderId: "d2", meetingDay: 3, meetingTime: "19:30", meetingPlace: "Rua das Flores, 125", discipleLimit: 20 },
      { id: "c2", name: "Célula Casa da Paz", generationId: "g1", leaderId: "d5", meetingDay: 4, meetingTime: "20:00", meetingPlace: "Av. Central, 480", discipleLimit: 20 },
      { id: "c3", name: "Célula Novo Tempo", generationId: "g1", leaderId: "d8", meetingDay: 6, meetingTime: "18:30", meetingPlace: "Rua do Parque, 72", discipleLimit: 20 },
      { id: "c4", name: "Célula Rios de Água Viva", generationId: "g2", leaderId: "d20", meetingDay: 5, meetingTime: "19:00", meetingPlace: "Rua Aurora, 310", discipleLimit: 30 },
    ],
    disciples: structuredClone(disciples),
    leaderPath: [],
    trackSteps: structuredClone(demoTrackSteps),
    notes: [
      { id: "n1", discipleId: "d3", authorId: "u-d2", authorName: "Pedro Henrique", body: "Está servindo na recepção e demonstrando disposição para liderar um pequeno grupo. Conversar sobre os próximos passos em janeiro.", createdAt: "2026-12-12T19:30:00.000Z" },
      { id: "n2", discipleId: "d7", authorId: "u-d5", authorName: "Sofia Martins", body: "Está afastada por causa da mudança de cidade. Retomar contato depois do período de adaptação.", createdAt: "2026-12-08T14:00:00.000Z" },
      { id: "n3", discipleId: "d17", authorId: "u-d2", authorName: "Pedro Henrique", body: "Participação acompanhada pela responsável. Consentimento do responsável registrado e atualizado.", createdAt: "2026-12-01T17:00:00.000Z" },
    ],
    invites: [
      { id: "i1", email: "marcos.lider@exemplo.com", role: "lider_celula", generationId: "g1", cellId: "c3", status: "pendente", createdAt: "2026-12-14T12:00:00.000Z" },
      { id: "i2", email: "renata@exemplo.com", role: "discipulo", generationId: "g2", cellId: "c4", status: "aceito", createdAt: "2026-11-28T12:00:00.000Z" },
    ],
    pendingAccounts: [
      { id: "p1", name: "Marcos Ribeiro", email: "marcos.ribeiro@exemplo.com", role: "lider_celula", createdAt: "2026-12-15T14:20:00.000Z" },
    ],
    settings: { churchName: "Igreja Comunidade Vida", defaultGenerationLimit: 80, defaultCellLimit: 80 },
  };
}
