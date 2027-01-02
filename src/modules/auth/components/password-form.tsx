"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { createClient } from "@/lib/supabase/client";
import { passwordSchema } from "../schemas";

export function PasswordForm({ invitationId }: { invitationId?: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{
    password: string;
    confirmation: string;
  }>({ resolver: zodResolver(passwordSchema) });

  async function submit(values: { password: string; confirmation: string }) {
    setMessage("");
    try {
      const { error } = await createClient().auth.updateUser({ password: values.password });
      if (error) {
        setMessage("Não foi possível definir a senha. Solicite um novo link e tente novamente.");
        return;
      }
      router.replace(invitationId ? `/ambiente?convite=${encodeURIComponent(invitationId)}` : "/ambiente");
      router.refresh();
    } catch (error) {
      console.error("Erro ao atualizar a senha.", error instanceof Error ? error.name : "Erro desconhecido");
      setMessage("Não foi possível conectar ao serviço de autenticação.");
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <label className="block space-y-1">
        <span>Nova senha</span>
        <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" type="password" autoComplete="new-password" {...register("password")} />
        {errors.password && <span role="alert" className="text-sm text-destructive">{errors.password.message}</span>}
      </label>
      <label className="block space-y-1">
        <span>Confirme a senha</span>
        <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" type="password" autoComplete="new-password" {...register("confirmation")} />
        {errors.confirmation && <span role="alert" className="text-sm text-destructive">{errors.confirmation.message}</span>}
      </label>
      {message && <p role="alert" className="text-sm">{message}</p>}
      <button disabled={isSubmitting} className="w-full rounded-lg bg-primary p-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">
        {isSubmitting ? "Salvando..." : "Salvar senha"}
      </button>
    </form>
  );
}
