import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
  invite: vi.fn(),
  signInWithOtp: vi.fn(),
  client: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: mocks.getUser }, rpc: mocks.rpc }),
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.client }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { invitePartner } from "../src/modules/household/actions";

const invitationId = "10000000-0000-4000-8000-000000000001";

describe("envio de convite", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://supabase.example.test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "public-key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "server-key");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://app.example.test");
    mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
    mocks.rpc.mockResolvedValue({ data: invitationId, error: null });
    mocks.invite.mockResolvedValue({ error: null });
    mocks.signInWithOtp.mockResolvedValue({ error: null });
    mocks.client.mockImplementation((_url, key) =>
      key === "server-key"
        ? { auth: { admin: { inviteUserByEmail: mocks.invite } } }
        : { auth: { signInWithOtp: mocks.signInWithOtp } },
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("não envia convite sem usuário autenticado", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect((await invitePartner("pessoa@example.test")).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.invite).not.toHaveBeenCalled();
  });

  it("não usa a chave administrativa quando a autorização no banco falha", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    expect((await invitePartner("pessoa@example.test")).ok).toBe(false);
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it("cancela a reserva quando o envio falha", async () => {
    mocks.invite.mockResolvedValue({ error: { code: "smtp_error" } });
    expect((await invitePartner("pessoa@example.test")).ok).toBe(false);
    expect(mocks.rpc).toHaveBeenCalledWith("cancel_household_invitation", {
      invitation_id: invitationId,
    });
  });

  it("informa o limite de envio e cancela a reserva", async () => {
    mocks.invite.mockResolvedValue({ error: { code: "over_email_send_rate_limit" } });
    const result = await invitePartner("pessoa@example.test");
    expect(result.ok).toBe(false);
    expect(result.message).toContain("limite de envio");
    expect(mocks.rpc).toHaveBeenCalledWith("cancel_household_invitation", {
      invitation_id: invitationId,
    });
  });

  it("avisa quando a reserva não puder ser cancelada", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: invitationId, error: null });
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "42501" } });
    mocks.invite.mockResolvedValue({ error: { code: "smtp_error" } });
    const result = await invitePartner("pessoa@example.test");
    expect(result.ok).toBe(false);
    expect(result.message).toContain("não foi possível cancelar");
  });

  it("usa magic link se o destinatário já possuir conta", async () => {
    mocks.invite.mockResolvedValue({ error: { code: "email_exists" } });
    expect((await invitePartner("pessoa@example.test")).ok).toBe(true);
    expect(mocks.signInWithOtp).toHaveBeenCalledWith({
      email: "pessoa@example.test",
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `https://app.example.test/auth/retorno/${invitationId}`,
      },
    });
  });
});
