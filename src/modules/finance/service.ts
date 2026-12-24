import "server-only";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { amountSchema, dateSchema, nextUtcDay, scopeSchema } from "./schemas";

export const pageSize = 25;

const accountRecord = z.object({
  id: z.uuid(),
  name: z.string(),
  scope: scopeSchema,
});
const transactionRecord = z.object({
  id: z.uuid(),
  account_id: z.uuid(),
  created_by: z.uuid(),
  scope: scopeSchema,
  description: z.string(),
  amount: amountSchema,
  type: z.enum(["income", "expense"]),
  occurred_date: dateSchema,
});

export type Account = z.infer<typeof accountRecord>;
export type Transaction = z.infer<typeof transactionRecord>;

const filtersSchema = z.object({
  inicio: z.union([dateSchema, z.literal("")]).optional(),
  fim: z.union([dateSchema, z.literal("")]).optional(),
  conta: z.union([z.uuid(), z.literal("")]).optional(),
  pagina: z.string().regex(/^[1-9]\d{0,3}$/).optional(),
}).refine((value) => !value.inicio || !value.fim || value.inicio <= value.fim, {
  message: "A data inicial deve ser anterior ou igual à final.",
});

export type Filters = z.infer<typeof filtersSchema>;

export function parseFilters(values: Record<string, string | string[] | undefined>) {
  return filtersSchema.safeParse(values);
}

export async function loadFinance(filters: Filters) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { kind: "unauthenticated" } as const;
  const membershipResult = await supabase.from("household_members")
    .select("household_id").eq("user_id", user.id).maybeSingle();
  if (membershipResult.error) {
    console.error("Falha ao consultar ambiente financeiro:", membershipResult.error.code);
    return { kind: "error", message: "Não foi possível carregar o ambiente." } as const;
  }
  const membership = z.object({ household_id: z.uuid() }).nullable().safeParse(membershipResult.data);
  if (!membership.success) {
    console.error("Resposta inválida ao consultar ambiente financeiro.");
    return { kind: "error", message: "Não foi possível carregar o ambiente." } as const;
  }
  if (!membership.data) return { kind: "no-household" } as const;

  const householdId = membership.data.household_id;
  const accountResult = await supabase.from("financial_accounts")
    .select("id, name, scope").eq("household_id", householdId).order("name").order("id");
  const accounts = z.array(accountRecord).safeParse(accountResult.data);
  if (accountResult.error || !accounts.success) {
    if (accountResult.error) console.error("Falha ao carregar contas financeiras:", accountResult.error.code);
    else console.error("Resposta inválida ao carregar contas financeiras.");
    return { kind: "error", message: "Não foi possível carregar as contas. Verifique a configuração do banco." } as const;
  }
  if (filters.conta && !accounts.data.some((account) => account.id === filters.conta)) {
    return { kind: "error", message: "A conta selecionada não está disponível." } as const;
  }

  const page = filters.pagina ? Number(filters.pagina) : 1;
  let query = supabase.from("transaction_history")
    .select("id, account_id, created_by, scope, description, amount, type, occurred_date")
    .eq("household_id", householdId)
    .order("occurred_at", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (filters.conta) query = query.eq("account_id", filters.conta);
  if (filters.inicio) query = query.gte("occurred_at", `${filters.inicio}T00:00:00.000Z`);
  if (filters.fim) query = query.lt("occurred_at", nextUtcDay(filters.fim));
  const result = await query.range((page - 1) * pageSize, page * pageSize);
  const transactions = z.array(transactionRecord).safeParse(result.data);
  if (result.error || !transactions.success) {
    if (result.error) console.error("Falha ao carregar lançamentos:", result.error.code);
    else console.error("Resposta inválida ao carregar lançamentos.");
    return { kind: "error", message: "Não foi possível carregar o histórico." } as const;
  }
  return {
    kind: "ok",
    accounts: accounts.data,
    userId: user.id,
    transactions: transactions.data.slice(0, pageSize),
    hasNext: transactions.data.length > pageSize,
    page,
  } as const;
}
