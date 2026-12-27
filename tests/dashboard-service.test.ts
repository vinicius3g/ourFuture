import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));

import { centsToDecimal, decimalToCents, loadDashboard } from "../src/modules/dashboard/service";

const userId = "10000000-0000-4000-8000-000000000001";
const householdId = "20000000-0000-4000-8000-000000000001";

function query(result: { data: unknown; error: { code: string } | null }) {
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lt: vi.fn().mockReturnThis(),
    neq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockResolvedValue(result),
    maybeSingle: vi.fn().mockResolvedValue(result),
  };
}

beforeEach(() => vi.clearAllMocks());

describe("dashboard", () => {
  it("converte valores decimais sem ponto flutuante", () => {
    expect(decimalToCents("123.45")).toBe(12345);
    expect(centsToDecimal(12345)).toBe("123.45");
    expect(centsToDecimal(-123)).toBe("-1.23");
  });

  it("resume receitas, despesas e indicadores visiveis do ambiente", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const transactions = query({ data: [
      { amount: "100.00", type: "income", occurred_at: "2026-12-20T00:00:00Z" },
      { amount: "25.50", type: "expense", occurred_at: "2026-12-21T00:00:00Z" },
    ], error: null });
    const projects = query({ data: [
      { id: "30000000-0000-4000-8000-000000000001", name: "Casa", status: "in_progress" },
    ], error: null });
    const tasks = query({ data: [
      { id: "40000000-0000-4000-8000-000000000001", project_id: "30000000-0000-4000-8000-000000000001", title: "Orcamento", status: "todo", due_date: "2026-12-31" },
    ], error: null });
    const purchases = query({ data: [
      { id: "50000000-0000-4000-8000-000000000001", name: "Geladeira", status: "planned", estimated_price: "3000.00" },
    ], error: null });
    const goals = query({ data: [
      { id: "60000000-0000-4000-8000-000000000001", name: "Reserva", scope: "shared", target_amount: "1000.00", current_amount: "250.00" },
    ], error: null });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: userId } }, error: null }) },
      from: vi.fn((name: string) => ({
        household_members: membership,
        transaction_history: transactions,
        project_list: projects,
        tasks,
        purchase_list: purchases,
        goal_list: goals,
      })[name]),
    });

    const result = await loadDashboard();
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") throw new Error("Dashboard indisponivel");
    expect(result.summary.income).toBe("100.00");
    expect(result.summary.expenses).toBe("25.50");
    expect(result.summary.balance).toBe("74.50");
    expect(result.summary.activeProjects).toHaveLength(1);
    expect(result.summary.pendingTasks).toHaveLength(1);
    expect(result.summary.plannedPurchases).toHaveLength(1);
    expect(result.summary.goals).toHaveLength(1);
    expect(transactions.eq).toHaveBeenCalledWith("household_id", householdId);
  });

  it("bloqueia resposta sem sessao", async () => {
    mocks.createClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) },
      from: vi.fn(),
    });
    expect((await loadDashboard()).kind).toBe("unauthenticated");
  });
});
