"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { createClient, createEmailClient } from "@/lib/supabase/client";
import { authFormSchema } from "../schemas";

type Props = { mode: "login" | "recovery" };

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string; password: string }>({
    resolver: zodResolver(authFormSchema(mode)),
    defaultValues: { email: "", password: "" },
  });

  async function submit(values: { email: string; password: string }) {
    setMessage("");
    try {
      if (mode === "login") {
        const { error } = await createClient().auth.signInWithPassword(values);
        if (error) {
          setMessage("Não foi possível entrar. Verifique suas credenciais e tente novamente.");
          return;
        }
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      const { error } = await createEmailClient().auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/auth/retorno`,
      });
      setMessage(
        error
          ? "Não foi possível solicitar a recuperação. Tente novamente."
          : "Se o e-mail estiver cadastrado, você receberá instruções para recuperar o acesso.",
      );
    } catch (error) {
      console.error("Erro ao acessar o serviço de autenticação.", error instanceof Error ? error.name : "Erro desconhecido");
      setMessage("Não foi possível conectar ao serviço de autenticação.");
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <label className="block space-y-1">
        <span>E-mail</span>
        <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" type="email" autoComplete="email" {...register("email")} />
        {errors.email && <span role="alert" className="text-sm text-destructive">{errors.email.message}</span>}
      </label>
      {mode === "login" && (
        <label className="block space-y-1">
          <span>Senha</span>
          <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" type="password" autoComplete="current-password" {...register("password")} />
          {errors.password && <span role="alert" className="text-sm text-destructive">{errors.password.message}</span>}
        </label>
      )}
      {message && <p role="status" className="text-sm">{message}</p>}
      <button disabled={isSubmitting} className="w-full rounded-lg bg-primary p-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">
        {isSubmitting ? "Aguarde..." : mode === "login" ? "Entrar" : "Enviar instruções"}
      </button>
      <Link className="block text-sm text-primary underline" href={mode === "login" ? "/recuperar-senha" : "/login"}>
        {mode === "login" ? "Esqueci minha senha" : "Voltar para o login"}
      </Link>
    </form>
  );
}
