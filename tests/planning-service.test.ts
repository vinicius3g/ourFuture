import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ createClient: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { addContribution, deleteGoal, saveGoal, savePurchase } from "../src/modules/planning/actions";
import { contributionSchema, formatProgress, goalSchema, purchaseSchema } from "../src/modules/planning/schemas";
import { loadGoal } from "../src/modules/planning/service";

const userId = "10000000-0000-4000-8000-000000000001";
const householdId = "20000000-0000-4000-8000-000000000001";
const goalId = "30000000-0000-4000-8000-000000000001";
const purchaseId = "40000000-0000-4000-8000-000000000001";
const goal = { name: " Reserva ", description: "", scope: "personal" as const, targetAmount: "999999999999,99", targetDate: "", justification: "" };
const purchase = { name: " Mesa ", category: "Móveis", room: "", projectId: "", estimatedPrice: "0", actualPrice: "", status: "planned" as const };

function query(result: { data: unknown; error: { code: string; message?: string } | null }) {
  return {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(), update: vi.fn().mockReturnThis(), delete: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue(result), range: vi.fn().mockResolvedValue(result),
  };
}
function useClient(queries: Record<string, ReturnType<typeof query>>, authenticated = true) {
  const from = vi.fn((name: string) => queries[name]);
  const rpc = vi.fn();
  mocks.createClient.mockResolvedValue({
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: authenticated ? { id: userId } : null }, error: null }) },
    from, rpc,
  });
  return { from, rpc };
}
beforeEach(() => vi.clearAllMocks());

describe("regras de compras e metas", () => {
  it("valida valores, datas e progresso sem perder precisão", () => {
    expect(goalSchema.safeParse(goal).success).toBe(true);
    expect(goalSchema.safeParse({ ...goal, targetAmount: "0" }).success).toBe(false);
    expect(goalSchema.safeParse({ ...goal, targetDate: "2023-02-29" }).success).toBe(false);
    expect(contributionSchema.safeParse({ amount: "-1", justification: "" }).success).toBe(false);
    expect(purchaseSchema.safeParse({ ...purchase, estimatedPrice: "NaN" }).success).toBe(false);
    expect(purchaseSchema.safeParse(purchase).success).toBe(true);
    expect(formatProgress("0.01", "3.00")).toBe("0,33%");
    expect(formatProgress("11.01", "10.00")).toBe("110,10%");
    expect(formatProgress("999999999999.99", "0.01")).toBe("9999999999999900,00%");
  });

  it("deriva o ambiente e titular da sessão, ignorando dados falsificados", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const goals = query({ data: { id: goalId }, error: null });
    const purchases = query({ data: { id: purchaseId }, error: null });
    useClient({ household_members: membership, savings_goals: goals, purchases });
    const fakeGoal = { ...goal, household_id: "outro", owner_id: "outro", created_by: "outro" };
    expect((await saveGoal(fakeGoal)).ok).toBe(true);
    expect(goals.insert).toHaveBeenCalledWith({
      household_id: householdId, owner_id: userId, scope: "personal", name: "Reserva", description: "",
      target_amount: "999999999999.99", target_date: null,
    });
    const fakePurchase = { ...purchase, household_id: "outro" };
    expect((await savePurchase(fakePurchase)).ok).toBe(true);
    expect(purchases.insert).toHaveBeenCalledWith({
      household_id: householdId, name: "Mesa", category: "Móveis", room: "", project_id: null,
      estimated_price: "0.00", actual_price: null, status: "planned",
    });
  });

  it("não grava sem sessão e informa quando falta justificativa", async () => {
    const missing = useClient({}, false);
    expect((await addContribution(goalId, { amount: "1", justification: "" })).ok).toBe(false);
    expect(missing.from).not.toHaveBeenCalled();

    const membership = query({ data: { household_id: householdId }, error: null });
    const client = useClient({ household_members: membership });
    client.rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "JUSTIFICATIVA_OBRIGATORIA" } });
    const logger = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect((await addContribution(goalId, { amount: "1,23", justification: "" })).message).toContain("justificativa");
      expect(client.rpc).toHaveBeenCalledWith("add_goal_contribution", { p_goal_id: goalId, p_amount: "1.23", p_justification: null });
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    } finally { logger.mockRestore(); }
  });

  it("não informa sucesso ao excluir uma meta invisível", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const goals = query({ data: null, error: null });
    useClient({ household_members: membership, savings_goals: goals });
    expect((await deleteGoal(goalId)).ok).toBe(false);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("encaminha alteração do objetivo e justificativa à operação transacional", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const client = useClient({ household_members: membership });
    client.rpc.mockResolvedValue({ data: goalId, error: null });
    expect((await saveGoal({ ...goal, targetAmount: "9,99", justification: "Replanejamento", scope: "shared" }, goalId)).ok).toBe(true);
    expect(client.rpc).toHaveBeenCalledWith("update_savings_goal", {
      p_goal_id: goalId, p_name: "Reserva", p_description: "", p_target_amount: "9.99",
      p_target_date: null, p_justification: "Replanejamento",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/metas/${goalId}`);
  });

  it("carrega histórico paginado apenas da meta e ambiente solicitados", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const goals = query({ data: {
      id: goalId, created_by: userId, scope: "personal", name: "Reserva", description: "",
      target_amount: "10.00", current_amount: "0.00", target_date: null, over_target_reason: null,
    }, error: null });
    const entries = Array.from({ length: 26 }, (_, index) => ({
      id: `50000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      created_by: userId, amount: "0.01", justification: null, created_at: "2026-12-24T00:00:00Z",
    }));
    const history = query({ data: entries, error: null });
    useClient({ household_members: membership, goal_list: goals, goal_contribution_list: history });
    const result = await loadGoal(goalId, 2);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") throw new Error("Meta indisponível no teste");
    expect(result.history).toHaveLength(25);
    expect(result.hasNext).toBe(true);
    expect(history.eq).toHaveBeenCalledWith("household_id", householdId);
    expect(history.eq).toHaveBeenCalledWith("goal_id", goalId);
    expect(history.range).toHaveBeenCalledWith(25, 50);
  });
});
