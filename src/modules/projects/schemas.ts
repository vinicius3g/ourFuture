import { z } from "zod";
import { dateSchema } from "@/modules/finance/schemas";

export const projectTypeSchema = z.enum(["wedding", "construction", "home"]);
export const projectStatusSchema = z.enum(["planned", "in_progress", "done"]);
export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);
const optionalDate = z.union([z.literal(""), dateSchema]);
const optionalBudget = z.union([
  z.literal(""),
  z.string().trim().regex(/^\d{1,12}(?:[.,]\d{1,2})?$/, "Informe um orçamento válido com até duas casas decimais."),
]);

export const projectSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(100, "Use até 100 caracteres."),
  description: z.string().trim().max(2000, "Use até 2000 caracteres."),
  type: projectTypeSchema,
  budget: optionalBudget,
  status: projectStatusSchema,
  startDate: optionalDate,
  targetDate: optionalDate,
}).refine((value) => !value.startDate || !value.targetDate || value.startDate <= value.targetDate, {
  path: ["targetDate"],
  message: "A previsão não pode ser anterior ao início.",
});

export const taskSchema = z.object({
  projectId: z.uuid("Selecione um projeto."),
  title: z.string().trim().min(1, "Informe o título.").max(200, "Use até 200 caracteres."),
  description: z.string().trim().max(2000, "Use até 2000 caracteres."),
  assignedTo: z.union([z.literal(""), z.uuid("Selecione um membro válido.")]),
  status: taskStatusSchema,
  dueDate: optionalDate,
});
