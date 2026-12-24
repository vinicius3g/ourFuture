import { z } from "zod";

export const emailSchema = z.email("Informe um e-mail válido.").max(254).transform((email) => email.trim());
export const authFormSchema = (mode: "login" | "recovery") =>
  z.object({
    email: emailSchema,
    password: mode === "login" ? z.string().min(1, "Informe sua senha.") : z.string(),
  });
export const passwordSchema = z
  .object({
    password: z.string().min(8, "Use pelo menos 8 caracteres."),
    confirmation: z.string(),
  })
  .refine((value) => value.password === value.confirmation, {
    path: ["confirmation"],
    message: "As senhas não coincidem.",
  });
