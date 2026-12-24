import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

function isValid(type: unknown, tokenHash: unknown, invitationId?: string) {
  const validInvitation = invitationId ? z.uuid().safeParse(invitationId).success : false;
  return (
    typeof tokenHash === "string" &&
    /^[a-zA-Z0-9_-]{32,256}$/.test(tokenHash) &&
    ((type === "invite" && (!invitationId || validInvitation)) ||
      (type === "recovery" && !invitationId) ||
      (type === "magiclink" && validInvitation))
  );
}

function invalidLink() {
  return new Response(null, {
    status: 303,
    headers: { Location: "/auth/erro", "Cache-Control": "no-store" },
  });
}

export function showConfirmation(request: Request, invitationId?: string) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  if (!isValid(type, tokenHash, invitationId)) return invalidLink();
  const action = invitationId ? `/auth/confirm/${invitationId}` : "/auth/confirm";

  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Confirmar acesso</title></head>
<body><main><h1>Confirmar acesso</h1><p>Confirme para continuar no Our Future.</p>
<form method="post" action="${action}">
<input type="hidden" name="token_hash" value="${tokenHash}">
<input type="hidden" name="type" value="${type}">
<button type="submit">Confirmar acesso</button></form></main></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function confirmEmail(request: Request, invitationId?: string) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return invalidLink();
  const form = await request.formData();
  const tokenHash = form.get("token_hash");
  const type = form.get("type");
  if (
    !isValid(type, tokenHash, invitationId) ||
    typeof tokenHash !== "string" ||
    (type !== "invite" && type !== "recovery" && type !== "magiclink")
  ) return invalidLink();

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) return invalidLink();
  const suffix = invitationId ? `?convite=${invitationId}` : "";
  const destination = type === "magiclink" ? `/ambiente${suffix}` : `/definir-senha${suffix}`;
  return new Response(null, {
    status: 303,
    headers: { Location: destination, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
