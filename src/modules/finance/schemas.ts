import { z } from "zod";

export const scopeSchema = z.enum(["personal", "shared"]);
export const accountSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome da conta.").max(100, "Use até 100 caracteres."),
  scope: scopeSchema,
});

export const amountSchema = z.string().trim()
  .regex(/^\d{1,12}(?:[.,]\d{1,2})?$/, "Informe um valor com até duas casas decimais.")
  .refine((value) => /[1-9]/.test(value), "O valor deve ser maior que zero.");

export const dateSchema = z.iso.date("Informe uma data válida.")
  .refine((date) => date >= "1900-01-01" && date <= "9998-12-31", "Informe uma data entre 1900 e 9998.");

export const transactionSchema = z.object({
  accountId: z.uuid("Selecione uma conta."),
  description: z.string().trim().min(1, "Informe a descrição.").max(200, "Use até 200 caracteres."),
  amount: amountSchema,
  type: z.enum(["income", "expense"]),
  date: dateSchema,
});

export function normalizeAmount(value: string) {
  const [whole, fraction = ""] = value.trim().replace(",", ".").split(".");
  return `${whole.replace(/^0+(?=\d)/, "")}.${fraction.padEnd(2, "0")}`;
}

export function formatAmount(value: string) {
  const [whole, fraction = ""] = value.split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${fraction.padEnd(2, "0")}`;
}

export function nextUtcDay(date: string) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString();
}
