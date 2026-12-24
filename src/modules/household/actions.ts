"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { emailSchema } from "@/modules/auth/schemas";

type Result = { ok: boolean; message: string };

async function authenticatedClient() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  return supabase;
}

export async function createHousehold(name: string): Promise<Result> {
  const parsed = z.string().trim().min(1).max(100).safeParse(name);
  if (!parsed.success) return { ok: false, message: "Informe um nome com até 100 caracteres." };
  const supabase = await authenticatedClient();
  if (!supabase) return { ok: false, message: "Entre novamente para continuar." };
  const { error } = await supabase.rpc("create_household", { household_name: parsed.data });
  if (error) {
    console.error("Falha ao criar ambiente:", error.code);
    return { ok: false, message: "Não foi possível criar o ambiente. Verifique se você já pertence a um." };
  }
  revalidatePath("/ambiente");
  return { ok: true, message: "Ambiente criado." };
}

export async function acceptInvitation(invitationId: string): Promise<Result> {
  if (!z.uuid().safeParse(invitationId).success) return { ok: false, message: "Convite inválido." };
  const supabase = await authenticatedClient();
  if (!supabase) return { ok: false, message: "Entre novamente para continuar." };
  const { error } = await supabase.rpc("accept_household_invitation", { invitation_id: invitationId });
  if (error) {
    console.error("Falha ao aceitar convite:", error.code);
    return { ok: false, message: "Convite inválido, expirado, associado a outro e-mail ou usuário já vinculado a um ambiente." };
  }
  revalidatePath("/ambiente");
  return { ok: true, message: "Convite aceito." };
}

export async function invitePartner(email: string): Promise<Result> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { ok: false, message: "Informe um e-mail válido." };

  const supabase = await authenticatedClient();
  if (!supabase) return { ok: false, message: "Entre novamente para continuar." };

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!url || !publicKey || !serviceKey || serviceKey === publicKey || !siteUrl) {
    return { ok: false, message: "O envio de convites ainda não foi configurado no servidor." };
  }
  let site: URL;
  try {
    site = new URL(siteUrl);
  } catch {
    return { ok: false, message: "A URL pública da aplicação é inválida." };
  }
  if (
    site.username || site.password || site.pathname !== "/" || site.search || site.hash ||
    (site.protocol !== "https:" && !(site.protocol === "http:" && site.hostname === "localhost"))
  ) {
    return { ok: false, message: "Configure uma URL pública HTTPS válida para a aplicação." };
  }

  const { data, error: reserveError } = await supabase.rpc("reserve_household_invitation", {
    invitee_email: parsed.data,
  });
  if (reserveError) {
    console.error("Falha ao reservar convite:", reserveError.code);
    return { ok: false, message: "Não foi possível criar o convite. Confira o limite de membros e aguarde antes de tentar novamente." };
  }
  const invitation = z.uuid().safeParse(data);
  if (!invitation.success) {
    console.error("O banco retornou um identificador de convite inválido.");
    return { ok: false, message: "Não foi possível criar o convite." };
  }

  const redirectTo = new URL(`/auth/retorno/${invitation.data}`, site).toString();
  const admin = createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  let sendError: { code?: string } | null = null;
  try {
    const result = await admin.auth.admin.inviteUserByEmail(parsed.data, { redirectTo });
    sendError = result.error;
    if (sendError?.code === "email_exists" || sendError?.code === "user_already_exists") {
      const publicClient = createSupabaseClient(url, publicKey, {
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      });
      const existing = await publicClient.auth.signInWithOtp({
        email: parsed.data,
        options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
      });
      sendError = existing.error;
    }
  } catch (error) {
    console.error("Falha de comunicação ao enviar convite.", error instanceof Error ? error.name : "Erro desconhecido");
    sendError = { code: "network_error" };
  }
  if (sendError) {
    console.error("Falha ao enviar convite:", sendError.code ?? "erro desconhecido");
    const { error: cancelError } = await supabase.rpc("cancel_household_invitation", {
      invitation_id: invitation.data,
    });
    if (cancelError) {
      console.error("Falha ao cancelar convite não enviado:", cancelError.code);
      return { ok: false, message: "O envio falhou e não foi possível cancelar a reserva do convite. Tente novamente mais tarde." };
    }
    if (sendError.code === "over_email_send_rate_limit" || sendError.code === "over_request_rate_limit") {
      return { ok: false, message: "O Supabase atingiu o limite de envio de e-mails. Aguarde antes de tentar novamente." };
    }
    if (sendError.code === "email_address_not_authorized") {
      return { ok: false, message: "O serviço de e-mail padrão do Supabase não autoriza esse destinatário. Configure um SMTP próprio ou use um endereço já autorizado." };
    }
    return { ok: false, message: "Não foi possível enviar o convite. Tente novamente mais tarde." };
  }
  return { ok: true, message: "Convite enviado por e-mail." };
}
