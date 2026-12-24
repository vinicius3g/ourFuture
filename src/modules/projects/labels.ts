import type { z } from "zod";
import type { projectStatusSchema, projectTypeSchema, taskStatusSchema } from "./schemas";

export const projectTypes: Record<z.infer<typeof projectTypeSchema>, string> = {
  wedding: "Casamento", construction: "Construção", home: "Casa",
};
export const projectStatuses: Record<z.infer<typeof projectStatusSchema>, string> = {
  planned: "Planejado", in_progress: "Em andamento", done: "Concluído",
};
export const taskStatuses: Record<z.infer<typeof taskStatusSchema>, string> = {
  todo: "A fazer", in_progress: "Em andamento", done: "Concluída",
};
export function displayDate(date: string) {
  return date.split("-").reverse().join("/");
}
