import { beforeEach, describe, expect, it, vi } from "vitest";
import { authFormSchema, passwordSchema } from "../src/modules/auth/schemas";
import { describeAuthFragmentFailure, parseAuthFragment } from "../src/modules/auth/return-fragment";

const { verifyOtp } = vi.hoisted(() => ({ verifyOtp: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { verifyOtp } }),
}));

import { confirmEmail, showConfirmation } from "../src/lib/auth/confirm";

const token = "a".repeat(64);
const inviteId = "10000000-0000-4000-8000-000000000001";

describe("confirmação de e-mail", () => {
  beforeEach(() => {
    verifyOtp.mockReset();
    verifyOtp.mockResolvedValue({ error: null });
  });

  it("não consome o token ao abrir o link e solicita confirmação explícita", async () => {
    const response = showConfirmation(
      new Request(`https://app.example.test/auth/confirm/${inviteId}?token_hash=${token}&type=invite`),
      inviteId,
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('method="post"');
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("aceita o convite somente após POST da mesma origem", async () => {
    const body = new URLSearchParams({ token_hash: token, type: "invite" });
    const request = new Request(`https://app.example.test/auth/confirm/${inviteId}`, {
      method: "POST",
      headers: { origin: "https://app.example.test" },
      body,
    });
    const response = await confirmEmail(request, inviteId);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`/definir-senha?convite=${inviteId}`);
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: token, type: "invite" });
  });

  it("rejeita origem, token e tipo inválidos sem verificar a conta", async () => {
    const request = new Request("https://app.example.test/auth/confirm", {
      method: "POST",
      headers: { origin: "https://attacker.example.test" },
      body: new URLSearchParams({ token_hash: token, type: "recovery" }),
    });
    expect((await confirmEmail(request)).headers.get("location")).toBe("/auth/erro");
    const malformed = new Request("https://app.example.test/auth/confirm?token_hash=%22%3E&type=invite");
    expect(showConfirmation(malformed).headers.get("location")).toBe("/auth/erro");
    const wrongType = new Request(`https://app.example.test/auth/confirm?token_hash=${token}&type=magiclink`);
    expect(showConfirmation(wrongType).headers.get("location")).toBe("/auth/erro");
    expect(verifyOtp).not.toHaveBeenCalled();
  });
});

describe("validação de credenciais", () => {
  it("exige senha no login e confirma a nova senha", () => {
    expect(authFormSchema("login").safeParse({ email: "pessoa@example.test", password: "" }).success).toBe(false);
    expect(authFormSchema("recovery").safeParse({ email: "pessoa@example.test", password: "" }).success).toBe(true);
    expect(passwordSchema.safeParse({ password: "12345678", confirmation: "outra" }).success).toBe(false);
  });
});

describe("retorno dos e-mails padrão", () => {
  it("aceita o convite vinculado e a recuperação sem convite", () => {
    const fragment = "#access_token=access&refresh_token=refresh&type=invite";
    expect(parseAuthFragment(fragment, inviteId)).toEqual({
      accessToken: "access",
      refreshToken: "refresh",
      type: "invite",
    });
    expect(parseAuthFragment("#access_token=a&refresh_token=b&type=recovery")?.type).toBe("recovery");
  });

  it("rejeita dados incompletos e combinações inconsistentes", () => {
    expect(parseAuthFragment("#access_token=a&type=invite")).toBeNull();
    expect(parseAuthFragment("#access_token=a&refresh_token=b&type=magiclink")).toBeNull();
    expect(parseAuthFragment("#access_token=a&refresh_token=b&type=recovery", inviteId)).toBeNull();
    expect(parseAuthFragment("#access_token=a&refresh_token=b&type=invite", "invalido")).toBeNull();
  });

  it("explica a causa quando o link não pode ser usado", () => {
    expect(describeAuthFragmentFailure("#error=access_denied&error_code=otp_expired", inviteId)).toContain("já foi usado ou expirou");
    expect(describeAuthFragmentFailure("#error=server_error")).toContain("recusou");
    expect(describeAuthFragmentFailure("", inviteId)).toContain("Nenhum dado de acesso");
    expect(describeAuthFragmentFailure("#access_token=a&refresh_token=b&type=magiclink")).toContain("identificação do convite");
  });
});
