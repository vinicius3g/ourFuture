import "server-only";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { dateSchema, scopeSchema } from "@/modules/finance/schemas";
import { projectStatusSchema, taskStatusSchema } from "@/modules/projects/schemas";
import { purchaseStatusSchema } from "@/modules/planning/schemas";

const decimal = z.string().regex(/^\d{1,12}\.\d{2}$/);
const financialSummaryRecord = z.object({
  income: z.string().regex(/^\d+\.\d{2}$/),
  expenses: z.string().regex(/^\d+\.\d{2}$/),
  balance: z.string().regex(/^-?\d+\.\d{2}$/),
});
const goalRecord = z.object({
  id: z.uuid(),
  name: z.string(),
  scope: scopeSchema,
  target_amount: decimal.refine((value) => /[1-9]/.test(value)),
  current_amount: decimal,
});
const projectRecord = z.object({
  id: z.uuid(),
  name: z.string(),
  status: projectStatusSchema,
});
const taskRecord = z.object({
  id: z.uuid(),
  project_id: z.uuid(),
  title: z.string(),
  status: taskStatusSchema,
  due_date: dateSchema.nullable(),
});
const purchaseRecord = z.object({
  id: z.uuid(),
  name: z.string(),
  status: purchaseStatusSchema,
  estimated_price: decimal.nullable(),
});

export type DashboardSummary = {
  income: string;
  expenses: string;
  balance: string;
  activeProjects: z.infer<typeof projectRecord>[];
  pendingTasks: z.infer<typeof taskRecord>[];
  plannedPurchases: z.infer<typeof purchaseRecord>[];
  goals: z.infer<typeof goalRecord>[];
};

export async function loadDashboard(): Promise<
  | { kind: "unauthenticated" }
  | { kind: "no-household" }
  | { kind: "error"; message: string }
  | { kind: "ok"; householdId: string; summary: DashboardSummary }
> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { kind: "unauthenticated" };

  const membershipResult = await supabase.from("household_members")
    .select("household_id").eq("user_id", user.id).maybeSingle();
  const membership = z.object({ household_id: z.uuid() }).nullable().safeParse(membershipResult.data);
  if (membershipResult.error || !membership.success) {
    console.error("Falha ao consultar ambiente do dashboard:", membershipResult.error?.code ?? "resposta inválida");
    return { kind: "error", message: "Não foi possível carregar o ambiente." };
  }
  if (!membership.data) return { kind: "no-household" };

  const householdId = membership.data.household_id;
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();

  const [financialResult, projectsResult, tasksResult, purchasesResult, goalsResult] = await Promise.all([
    supabase.rpc("dashboard_financial_summary", {
      p_household_id: householdId, p_start: monthStart, p_end: monthEnd,
    }).single(),
    supabase.from("project_list").select("id, name, status")
      .eq("household_id", householdId).neq("status", "done")
      .order("created_at", { ascending: false }).range(0, 4),
    supabase.from("tasks").select("id, project_id, title, status, due_date")
      .eq("household_id", householdId).neq("status", "done")
      .order("due_date", { ascending: true, nullsFirst: false }).range(0, 4),
    supabase.from("purchase_list").select("id, name, status, estimated_price")
      .eq("household_id", householdId).neq("status", "purchased")
      .order("created_at", { ascending: false }).range(0, 4),
    supabase.from("goal_list").select("id, name, scope, target_amount, current_amount")
      .eq("household_id", householdId).order("created_at", { ascending: false }).range(0, 4),
  ]);

  const financial = financialSummaryRecord.safeParse(financialResult.data);
  const projects = z.array(projectRecord).safeParse(projectsResult.data);
  const tasks = z.array(taskRecord).safeParse(tasksResult.data);
  const purchases = z.array(purchaseRecord).safeParse(purchasesResult.data);
  const goals = z.array(goalRecord).safeParse(goalsResult.data);

  if (financialResult.error || projectsResult.error || tasksResult.error || purchasesResult.error || goalsResult.error ||
      !financial.success || !projects.success || !tasks.success || !purchases.success || !goals.success) {
    console.error("Falha ao carregar resumo do dashboard:", financialResult.error?.code ?? projectsResult.error?.code ??
      tasksResult.error?.code ?? purchasesResult.error?.code ?? goalsResult.error?.code ?? "resposta inválida");
    return { kind: "error", message: "Não foi possível carregar o resumo. Verifique a configuração do banco." };
  }

  return {
    kind: "ok",
    householdId,
    summary: {
      income: financial.data.income,
      expenses: financial.data.expenses,
      balance: financial.data.balance,
      activeProjects: projects.data,
      pendingTasks: tasks.data,
      plannedPurchases: purchases.data,
      goals: goals.data,
    },
  };
}
