"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { normalizeAmount } from "@/modules/finance/schemas";
import { projectSchema, taskSchema } from "./schemas";

type Result = { ok: boolean; message: string };

async function context() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const membershipResult = await supabase.from("household_members")
    .select("household_id").eq("user_id", user.id).maybeSingle();
  if (membershipResult.error) console.error("Falha ao consultar ambiente de projetos:", membershipResult.error.code);
  const membership = z.object({ household_id: z.uuid() }).nullable().safeParse(membershipResult.data);
  if (membershipResult.error || !membership.success || !membership.data) return null;
  return { supabase, householdId: membership.data.household_id };
}

export async function saveProject(input: z.input<typeof projectSchema>, id?: string): Promise<Result> {
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success || (id !== undefined && !z.uuid().safeParse(id).success)) return { ok: false, message: "Confira os dados do projeto." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const project = parsed.data;
  const values = {
    name: project.name, description: project.description, type: project.type, status: project.status,
    budget: project.budget ? normalizeAmount(project.budget) : null,
    start_date: project.startDate || null, target_date: project.targetDate || null,
  };
  const result = id
    ? await current.supabase.from("projects").update(values).eq("id", id).select("id").maybeSingle()
    : await current.supabase.from("projects").insert({ ...values, household_id: current.householdId }).select("id").maybeSingle();
  if (result.error || !result.data) {
    if (result.error) console.error("Falha ao salvar projeto:", result.error.code);
    return { ok: false, message: "Não foi possível salvar o projeto." };
  }
  revalidatePath("/projetos");
  if (id) revalidatePath(`/projetos/${id}`);
  return { ok: true, message: id ? "Projeto atualizado." : "Projeto criado." };
}

export async function deleteProject(id: string): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Projeto inválido." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const { data, error } = await current.supabase.from("projects").delete().eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("Falha ao excluir projeto:", error.code);
    return { ok: false, message: error?.code === "23503" ? "Remova ou mova as tarefas e compras vinculadas antes de excluir o projeto." : "Não foi possível excluir o projeto." };
  }
  revalidatePath("/projetos");
  return { ok: true, message: "Projeto excluído." };
}

export async function saveTask(input: z.input<typeof taskSchema>, id?: string): Promise<Result> {
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success || (id !== undefined && !z.uuid().safeParse(id).success)) return { ok: false, message: "Confira os dados da tarefa." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const task = parsed.data;
  const values = {
    project_id: task.projectId, title: task.title, description: task.description,
    assigned_to: task.assignedTo || null, status: task.status, due_date: task.dueDate || null,
  };
  const result = id
    ? await current.supabase.from("tasks").update(values).eq("id", id).select("id").maybeSingle()
    : await current.supabase.from("tasks").insert({ ...values, household_id: current.householdId }).select("id").maybeSingle();
  if (result.error || !result.data) {
    if (result.error) console.error("Falha ao salvar tarefa:", result.error.code);
    return { ok: false, message: "Não foi possível salvar a tarefa. Confira o projeto e o responsável." };
  }
  revalidatePath("/projetos");
  revalidatePath(`/projetos/${task.projectId}`);
  return { ok: true, message: id ? "Tarefa atualizada." : "Tarefa criada." };
}

export async function deleteTask(id: string, projectId: string): Promise<Result> {
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(projectId).success) return { ok: false, message: "Tarefa inválida." };
  const current = await context();
  if (!current) return { ok: false, message: "Não foi possível identificar sua sessão e seu ambiente." };
  const { data, error } = await current.supabase.from("tasks").delete().eq("id", id).eq("project_id", projectId).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("Falha ao excluir tarefa:", error.code);
    return { ok: false, message: "Não foi possível excluir a tarefa." };
  }
  revalidatePath(`/projetos/${projectId}`);
  return { ok: true, message: "Tarefa excluída." };
}
