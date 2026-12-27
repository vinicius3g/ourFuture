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
        <input className="w-full rounded border p-2" type="email" autoComplete="email" {...register("email")} />
        {errors.email && <span role="alert" className="text-sm text-red-700">{errors.email.message}</span>}
      </label>
      {mode === "login" && (
        <label className="block space-y-1">
          <span>Senha</span>
          <input className="w-full rounded border p-2" type="password" autoComplete="current-password" {...register("password")} />
          {errors.password && <span role="alert" className="text-sm text-red-700">{errors.password.message}</span>}
        </label>
      )}
      {message && <p role="status" className="text-sm">{message}</p>}
      <button disabled={isSubmitting} className="w-full rounded bg-emerald-800 p-2 text-white disabled:opacity-50">
        {isSubmitting ? "Aguarde..." : mode === "login" ? "Entrar" : "Enviar instruções"}
      </button>
      <Link className="block text-sm text-emerald-800 underline" href={mode === "login" ? "/recuperar-senha" : "/login"}>
        {mode === "login" ? "Esqueci minha senha" : "Voltar para o login"}
      </Link>
    </form>
  );
}
