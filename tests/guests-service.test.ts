import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ createClient: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { addGuest, deleteGuest } from "../src/modules/guests/actions";
import { countPeople, guestSchema } from "../src/modules/guests/schemas";
import { loadGuests } from "../src/modules/guests/service";

const userId = "10000000-0000-4000-8000-000000000001";
const householdId = "20000000-0000-4000-8000-000000000001";
const guestId = "30000000-0000-4000-8000-000000000001";
const guest = { name: " Ana ", side: "bride" as const, companions: "2" };

function query(result: { data: unknown; error: { code: string } | null; count?: number | null }) {
  return {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(), delete: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue(result), range: vi.fn().mockResolvedValue(result),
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
const membership = () => query({ data: { household_id: householdId }, error: null });
beforeEach(() => vi.clearAllMocks());

describe("lista de convidados", () => {
  it("valida nome, lado e acompanhantes e soma as pessoas", () => {
    expect(guestSchema.safeParse(guest).success).toBe(true);
    expect(guestSchema.safeParse({ ...guest, name: "  " }).success).toBe(false);
    expect(guestSchema.safeParse({ ...guest, side: "outro" }).success).toBe(false);
    for (const companions of ["-1", "21", "1.5", ""]) expect(guestSchema.safeParse({ ...guest, companions }).success).toBe(false);
    expect(guestSchema.safeParse({ ...guest, companions: "20" }).success).toBe(true);
    expect(countPeople([{ companions: 2 }, { companions: 0 }])).toBe(4);
  });

  it("adiciona no ambiente da sessão, ignorando dados falsificados", async () => {
    const guests = query({ data: { id: guestId }, error: null });
    useClient({ household_members: membership(), wedding_guests: guests });
    expect((await addGuest({ ...guest, household_id: "outro" } as typeof guest)).ok).toBe(true);
    expect(guests.insert).toHaveBeenCalledWith({ household_id: householdId, name: "Ana", side: "bride", companions: 2 });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/convidados");
  });

  it("não grava sem sessão nem informa sucesso ao excluir convidado invisível", async () => {
    const from = useClient({}, false);
    expect((await addGuest(guest)).ok).toBe(false);
    expect(from).not.toHaveBeenCalled();

    useClient({ household_members: membership(), wedding_guests: query({ data: null, error: null }) });
    expect((await deleteGuest(guestId)).ok).toBe(false);
    expect((await deleteGuest("invalido")).ok).toBe(false);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("informa erro em vez de omitir convidados além do limite", async () => {
    const rows = [{ id: guestId, name: "Ana", side: "bride", companions: 2 }];
    useClient({ household_members: membership(), wedding_guests: query({ data: rows, error: null, count: 1001 }) });
    const logger = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect((await loadGuests()).kind).toBe("error");
    } finally { logger.mockRestore(); }
    const guests = query({ data: rows, error: null, count: 1 });
    useClient({ household_members: membership(), wedding_guests: guests });
    expect(await loadGuests()).toEqual({ kind: "ok", guests: rows });
    expect(guests.eq).toHaveBeenCalledWith("household_id", householdId);
  });
});
