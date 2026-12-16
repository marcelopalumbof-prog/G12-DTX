"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import type { ActivityStatus, CellInput, DiscipleInput, GenerationInput, Participation, Role, TrackStatus } from "@/types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };
export type ActionResultVoid = { ok: true } | { ok: false; error: string };

async function actionClient() {
  if (!isSupabaseConfigured) throw new Error("O Supabase ainda não foi configurado.");
  const supabase = await createClient();
  if (!supabase) throw new Error("Não foi possível abrir a sessão segura.");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
  return { supabase, userId: user.id };
}

type Failure = { ok: false; error: string };

function failure(error: unknown): Failure {
  const message = error instanceof Error ? error.message : "Não foi possível concluir a operação.";
  return { ok: false, error: message.replace(/^message: /, "").replace("duplicate key value violates unique constraint", "Já existe um registro com este valor.") };
}

async function leaderProfileId(supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>, leaderId?: string | null) {
  if (!leaderId) return null;
  const { data, error } = await supabase.from("disciples").select("profile_id").eq("id", leaderId).single();
  if (error || !data?.profile_id) throw new Error("O líder selecionado precisa ter um acesso cadastrado no aplicativo.");
  return data.profile_id as string;
}

function cleanTrack(track: DiscipleInput["track"]) {
  return track.map((item) => ({
    step_id: item.stepId,
    status: item.status,
    progress_date: item.status === "concluido" ? item.date || new Date().toISOString().slice(0, 10) : null,
  }));
}

export async function saveGenerationAction(id: string | null, input: GenerationInput): Promise<ActionResult<string>> {
  try {
    const { supabase, userId } = await actionClient();
    const payload = {
      name: input.name.trim(),
      photo_path: input.photoPath ?? null,
      leader_id: await leaderProfileId(supabase, input.leaderId),
      disciple_limit: input.discipleLimit,
    };
    if (id) {
      const { data, error } = await supabase.from("generations").update(payload).eq("id", id).select("id").single();
      if (error || !data) throw error ?? new Error("A geração não está disponível para alteração.");
      revalidatePath("/", "layout");
      return { ok: true, data: data.id as string };
    }
    const { data, error } = await supabase.from("generations").insert(payload).select("id").single();
    if (error || !data) throw error ?? new Error("Não foi possível criar a geração.");
    revalidatePath("/", "layout");
    void userId;
    return { ok: true, data: data.id as string };
  } catch (error) {
    return failure(error);
  }
}

export async function saveCellAction(id: string | null, input: CellInput): Promise<ActionResult<string>> {
  try {
    const { supabase } = await actionClient();
    const payload = {
      name: input.name.trim(),
      photo_path: input.photoPath ?? null,
      generation_id: input.generationId,
      leader_id: await leaderProfileId(supabase, input.leaderId),
      meeting_day: input.meetingDay,
      meeting_time: input.meetingTime,
      meeting_place: input.meetingPlace.trim(),
      disciple_limit: input.discipleLimit,
    };
    const query = id
      ? supabase.from("cells").update(payload).eq("id", id).select("id").single()
      : supabase.from("cells").insert(payload).select("id").single();
    const { data, error } = await query;
    if (error || !data) throw error ?? new Error("Não foi possível salvar a célula.");
    revalidatePath("/", "layout");
    return { ok: true, data: data.id as string };
  } catch (error) {
    return failure(error);
  }
}

export async function saveDiscipleAction(id: string | null, input: DiscipleInput): Promise<ActionResult<string>> {
  try {
    const { supabase, userId } = await actionClient();
    const payload = {
      full_name: input.name.trim(),
      avatar_path: input.photoPath ?? null,
      birth_date: input.birthDate || null,
      phone: input.phone.replace(/\D/g, "") || input.phone,
      cell_id: input.cellId || null,
      generation_id: input.generationId || null,
      leader_id: input.leaderId || null,
      joined_at: input.joinedAt,
      general_status: input.generalStatus,
      cell_status: input.cellStatus,
      services_status: input.servicesStatus,
      generation_status: input.generationStatus,
      participation: input.participation,
      created_by: id ? undefined : userId,
    };

    let discipleId = id;
    if (id) {
      const { data, error } = await supabase.from("disciples").update(payload).eq("id", id).select("id").single();
      if (error || !data) throw error ?? new Error("O discípulo não está disponível para alteração.");
    } else {
      const { data, error } = await supabase.from("disciples").insert(payload).select("id").single();
      if (error || !data) throw error ?? new Error("Não foi possível criar o discípulo.");
      discipleId = data.id as string;
    }
    if (!discipleId) throw new Error("O discípulo não foi identificado.");

    const { error: progressError } = await supabase.from("disciple_track_progress").upsert(
      cleanTrack(input.track).map((item) => ({ ...item, disciple_id: discipleId, updated_by: userId })),
      { onConflict: "disciple_id,step_id" },
    );
    if (progressError) throw progressError;

    if (input.consent.granted) {
      const { count, error: countError } = await supabase
        .from("consents")
        .select("id", { count: "exact", head: true })
        .eq("disciple_id", discipleId);
      if (countError) throw countError;
      if (!count) {
        const { error: consentError } = await supabase.from("consents").insert({
          disciple_id: discipleId,
          term_version: input.consent.termVersion,
          granted: true,
          is_minor: input.consent.isMinor,
          guardian_name: input.consent.guardianName || null,
        });
        if (consentError) throw consentError;
      }
    }
    revalidatePath("/", "layout");
    return { ok: true, data: discipleId };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteDiscipleAction(id: string): Promise<ActionResultVoid> {
  try {
    const { supabase } = await actionClient();
    const { error } = await supabase.from("disciples").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function saveNoteAction(discipleId: string, body: string, noteId?: string): Promise<ActionResult<string>> {
  try {
    const { supabase, userId } = await actionClient();
    const payload = { body: body.trim() };
    const query = noteId
      ? supabase.from("disciple_notes").update(payload).eq("id", noteId).select("id").single()
      : supabase.from("disciple_notes").insert({ ...payload, disciple_id: discipleId, author_id: userId }).select("id").single();
    const { data, error } = await query;
    if (error || !data) throw error ?? new Error("A observação não foi salva.");
    revalidatePath("/", "layout");
    return { ok: true, data: data.id as string };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteNoteAction(id: string): Promise<ActionResultVoid> {
  try {
    const { supabase } = await actionClient();
    const { error } = await supabase.from("disciple_notes").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function saveTrackStepAction(
  id: string | null,
  input: { name: string; position: number; active: boolean },
): Promise<ActionResult<string>> {
  try {
    const { supabase } = await actionClient();
    const query = id
      ? supabase.from("track_steps").update(input).eq("id", id).select("id").single()
      : supabase.from("track_steps").insert(input).select("id").single();
    const { data, error } = await query;
    if (error || !data) throw error ?? new Error("Não foi possível salvar a etapa do trilho.");
    revalidatePath("/", "layout");
    return { ok: true, data: data.id as string };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteTrackStepAction(id: string): Promise<ActionResultVoid> {
  try {
    const { supabase } = await actionClient();
    const { error } = await supabase.from("track_steps").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function saveSettingsAction(input: { churchName: string; defaultGenerationLimit: number; defaultCellLimit: number }): Promise<ActionResultVoid> {
  try {
    const { supabase } = await actionClient();
    const { error } = await supabase.from("app_settings").update({
      church_name: input.churchName.trim(),
      default_generation_limit: input.defaultGenerationLimit,
      default_cell_limit: input.defaultCellLimit,
    }).eq("singleton", true);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function setProfileThemeAction(theme: "claro" | "escuro" | "sistema"): Promise<ActionResultVoid> {
  try {
    const { supabase, userId } = await actionClient();
    const { error } = await supabase.from("profiles").update({ theme }).eq("id", userId);
    if (error) throw error;
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function createInviteAction(input: {
  email: string;
  role: Exclude<Role, "admin">;
  generationId?: string | null;
  cellId?: string | null;
}): Promise<ActionResult<string>> {
  try {
    const { supabase, userId } = await actionClient();
    const { data, error } = await supabase.from("invites").insert({
      email: input.email.trim().toLowerCase(),
      role: input.role,
      generation_id: input.generationId || null,
      cell_id: input.cellId || null,
      invited_by: userId,
    }).select("id").single();
    if (error || !data) throw error ?? new Error("Não foi possível criar o convite.");
    revalidatePath("/", "layout");
    return { ok: true, data: data.id as string };
  } catch (error) {
    return failure(error);
  }
}

export async function approveInviteAction(id: string): Promise<ActionResult<string>> {
  try {
    const { supabase, userId } = await actionClient();
    const token = randomUUID();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const { data, error } = await supabase.from("invites").update({
      status: "aprovado",
      approved_by: userId,
      token_hash: tokenHash,
      expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    }).eq("id", id).eq("status", "pendente").select("id").single();
    if (error || !data) throw error ?? new Error("O convite não está pendente de aprovação.");
    revalidatePath("/", "layout");
    return { ok: true, data: token };
  } catch (error) {
    return failure(error);
  }
}

export async function revokeInviteAction(id: string): Promise<ActionResultVoid> {
  try {
    const { supabase } = await actionClient();
    const { error } = await supabase.from("invites").update({ status: "revogado", token_hash: null }).eq("id", id);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function decidePendingAccountAction(id: string, decision: "aprovado" | "rejeitado"): Promise<ActionResultVoid> {
  try {
    const { supabase } = await actionClient();
    const { error } = await supabase.from("profiles").update({ approval_status: decision }).eq("id", id);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function uploadPhotoAction(ownerType: "disciples" | "generations" | "cells", ownerId: string, file: File): Promise<ActionResult<{ url: string; path: string }>> {
  try {
    const { supabase } = await actionClient();
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) throw new Error("Envie uma imagem JPG, PNG ou WebP.");
    if (file.size > 5 * 1024 * 1024) throw new Error("A imagem precisa ter até 5 MB.");
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${ownerType}/${ownerId}/${randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from("fotos").upload(path, file, { upsert: true, contentType: file.type });
    if (error) throw error;
    const { data, error: urlError } = await supabase.storage.from("fotos").createSignedUrl(path, 60 * 60);
    if (urlError || !data) throw urlError ?? new Error("A foto foi salva, mas a URL temporária não pôde ser gerada.");
    return { ok: true, data: { url: data.signedUrl, path } };
  } catch (error) {
    return failure(error);
  }
}

export async function signOutAction(): Promise<ActionResultVoid> {
  try {
    const { supabase } = await actionClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export type { ActivityStatus, Participation, TrackStatus };
