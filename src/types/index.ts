export type Role = "admin" | "lider_geracao" | "lider_celula" | "discipulo";
export type ActivityStatus = "ativo" | "inativo";
export type Participation = "baixo" | "medio" | "alto";
export type TrackStatus = "nao_iniciado" | "em_andamento" | "concluido";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoUrl?: string | null;
  role: Role;
  generationId?: string | null;
  cellId?: string | null;
  discipleId?: string | null;
}

export interface Generation {
  id: string;
  name: string;
  photoUrl?: string | null;
  photoPath?: string | null;
  leaderId?: string | null;
  discipleLimit: number;
}

export interface Cell {
  id: string;
  name: string;
  photoUrl?: string | null;
  photoPath?: string | null;
  generationId: string;
  leaderId?: string | null;
  meetingDay: number;
  meetingTime: string;
  meetingPlace: string;
  discipleLimit: number;
}

export interface TrackStep {
  id: string;
  name: string;
  position: number;
  active: boolean;
}

export interface TrackProgress {
  stepId: string;
  status: TrackStatus;
  date?: string | null;
}

export interface Disciple {
  id: string;
  profileId?: string | null;
  name: string;
  photoUrl?: string | null;
  photoPath?: string | null;
  birthDate: string;
  phone: string;
  cellId?: string | null;
  generationId?: string | null;
  leaderId?: string | null;
  joinedAt: string;
  generalStatus: ActivityStatus;
  cellStatus: ActivityStatus;
  servicesStatus: ActivityStatus;
  generationStatus: ActivityStatus;
  participation: Participation;
  track: TrackProgress[];
  consent: {
    granted: boolean;
    isMinor: boolean;
    guardianName?: string | null;
    termVersion: string;
    grantedAt: string;
  };
}

export interface DiscipleNote {
  id: string;
  discipleId: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface Invite {
  id: string;
  email: string;
  role: Exclude<Role, "admin">;
  generationId?: string | null;
  cellId?: string | null;
  status: "pendente" | "aprovado" | "aceito" | "rejeitado" | "expirado" | "revogado";
  createdAt: string;
}

export interface PendingAccount {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface AppSettings {
  churchName: string;
  defaultGenerationLimit: number;
  defaultCellLimit: number;
}

export interface AppData {
  isDemo: boolean;
  currentUser: UserProfile;
  generations: Generation[];
  cells: Cell[];
  disciples: Disciple[];
  /** Caminho nominal até o líder de geração (papéis de discípulo). */
  leaderPath: Disciple[];
  trackSteps: TrackStep[];
  notes: DiscipleNote[];
  invites: Invite[];
  pendingAccounts: PendingAccount[];
  settings: AppSettings;
}

export type DiscipleInput = Omit<Disciple, "id" | "consent"> & {
  track: Disciple["track"];
  consent: Disciple["consent"];
};
export type GenerationInput = Omit<Generation, "id">;
export type CellInput = Omit<Cell, "id">;
