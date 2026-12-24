import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { createAccount, deleteTransaction, saveTransaction } from "../src/modules/finance/actions";
import { loadFinance, parseFilters } from "../src/modules/finance/service";

const userId = "10000000-0000-4000-8000-000000000001";
const householdId = "20000000-0000-4000-8000-000000000001";
const accountId = "30000000-0000-4000-8000-000000000001";
const transactionId = "40000000-0000-4000-8000-000000000001";
const form = { accountId, description: "Teste", amount: "999999999999,99", type: "expense" as const, date: "2024-02-29" };

function query(result: { data: unknown; error: unknown }) {
  const resolved = Promise.resolve(result);
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lt: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue(result),
    range: vi.fn().mockResolvedValue(result),
    insert: vi.fn().mockResolvedValue(result),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    then: resolved.then.bind(resolved),
  };
}

function useClient(queries: Record<string, ReturnType<typeof query>>, authenticated = true) {
  const from = vi.fn((name: string) => queries[name]);
  mocks.createClient.mockResolvedValue({
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: authenticated ? { id: userId } : null }, error: null }) },
    from,
  });
  return from;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("operações financeiras", () => {
  it("não grava sem sessão nem com conta indisponível", async () => {
    const from = useClient({}, false);
    expect((await saveTransaction(form)).ok).toBe(false);
    expect(from).not.toHaveBeenCalled();

    const account = query({ data: null, error: null });
    const restrictedFrom = useClient({ financial_accounts: account });
    expect((await saveTransaction(form)).ok).toBe(false);
    expect(restrictedFrom).not.toHaveBeenCalledWith("transactions");
  });

  it("deriva identidade e escopo da sessão e da conta, ignorando campos falsificados", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const accounts = query({ data: null, error: null });
    useClient({ household_members: membership, financial_accounts: accounts });
    const suppliedAccount = { name: " Conta ", scope: "personal" as const, owner_id: "falso" };
    expect((await createAccount(suppliedAccount)).ok).toBe(true);
    expect(accounts.insert).toHaveBeenCalledWith({ household_id: householdId, owner_id: userId, name: "Conta", scope: "personal" });

    const account = query({ data: { id: accountId, household_id: householdId, owner_id: null, scope: "shared" }, error: null });
    const transactions = query({ data: null, error: null });
    useClient({ financial_accounts: account, transactions });
    const suppliedTransaction = { ...form, owner_id: userId, scope: "personal" };
    expect((await saveTransaction(suppliedTransaction)).ok).toBe(true);
    expect(transactions.insert).toHaveBeenCalledWith({
      account_id: accountId, household_id: householdId, owner_id: null, scope: "shared",
      description: "Teste", amount: "999999999999.99", type: "expense", occurred_at: "2024-02-29T00:00:00.000Z",
    });
  });

  it("não informa sucesso ao editar ou excluir registro invisível", async () => {
    const account = query({ data: { id: accountId, household_id: householdId, owner_id: userId, scope: "personal" }, error: null });
    const transactions = query({ data: null, error: null });
    useClient({ financial_accounts: account, transactions });
    expect((await saveTransaction(form, transactionId)).ok).toBe(false);
    expect((await deleteTransaction(transactionId)).ok).toBe(false);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("histórico financeiro", () => {
  it("rejeita filtros inválidos e intervalos invertidos", () => {
    expect(parseFilters({ inicio: "2024-03-01", fim: "2024-02-29" }).success).toBe(false);
    expect(parseFilters({ pagina: "0" }).success).toBe(false);
    expect(parseFilters({ conta: ["outra", "conta"] }).success).toBe(false);
  });

  it("aplica filtros UTC e busca um registro extra para paginação", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const accounts = query({ data: [{ id: accountId, name: "Conta", scope: "shared" }], error: null });
    const records = Array.from({ length: 26 }, (_, index) => ({
      id: `40000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      account_id: accountId, created_by: userId, scope: "shared", description: "Teste", amount: "10.01", type: "income", occurred_date: "2024-02-29",
    }));
    const history = query({ data: records, error: null });
    useClient({ household_members: membership, financial_accounts: accounts, transaction_history: history });
    const result = await loadFinance({ inicio: "2024-02-01", fim: "2024-02-29", conta: accountId, pagina: "2" });
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") throw new Error("Histórico indisponível no teste");
    expect(result.transactions).toHaveLength(25);
    expect(result.hasNext).toBe(true);
    expect(result.page).toBe(2);
    expect(result.userId).toBe(userId);
    expect(history.eq).toHaveBeenCalledWith("household_id", householdId);
    expect(history.eq).toHaveBeenCalledWith("account_id", accountId);
    expect(history.gte).toHaveBeenCalledWith("occurred_at", "2024-02-01T00:00:00.000Z");
    expect(history.lt).toHaveBeenCalledWith("occurred_at", "2024-03-01T00:00:00.000Z");
    expect(history.range).toHaveBeenCalledWith(25, 50);
  });

  it("não consulta histórico de conta invisível", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const accounts = query({ data: [], error: null });
    const from = useClient({ household_members: membership, financial_accounts: accounts });
    expect((await loadFinance({ conta: accountId })).kind).toBe("error");
    expect(from).not.toHaveBeenCalledWith("transaction_history");
  });
});
