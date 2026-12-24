import "server-only";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { amountSchema, dateSchema, scopeSchema } from "@/modules/finance/schemas";
import { purchaseStatusSchema } from "./schemas";

const pageSize = 25;
const decimal = z.string().regex(/^\d{1,12}\.\d{2}$/);
const goalRecord = z.object({
  id: z.uuid(), created_by: z.uuid(), scope: scopeSchema, name: z.string(), description: z.string(),
  target_amount: amountSchema, current_amount: decimal, target_date: dateSchema.nullable(),
  over_target_reason: z.string().nullable(),
});
const purchaseRecord = z.object({
  id: z.uuid(), project_id: z.uuid().nullable(), name: z.string(), category: z.string(), room: z.string(),
  estimated_price: decimal.nullable(), actual_price: decimal.nullable(), status: purchaseStatusSchema,
});
const contributionRecord = z.object({
  id: z.uuid(), created_by: z.uuid(), amount: amountSchema, justification: z.string().nullable(), created_at: z.string(),
});
const projectChoiceRecord = z.object({ id: z.uuid(), name: z.string() });
export type Goal = z.infer<typeof goalRecord>;
export type Purchase = z.infer<typeof purchaseRecord>;
export type ProjectChoice = z.infer<typeof projectChoiceRecord>;

async function getContext() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { kind: "unauthenticated" } as const;
  const result = await supabase.from("household_members").select("household_id").eq("user_id", user.id).maybeSingle();
  const membership = z.object({ household_id: z.uuid() }).nullable().safeParse(result.data);
  if (result.error || !membership.success) {
    console.error("Falha ao consultar ambiente:", result.error?.code ?? "resposta inválida");
    return { kind: "error", message: "Não foi possível carregar o ambiente." } as const;
  }
  if (!membership.data) return { kind: "no-household" } as const;
  return { kind: "ok", supabase, householdId: membership.data.household_id, userId: user.id } as const;
}

export async function loadPurchases(page: number) {
  const current = await getContext();
  if (current.kind !== "ok") return current;
  const [result, choicesResult] = await Promise.all([
    current.supabase.from("purchase_list").select("id, project_id, name, category, room, estimated_price, actual_price, status")
      .eq("household_id", current.householdId).order("created_at", { ascending: false }).order("id", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize),
    current.supabase.from("projects").select("id, name", { count: "exact" })
      .eq("household_id", current.householdId).order("name").order("id").range(0, 999),
  ]);
  const purchases = z.array(purchaseRecord).safeParse(result.data);
  const choices = z.array(projectChoiceRecord).safeParse(choicesResult.data);
  if (result.error || choicesResult.error || !purchases.success || !choices.success ||
      choicesResult.count === null || choicesResult.count !== choices.data.length) {
    console.error("Falha ao carregar compras:", result.error?.code ?? choicesResult.error?.code ?? "resposta inválida ou limite de projetos excedido");
    return { kind: "error", message: "Não foi possível carregar as compras ou a lista completa de projetos." } as const;
  }
  return { kind: "ok", purchases: purchases.data.slice(0, pageSize), choices: choices.data, page, hasNext: purchases.data.length > pageSize } as const;
}

export async function loadGoals(page: number) {
  const current = await getContext();
  if (current.kind !== "ok") return current;
  const result = await current.supabase.from("goal_list")
    .select("id, created_by, scope, name, description, target_amount, current_amount, target_date, over_target_reason")
    .eq("household_id", current.householdId).order("created_at", { ascending: false }).order("id", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize);
  const goals = z.array(goalRecord).safeParse(result.data);
  if (result.error || !goals.success) {
    console.error("Falha ao carregar metas:", result.error?.code ?? "resposta inválida");
    return { kind: "error", message: "Não foi possível carregar as metas. Verifique a configuração do banco." } as const;
  }
  return { kind: "ok", goals: goals.data.slice(0, pageSize), page, hasNext: goals.data.length > pageSize } as const;
}

export async function loadGoal(id: string, page: number) {
  if (!z.uuid().safeParse(id).success) return { kind: "error", message: "Meta inválida." } as const;
  const current = await getContext();
  if (current.kind !== "ok") return current;
  const [goalResult, historyResult] = await Promise.all([
    current.supabase.from("goal_list")
      .select("id, created_by, scope, name, description, target_amount, current_amount, target_date, over_target_reason")
      .eq("household_id", current.householdId).eq("id", id).maybeSingle(),
    current.supabase.from("goal_contribution_list").select("id, created_by, amount, justification, created_at")
      .eq("household_id", current.householdId).eq("goal_id", id)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize),
  ]);
  const goal = goalRecord.nullable().safeParse(goalResult.data);
  const history = z.array(contributionRecord).safeParse(historyResult.data);
  if (goalResult.error || historyResult.error || !goal.success || !history.success) {
    console.error("Falha ao carregar meta:", goalResult.error?.code ?? historyResult.error?.code ?? "resposta inválida");
    return { kind: "error", message: "Não foi possível carregar a meta." } as const;
  }
  if (!goal.data) return { kind: "error", message: "Meta não encontrada." } as const;
  return { kind: "ok", goal: goal.data, history: history.data.slice(0, pageSize), userId: current.userId, page, hasNext: history.data.length > pageSize } as const;
}
