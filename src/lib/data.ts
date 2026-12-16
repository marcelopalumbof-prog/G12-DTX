import { redirect } from "next/navigation";
import { createDemoData } from "./demo-data";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import type { AppData, Disciple, Role } from "@/types";

interface GenerationRow {
  id: string;
  name: string;
  photo_path: string | null;
  leader_id: string | null;
  disciple_limit: number;
}
interface CellRow {
  id: string;
  name: string;
  photo_path: string | null;
  generation_id: string;
  leader_id: string | null;
  meeting_day: number | null;
  meeting_time: string | null;
  meeting_place: string | null;
  disciple_limit: number;
}
interface DiscipleRow {
  id: string;
  profile_id: string | null;
  full_name: string;
  avatar_path: string | null;
  birth_date: string | null;
  phone: string | null;
  cell_id: string | null;
  generation_id: string | null;
  leader_id: string | null;
  joined_at: string;
  general_status: Disciple["generalStatus"];
  cell_status: Disciple["cellStatus"];
  services_status: Disciple["servicesStatus"];
  generation_status: Disciple["generationStatus"];
  participation: Disciple["participation"];
  track: Array<{ step_id: string; status: Disciple["track"][number]["status"]; progress_date: string | null }> | null;
}
interface ConsentRow {
  disciple_id: string;
  granted: boolean;
  is_minor: boolean;
  guardian_name: string | null;
  term_version: string;
  granted_at: string;
}

function check(error: { message: string } | null) {
  if (error) throw new Error(`Não foi possível carregar os dados: ${error.message}`);
}

export async function getAppData(): Promise<AppData> {
  if (!isSupabaseConfigured) return createDemoData();
  const supabase = await createClient();
  if (!supabase) return createDemoData();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_path, role, approval_status, generation_id, cell_id")
    .eq("id", user.id)
    .single();
  if (profileError || !profile) redirect("/aguardando-aprovacao");
  if (profile.approval_status !== "aprovado") redirect("/aguardando-aprovacao");

  const [generationResult, cellResult, discipleResult, stepResult, noteResult, consentResult, inviteResult, settingsResult, pendingResult] = await Promise.all([
    supabase.from("generations").select("id, name, photo_path, leader_id, disciple_limit").order("name"),
    supabase.from("cells").select("id, name, photo_path, generation_id, leader_id, meeting_day, meeting_time, meeting_place, disciple_limit").order("name"),
    supabase.from("disciples").select("id, profile_id, full_name, avatar_path, birth_date, phone, cell_id, generation_id, leader_id, joined_at, general_status, cell_status, services_status, generation_status, participation, track:disciple_track_progress(step_id, status, progress_date)").order("full_name"),
    supabase.from("track_steps").select("id, name, position, active").order("position"),
    supabase.from("disciple_notes").select("id, disciple_id, author_id, body, created_at, author:profiles!disciple_notes_author_id_fk(full_name)").order("created_at", { ascending: false }),
    supabase.from("consents").select("disciple_id, granted, is_minor, guardian_name, term_version, granted_at").order("granted_at", { ascending: false }),
    supabase.from("invites").select("id, email, role, generation_id, cell_id, status, created_at").order("created_at", { ascending: false }),
    supabase.from("app_settings").select("church_name, default_generation_limit, default_cell_limit").eq("singleton", true).single(),
    supabase.from("profiles").select("id, full_name, email, role, created_at").eq("approval_status", "pendente").order("created_at", { ascending: false }),
  ]);

  check(generationResult.error);
  check(cellResult.error);
  check(discipleResult.error);
  check(stepResult.error);
  check(noteResult.error);
  check(consentResult.error);
  check(inviteResult.error);
  check(settingsResult.error);
  check(pendingResult.error);

  const generations = generationResult.data as GenerationRow[];
  const cells = cellResult.data as CellRow[];
  const discipleRows = discipleResult.data as DiscipleRow[];
  const consents = consentResult.data as ConsentRow[];

  const paths = [
    profile.avatar_path,
    ...generations.map((item) => item.photo_path),
    ...cells.map((item) => item.photo_path),
    ...discipleRows.map((item) => item.avatar_path),
  ].filter((path): path is string => Boolean(path));
  const photoUrls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("fotos").createSignedUrls([...new Set(paths)], 60 * 60);
    signed?.forEach((item) => {
      if (item.path && item.signedUrl) photoUrls.set(item.path, item.signedUrl);
    });
  }

  const discipleByProfile = new Map(discipleRows.filter((row) => row.profile_id).map((row) => [row.profile_id, row.id]));
  const mappedDisciples: Disciple[] = discipleRows.map((row) => {
    const consent = consents.find((item) => item.disciple_id === row.id);
    return {
      id: row.id,
      profileId: row.profile_id,
      name: row.full_name,
      photoUrl: row.avatar_path ? photoUrls.get(row.avatar_path) : null,
      photoPath: row.avatar_path,
      birthDate: row.birth_date ?? "2000-01-01",
      phone: row.phone ?? "",
      cellId: row.cell_id,
      generationId: row.generation_id,
      leaderId: row.leader_id,
      joinedAt: row.joined_at,
      generalStatus: row.general_status,
      cellStatus: row.cell_status,
      servicesStatus: row.services_status,
      generationStatus: row.generation_status,
      participation: row.participation,
      track: (row.track ?? []).map((item) => ({ stepId: item.step_id, status: item.status, date: item.progress_date })),
      consent: consent ? {
        granted: consent.granted,
        isMinor: consent.is_minor,
        guardianName: consent.guardian_name,
        termVersion: consent.term_version,
        grantedAt: consent.granted_at,
      } : { granted: false, isMinor: false, guardianName: null, termVersion: "1.0", grantedAt: new Date().toISOString() },
    };
  });

  const ownDisciple = mappedDisciples.find((row) => row.profileId === profile.id);
  let leaderPath: Disciple[] = [];
  if (profile.role === "discipulo" && ownDisciple) {
    const { data, error } = await supabase.rpc("get_leader_chain", { target: ownDisciple.id });
    check(error);
    const chainRows = (data ?? []) as Array<{ id: string; full_name: string; avatar_path: string | null; leader_id: string | null; generation_id: string | null; profile_id: string | null }>;
    const chainPaths = chainRows.map((row) => row.avatar_path).filter((path): path is string => Boolean(path));
    if (chainPaths.length) {
      const { data: signedChain } = await supabase.storage.from("fotos").createSignedUrls([...new Set(chainPaths)], 60 * 60);
      signedChain?.forEach((item) => { if (item.path && item.signedUrl) photoUrls.set(item.path, item.signedUrl); });
    }
    leaderPath = [ownDisciple];
    for (const row of chainRows) {
      if (row.id === ownDisciple.id) continue;
      leaderPath.push({
        id: row.id,
        profileId: row.profile_id,
        name: row.full_name,
        photoUrl: row.avatar_path ? photoUrls.get(row.avatar_path) : null,
        photoPath: row.avatar_path,
        birthDate: "",
        phone: "",
        cellId: null,
        generationId: row.generation_id,
        leaderId: row.leader_id,
        joinedAt: "",
        generalStatus: "ativo",
        cellStatus: "ativo",
        servicesStatus: "ativo",
        generationStatus: "ativo",
        participation: "medio",
        track: [],
        consent: { granted: false, isMinor: false, guardianName: null, termVersion: "1.0", grantedAt: new Date().toISOString() },
      });
    }
  }

  return {
    isDemo: false,
    currentUser: {
      id: profile.id,
      name: profile.full_name,
      email: user.email ?? "",
      photoUrl: profile.avatar_path ? photoUrls.get(profile.avatar_path) : null,
      role: profile.role as Role,
      generationId: profile.generation_id,
      cellId: profile.cell_id,
      discipleId: discipleByProfile.get(profile.id),
    },
    generations: generations.map((row) => ({
      id: row.id,
      name: row.name,
      photoUrl: row.photo_path ? photoUrls.get(row.photo_path) : null,
      photoPath: row.photo_path,
      leaderId: row.leader_id ? discipleByProfile.get(row.leader_id) : null,
      discipleLimit: row.disciple_limit,
    })),
    cells: cells.map((row) => ({
      id: row.id,
      name: row.name,
      photoUrl: row.photo_path ? photoUrls.get(row.photo_path) : null,
      photoPath: row.photo_path,
      generationId: row.generation_id,
      leaderId: row.leader_id ? discipleByProfile.get(row.leader_id) : null,
      meetingDay: row.meeting_day ?? 0,
      meetingTime: row.meeting_time?.slice(0, 5) ?? "19:00",
      meetingPlace: row.meeting_place ?? "",
      discipleLimit: row.disciple_limit,
    })),
    disciples: mappedDisciples,
    leaderPath,
    trackSteps: stepResult.data ?? [],
    notes: (noteResult.data ?? []).map((row) => {
      const author = row.author as unknown as { full_name: string } | { full_name: string }[] | null;
      const authorName = Array.isArray(author) ? author[0]?.full_name : author?.full_name;
      return { id: row.id, discipleId: row.disciple_id, authorId: row.author_id, authorName: authorName ?? "Liderança", body: row.body, createdAt: row.created_at };
    }),
    invites: (inviteResult.data ?? []).map((row) => ({ id: row.id, email: row.email, role: row.role, generationId: row.generation_id, cellId: row.cell_id, status: row.status, createdAt: row.created_at })),
    pendingAccounts: (pendingResult.data ?? []).map((row) => ({ id: row.id, name: row.full_name, email: row.email, role: row.role as Role, createdAt: row.created_at })),
    settings: settingsResult.data
      ? { churchName: settingsResult.data.church_name, defaultGenerationLimit: settingsResult.data.default_generation_limit, defaultCellLimit: settingsResult.data.default_cell_limit }
      : { churchName: "Minha igreja", defaultGenerationLimit: 80, defaultCellLimit: 80 },
  };
}
