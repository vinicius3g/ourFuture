"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { emailSchema } from "@/modules/auth/schemas";
import { acceptInvitation, createHousehold, invitePartner } from "../actions";

const nameSchema = z.object({ name: z.string().trim().min(1, "Informe um nome.").max(100) });
const inviteSchema = z.object({ email: emailSchema });
const buttonClass = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50";

export function HouseholdSetup() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ name: string }>({
    resolver: zodResolver(nameSchema),
  });
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async ({ name }) => {
      setMessage("");
      try {
        const result = await createHousehold(name);
        setMessage(result.message);
        if (result.ok) router.refresh();
      } catch {
        setMessage("Não foi possível conectar ao servidor.");
      }
    })}>
      <label className="block space-y-1">
        <span>Nome do ambiente</span>
        <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" {...register("name")} />
        {errors.name && <span role="alert" className="text-sm text-destructive">{errors.name.message}</span>}
      </label>
      {message && <p role="status">{message}</p>}
      <button className={buttonClass} disabled={isSubmitting}>{isSubmitting ? "Criando..." : "Criar ambiente"}</button>
    </form>
  );
}

export function HouseholdInvite() {
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<{ email: string }>({
    resolver: zodResolver(inviteSchema),
  });
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async ({ email }) => {
      setMessage("");
      try {
        const result = await invitePartner(email);
        setMessage(result.message);
        if (result.ok) reset();
      } catch {
        setMessage("Não foi possível conectar ao servidor.");
      }
    })}>
      <label className="block space-y-1">
        <span>E-mail do parceiro ou parceira</span>
        <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" type="email" autoComplete="email" {...register("email")} />
        {errors.email && <span role="alert" className="text-sm text-destructive">{errors.email.message}</span>}
      </label>
      {message && <p role="status">{message}</p>}
      <button className={buttonClass} disabled={isSubmitting}>{isSubmitting ? "Enviando..." : "Enviar convite"}</button>
    </form>
  );
}

export function AcceptInvitation({ invitationId }: { invitationId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <section className="space-y-3">
      <p>Você recebeu um convite para entrar em um ambiente compartilhado.</p>
      {message && <p role="status">{message}</p>}
      <button className={buttonClass} disabled={pending} onClick={async () => {
        setPending(true);
        try {
          const result = await acceptInvitation(invitationId);
          setMessage(result.message);
          if (result.ok) {
            router.replace("/ambiente");
            router.refresh();
          }
        } catch {
          setMessage("Não foi possível conectar ao servidor.");
        } finally {
          setPending(false);
        }
      }}>{pending ? "Aceitando..." : "Aceitar convite"}</button>
    </section>
  );
}

export function SignOut() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <div>
      <button className="underline" disabled={pending} onClick={async () => {
        setPending(true);
        try {
          const { error } = await createClient().auth.signOut();
          if (error) {
            setMessage("Não foi possível sair. Tente novamente.");
            return;
          }
          router.replace("/login");
          router.refresh();
        } catch {
          setMessage("Não foi possível conectar ao serviço de autenticação.");
        } finally {
          setPending(false);
        }
      }}>Sair</button>
      {message && <p role="alert">{message}</p>}
    </div>
  );
}
