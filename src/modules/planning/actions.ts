"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { normalizeAmount } from "@/modules/finance/schemas";
import { contributionSchema, goalSchema, purchaseSchema } from "./schemas";

type Result = { ok: boolean; message: string };

async function context() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const result = await supabase.from("household_members").select("household_id").eq("user_id", user.id).maybeSingle();
  if (result.error) console.error("Falha ao consultar ambiente:", result.error.code);
  const membership = z.object({ household_id: z.uuid() }).nullable().safeParse(result.data);
  if (result.error || !membership.success || !membership.data) return null;
  return { supabase, householdId: membership.data.household_id, userId: user.id };
}

function goalError(message: string | undefined) {
  if (message === "JUSTIFICATIVA_OBRIGATORIA") return "Informe uma justificativa para ultrapassar a meta pela primeira vez.";
  if (message === "LIMITE_EXCEDIDO") return "O valor acumulado excede o limite permitido.";
  if (message === "META_INDISPONIVEL") return "A meta não está disponível.";
  return "Não foi possível salvar. Confira os dados e tente novamente.";
}

export async function savePurchase(input: z.input<typeof purchaseSchema>, id?: string): Promise<Result> {
  const parsed = purchaseSchema.safeParse(input);
  if (!parsed.success || (id !== undefined && !z.uuid().safeParse(id).success)) return { ok: false, message: "Confira os dados da compra." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const purchase = parsed.data;
  const values = {
    name: purchase.name, category: purchase.category, room: purchase.room,
    project_id: purchase.projectId || null, status: purchase.status,
    estimated_price: purchase.estimatedPrice ? normalizeAmount(purchase.estimatedPrice) : null,
    actual_price: purchase.actualPrice ? normalizeAmount(purchase.actualPrice) : null,
  };
  const result = id
    ? await current.supabase.from("purchases").update(values).eq("id", id).select("id").maybeSingle()
    : await current.supabase.from("purchases").insert({ ...values, household_id: current.householdId }).select("id").maybeSingle();
  if (result.error || !result.data) {
    if (result.error) console.error("Falha ao salvar compra:", result.error.code);
    return { ok: false, message: "Não foi possível salvar a compra. Confira os dados e o projeto." };
  }
  revalidatePath("/compras");
  return { ok: true, message: id ? "Compra atualizada." : "Compra criada." };
}

export async function deletePurchase(id: string): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Compra inválida." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const { data, error } = await current.supabase.from("purchases").delete().eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("Falha ao excluir compra:", error.code);
    return { ok: false, message: "Não foi possível excluir a compra." };
  }
  revalidatePath("/compras");
  return { ok: true, message: "Compra excluída." };
}

export async function saveGoal(input: z.input<typeof goalSchema>, id?: string): Promise<Result> {
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success || (id !== undefined && !z.uuid().safeParse(id).success)) return { ok: false, message: "Confira os dados da meta." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const goal = parsed.data;
  const result = id
    ? await current.supabase.rpc("update_savings_goal", {
      p_goal_id: id, p_name: goal.name, p_description: goal.description, p_target_amount: normalizeAmount(goal.targetAmount),
      p_target_date: goal.targetDate || null, p_justification: goal.justification || null,
    })
    : await current.supabase.from("savings_goals").insert({
      household_id: current.householdId, owner_id: goal.scope === "personal" ? current.userId : null,
      scope: goal.scope, name: goal.name, description: goal.description,
      target_amount: normalizeAmount(goal.targetAmount), target_date: goal.targetDate || null,
    }).select("id").maybeSingle();
  if (result.error || !result.data) {
    if (result.error) console.error("Falha ao salvar meta:", result.error.code);
    return { ok: false, message: goalError(result.error?.message) };
  }
  revalidatePath("/metas");
  if (id) revalidatePath(`/metas/${id}`);
  return { ok: true, message: id ? "Meta atualizada." : "Meta criada." };
}

export async function addContribution(goalId: string, input: z.input<typeof contributionSchema>): Promise<Result> {
  const parsed = contributionSchema.safeParse(input);
  if (!z.uuid().safeParse(goalId).success || !parsed.success) return { ok: false, message: "Confira os dados da contribuição." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const result = await current.supabase.rpc("add_goal_contribution", {
    p_goal_id: goalId, p_amount: normalizeAmount(parsed.data.amount), p_justification: parsed.data.justification || null,
  });
  if (result.error || !result.data) {
    if (result.error) console.error("Falha ao registrar contribuição:", result.error.code);
    return { ok: false, message: goalError(result.error?.message) };
  }
  revalidatePath("/metas");
  revalidatePath(`/metas/${goalId}`);
  return { ok: true, message: "Contribuição registrada." };
}

export async function deleteGoal(id: string): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Meta inválida." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const { data, error } = await current.supabase.from("savings_goals").delete().eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("Falha ao excluir meta:", error.code);
    return { ok: false, message: "Não foi possível excluir a meta." };
  }
  revalidatePath("/metas");
  return { ok: true, message: "Meta e histórico excluídos." };
}
