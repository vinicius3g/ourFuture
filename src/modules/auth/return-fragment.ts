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
