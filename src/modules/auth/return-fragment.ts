import { z } from "zod";

export type AuthReturn = {
  accessToken: string;
  refreshToken: string;
  type: "invite" | "recovery" | "magiclink";
};

export function parseAuthFragment(hash: string, invitationId?: string): AuthReturn | null {
  const values = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const accessToken = values.get("access_token");
  const refreshToken = values.get("refresh_token");
  const type = values.get("type");
  const validInvitation = invitationId ? z.uuid().safeParse(invitationId).success : false;
  if (
    !accessToken || accessToken.length > 8192 ||
    !refreshToken || refreshToken.length > 1024 ||
    (type !== "invite" && type !== "recovery" && type !== "magiclink") ||
    (invitationId && !validInvitation) ||
    (type === "recovery" && invitationId) ||
    (type === "magiclink" && !validInvitation)
  ) return null;
  return { accessToken, refreshToken, type };
}

export function describeAuthFragmentFailure(hash: string, invitationId?: string) {
  const values = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const errorCode = values.get("error_code");
  if (errorCode === "otp_expired") {
    return "Este link já foi usado ou expirou. Links de e-mail valem uma única vez, e alguns provedores os abrem automaticamente para verificação. Peça um novo convite e abra o link mais recente.";
  }
  if (values.has("error")) return "O Supabase recusou o link. Peça um novo convite ou link de recuperação.";
  if (!values.has("access_token")) return "Nenhum dado de acesso foi recebido. Abra o link diretamente do e-mail, sem copiá-lo.";
  if (values.get("type") === "magiclink" && !invitationId) {
    return "O link chegou sem a identificação do convite. Verifique se /auth/retorno/** está entre as URLs de redirecionamento permitidas no Supabase e envie um novo convite.";
  }
  return "O link é inválido ou expirou. Solicite outro.";
}
