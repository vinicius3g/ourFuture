import "server-only";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { guestSideSchema } from "./schemas";

export const guestLimit = 1000;
const guestRecord = z.object({
  id: z.uuid(), name: z.string(), side: guestSideSchema, companions: z.number().int().min(0).max(20),
});
export type Guest = z.infer<typeof guestRecord>;

export async function loadGuests() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { kind: "unauthenticated" } as const;
  const membershipResult = await supabase.from("household_members").select("household_id").eq("user_id", user.id).maybeSingle();
  const membership = z.object({ household_id: z.uuid() }).nullable().safeParse(membershipResult.data);
  if (membershipResult.error || !membership.success) {
    console.error("Falha ao consultar ambiente:", membershipResult.error?.code ?? "resposta inválida");
    return { kind: "error", message: "Não foi possível carregar o ambiente." } as const;
  }
  if (!membership.data) return { kind: "no-household" } as const;

  const result = await supabase.from("wedding_guests").select("id, name, side, companions", { count: "exact" })
    .eq("household_id", membership.data.household_id).order("name").order("id").range(0, guestLimit - 1);
  const guests = z.array(guestRecord).safeParse(result.data);
  if (result.error || !guests.success || result.count === null || result.count !== guests.data.length) {
    console.error("Falha ao carregar convidados:", result.error?.code ?? "resposta inválida ou limite excedido");
    return { kind: "error", message: `Não foi possível carregar a lista completa de convidados (limite de ${guestLimit}).` } as const;
  }
  return { kind: "ok", guests: guests.data } as const;
}
