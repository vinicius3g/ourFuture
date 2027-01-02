"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { guestSchema } from "./schemas";

type Result = { ok: boolean; message: string };

async function context() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const result = await supabase.from("household_members").select("household_id").eq("user_id", user.id).maybeSingle();
  if (result.error) console.error("Falha ao consultar ambiente:", result.error.code);
  const membership = z.object({ household_id: z.uuid() }).nullable().safeParse(result.data);
  if (result.error || !membership.success || !membership.data) return null;
  return { supabase, householdId: membership.data.household_id };
}

export async function addGuest(input: z.input<typeof guestSchema>): Promise<Result> {
  const parsed = guestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Confira os dados do convidado." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const { data, error } = await current.supabase.from("wedding_guests").insert({
    household_id: current.householdId, name: parsed.data.name, side: parsed.data.side,
    companions: Number(parsed.data.companions),
  }).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("Falha ao adicionar convidado:", error.code);
    return { ok: false, message: "Não foi possível adicionar o convidado." };
  }
  revalidatePath("/convidados");
  return { ok: true, message: "Convidado adicionado." };
}

export async function deleteGuest(id: string): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Convidado inválido." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const { data, error } = await current.supabase.from("wedding_guests").delete().eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("Falha ao excluir convidado:", error.code);
    return { ok: false, message: "Não foi possível excluir o convidado." };
  }
  revalidatePath("/convidados");
  return { ok: true, message: "Convidado excluído." };
}
