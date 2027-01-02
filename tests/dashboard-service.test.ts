import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));

import { loadDashboard } from "../src/modules/dashboard/service";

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
  it("resume receitas, despesas e indicadores visiveis do ambiente", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const rpc = vi.fn().mockReturnValue({
      single: vi.fn().mockResolvedValue({
        data: { income: "100000000000001.01", expenses: "25.50", balance: "99999999999975.51" },
        error: null,
      }),
    });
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
      rpc,
      from: vi.fn((name: string) => ({
        household_members: membership,
        project_list: projects,
        tasks,
        purchase_list: purchases,
        goal_list: goals,
      })[name]),
    });

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-31T23:59:59Z"));
    try {
      const result = await loadDashboard();
      expect(result.kind).toBe("ok");
      if (result.kind !== "ok") throw new Error("Dashboard indisponivel");
      expect(result.summary.income).toBe("100000000000001.01");
      expect(result.summary.expenses).toBe("25.50");
      expect(result.summary.balance).toBe("99999999999975.51");
      expect(result.summary.activeProjects).toHaveLength(1);
      expect(result.summary.pendingTasks).toHaveLength(1);
      expect(result.summary.plannedPurchases).toHaveLength(1);
      expect(result.summary.goals).toHaveLength(1);
      expect(rpc).toHaveBeenCalledWith("dashboard_financial_summary", {
        p_household_id: householdId,
        p_start: "2026-12-01T00:00:00.000Z",
        p_end: "2027-01-01T00:00:00.000Z",
      });
    } finally { vi.useRealTimers(); }
  });

  it("bloqueia resposta sem sessao", async () => {
    mocks.createClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) },
      from: vi.fn(),
    });
    expect((await loadDashboard()).kind).toBe("unauthenticated");
  });

  it("informa erro quando o resumo financeiro não está disponível", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const empty = query({ data: [], error: null });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: userId } }, error: null }) },
      from: vi.fn((name: string) => name === "household_members" ? membership : empty),
      rpc: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: null, error: { code: "PGRST202" } }) }),
    });
    const logger = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const result = await loadDashboard();
      expect(result.kind).toBe("error");
      if (result.kind === "error") expect(result.message).toContain("configuração do banco");
    } finally { logger.mockRestore(); }
  });

  it("rejeita meta inválida antes de calcular o progresso", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const empty = query({ data: [], error: null });
    const goals = query({ data: [{
      id: "60000000-0000-4000-8000-000000000001", name: "Reserva", scope: "shared",
      target_amount: "0.00", current_amount: "0.00",
    }], error: null });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: userId } }, error: null }) },
      from: vi.fn((name: string) => name === "household_members" ? membership : name === "goal_list" ? goals : empty),
      rpc: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({
        data: { income: "0.00", expenses: "0.00", balance: "0.00" }, error: null,
      }) }),
    });
    const logger = vi.spyOn(console, "error").mockImplementation(() => {});
    try { expect((await loadDashboard()).kind).toBe("error"); }
    finally { logger.mockRestore(); }
  });
});
