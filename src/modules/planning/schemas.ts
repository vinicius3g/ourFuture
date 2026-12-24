import { z } from "zod";
import { amountSchema, dateSchema, scopeSchema } from "@/modules/finance/schemas";

export const purchaseStatusSchema = z.enum(["planned", "research", "purchased"]);
const optionalMoney = z.union([
  z.literal(""),
  z.string().trim().regex(/^\d{1,12}(?:[.,]\d{1,2})?$/, "Informe um valor válido com até duas casas decimais."),
]);
const optionalDate = z.union([z.literal(""), dateSchema]);
const justification = z.string().trim().max(1000, "Use até 1000 caracteres.");

export const purchaseSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(200, "Use até 200 caracteres."),
  category: z.string().trim().max(100, "Use até 100 caracteres."),
  room: z.string().trim().max(100, "Use até 100 caracteres."),
  projectId: z.union([z.literal(""), z.uuid("Selecione um projeto válido.")]),
  estimatedPrice: optionalMoney,
  actualPrice: optionalMoney,
  status: purchaseStatusSchema,
});

export const goalSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(100, "Use até 100 caracteres."),
  description: z.string().trim().max(2000, "Use até 2000 caracteres."),
  scope: scopeSchema,
  targetAmount: amountSchema,
  targetDate: optionalDate,
  justification,
});

export const contributionSchema = z.object({
  amount: amountSchema,
  justification,
});

export function formatProgress(current: string, target: string) {
  const cents = (value: string) => {
    const [whole, fraction = ""] = value.split(".");
    return BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
  };
  const hundredths = cents(current) * BigInt(10000) / cents(target);
  return `${hundredths / BigInt(100)},${String(hundredths % BigInt(100)).padStart(2, "0")}%`;
}
