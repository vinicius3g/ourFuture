"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { accountSchema, normalizeAmount, transactionSchema } from "./schemas";

type Result = { ok: boolean; message: string };
const invalidSession: Result = { ok: false, message: "Entre novamente para continuar." };

async function authenticatedClient() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  return { supabase, user };
}

export async function createAccount(input: z.input<typeof accountSchema>): Promise<Result> {
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Confira o nome e o escopo da conta." };
  const context = await authenticatedClient();
  if (!context) return invalidSession;
  const { data, error: membershipError } = await context.supabase.from("household_members")
    .select("household_id").eq("user_id", context.user.id).maybeSingle();
  const membership = z.object({ household_id: z.uuid() }).nullable().safeParse(data);
  if (membershipError || !membership.success || !membership.data) {
    if (membershipError) console.error("Falha ao consultar o ambiente:", membershipError.code);
    return { ok: false, message: "Não foi possível identificar seu ambiente." };
  }
  const { error } = await context.supabase.from("financial_accounts").insert({
    household_id: membership.data.household_id,
    owner_id: parsed.data.scope === "personal" ? context.user.id : null,
    name: parsed.data.name,
    scope: parsed.data.scope,
  });
  if (error) {
    console.error("Falha ao criar conta financeira:", error.code);
    return { ok: false, message: "Não foi possível criar a conta." };
  }
  revalidatePath("/financeiro");
  return { ok: true, message: "Conta criada." };
}

export async function saveTransaction(
  input: z.input<typeof transactionSchema>,
  transactionId?: string,
): Promise<Result> {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success || (transactionId !== undefined && !z.uuid().safeParse(transactionId).success)) {
    return { ok: false, message: "Confira os dados do lançamento." };
  }
  const context = await authenticatedClient();
  if (!context) return invalidSession;
  const { data, error: accountError } = await context.supabase.from("financial_accounts")
    .select("id, household_id, owner_id, scope").eq("id", parsed.data.accountId).maybeSingle();
  const account = z.object({
    id: z.uuid(),
    household_id: z.uuid(),
    owner_id: z.uuid().nullable(),
    scope: z.enum(["personal", "shared"]),
  }).nullable().safeParse(data);
  if (accountError || !account.success || !account.data) {
    if (accountError) console.error("Falha ao consultar conta financeira:", accountError.code);
    return { ok: false, message: "A conta selecionada não está disponível." };
  }

  const values = {
    account_id: account.data.id,
    description: parsed.data.description,
    amount: normalizeAmount(parsed.data.amount),
    type: parsed.data.type,
    occurred_at: `${parsed.data.date}T00:00:00.000Z`,
  };
  if (transactionId) {
    const { data: updated, error } = await context.supabase.from("transactions")
      .update(values).eq("id", transactionId).select("id").maybeSingle();
    if (error || !updated) {
      if (error) console.error("Falha ao editar lançamento:", error.code);
      return { ok: false, message: "Não foi possível editar o lançamento. Confira a conta e seu escopo." };
    }
  } else {
    const { error } = await context.supabase.from("transactions").insert({
      ...values,
      household_id: account.data.household_id,
      owner_id: account.data.owner_id,
      scope: account.data.scope,
    });
    if (error) {
      console.error("Falha ao criar lançamento:", error.code);
      return { ok: false, message: "Não foi possível criar o lançamento." };
    }
  }
  revalidatePath("/financeiro");
  return { ok: true, message: transactionId ? "Lançamento atualizado." : "Lançamento criado." };
}

export async function deleteTransaction(transactionId: string): Promise<Result> {
  if (!z.uuid().safeParse(transactionId).success) return { ok: false, message: "Lançamento inválido." };
  const context = await authenticatedClient();
  if (!context) return invalidSession;
  const { data, error } = await context.supabase.from("transactions")
    .delete().eq("id", transactionId).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("Falha ao excluir lançamento:", error.code);
    return { ok: false, message: "Não foi possível excluir o lançamento." };
  }
  revalidatePath("/financeiro");
  return { ok: true, message: "Lançamento excluído." };
}
