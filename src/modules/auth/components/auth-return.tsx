"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { describeAuthFragmentFailure, parseAuthFragment, type AuthReturn } from "../return-fragment";

export function AuthReturnRedirect() {
  useEffect(() => {
    const values = new URLSearchParams(window.location.hash.slice(1));
    if (values.has("access_token") || values.has("error")) {
      window.location.replace(`/auth/retorno${window.location.hash}`);
    }
  }, []);
  return null;
}

export function AuthReturnForm({ invitationId }: { invitationId?: string }) {
  const router = useRouter();
  const session = useRef<AuthReturn | null>(null);
  const initialized = useRef(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const hash = window.location.hash;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    session.current = parseAuthFragment(hash, invitationId);
    if (!session.current) setMessage(describeAuthFragmentFailure(hash, invitationId));
    setReady(session.current !== null);
  }, [invitationId]);

  async function confirm() {
    if (!session.current) return;
    setPending(true);
    setMessage("");
    try {
      const { data, error } = await createClient().auth.setSession({
        access_token: session.current.accessToken,
        refresh_token: session.current.refreshToken,
      });
      if (error || !data.user) {
        setMessage("Não foi possível confirmar o acesso. Solicite outro link.");
        return;
      }
      const suffix = invitationId ? `?convite=${encodeURIComponent(invitationId)}` : "";
      const destination = session.current.type === "magiclink" ? `/ambiente${suffix}` : `/definir-senha${suffix}`;
      session.current = null;
      router.replace(destination);
      router.refresh();
    } catch (error) {
      console.error("Erro ao confirmar acesso.", error instanceof Error ? error.name : "Erro desconhecido");
      setMessage("Não foi possível conectar ao serviço de autenticação.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <p>Confirme para acessar a conta vinculada ao link recebido por e-mail.</p>
      {message && <p role="alert">{message}</p>}
      {ready && (
        <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50" disabled={pending} onClick={confirm}>
          {pending ? "Confirmando..." : "Confirmar acesso"}
        </button>
      )}
      <Link href="/login" className="block text-primary underline">Voltar para o login</Link>
    </div>
  );
}
