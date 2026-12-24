import "server-only";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { dateSchema } from "@/modules/finance/schemas";
import { projectStatusSchema, projectTypeSchema, taskStatusSchema } from "./schemas";

const pageSize = 25;
const pageSchema = z.string().regex(/^[1-9]\d{0,3}$/).optional();
export function parsePage(value: string | string[] | undefined) {
  const parsed = pageSchema.safeParse(value);
  return parsed.success ? Number(parsed.data ?? "1") : null;
}

const projectRecord = z.object({
  id: z.uuid(), name: z.string(), description: z.string(), type: projectTypeSchema,
  budget: z.string().regex(/^\d{1,12}\.\d{2}$/).nullable(), status: projectStatusSchema,
  start_date: dateSchema.nullable(), target_date: dateSchema.nullable(),
});
const taskRecord = z.object({
  id: z.uuid(), project_id: z.uuid(), title: z.string(), description: z.string(),
  assigned_to: z.uuid().nullable(), status: taskStatusSchema, due_date: dateSchema.nullable(),
});
const memberRecord = z.object({ user_id: z.uuid(), role: z.enum(["owner", "member"]) });
const choiceRecord = z.object({ id: z.uuid(), name: z.string() });
export type Project = z.infer<typeof projectRecord>;
export type Task = z.infer<typeof taskRecord>;
export type Member = z.infer<typeof memberRecord>;
export type ProjectChoice = z.infer<typeof choiceRecord>;

async function getContext() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { kind: "unauthenticated" } as const;
  const result = await supabase.from("household_members").select("household_id").eq("user_id", user.id).maybeSingle();
  const membership = z.object({ household_id: z.uuid() }).nullable().safeParse(result.data);
  if (result.error || !membership.success) {
    console.error("Falha ao consultar ambiente de projetos:", result.error?.code ?? "resposta inválida");
    return { kind: "error", message: "Não foi possível carregar o ambiente." } as const;
  }
  if (!membership.data) return { kind: "no-household" } as const;
  return { kind: "ok", supabase, householdId: membership.data.household_id, userId: user.id } as const;
}

export async function loadProjects(page: number) {
  const current = await getContext();
  if (current.kind !== "ok") return current;
  const result = await current.supabase.from("project_list")
    .select("id, name, description, type, budget, status, start_date, target_date")
    .eq("household_id", current.householdId).order("created_at", { ascending: false }).order("id", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize);
  const projects = z.array(projectRecord).safeParse(result.data);
  if (result.error || !projects.success) {
    console.error("Falha ao carregar projetos:", result.error?.code ?? "resposta inválida");
    return { kind: "error", message: "Não foi possível carregar os projetos. Verifique a configuração do banco." } as const;
  }
  return { kind: "ok", projects: projects.data.slice(0, pageSize), page, hasNext: projects.data.length > pageSize } as const;
}

export async function loadProject(id: string, page: number) {
  if (!z.uuid().safeParse(id).success) return { kind: "error", message: "Projeto inválido." } as const;
  const current = await getContext();
  if (current.kind !== "ok") return current;
  const [projectResult, taskResult, memberResult, choiceResult] = await Promise.all([
    current.supabase.from("project_list").select("id, name, description, type, budget, status, start_date, target_date")
      .eq("household_id", current.householdId).eq("id", id).maybeSingle(),
    current.supabase.from("tasks").select("id, project_id, title, description, assigned_to, status, due_date")
      .eq("household_id", current.householdId).eq("project_id", id)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize),
    current.supabase.from("household_members").select("user_id, role").eq("household_id", current.householdId).order("role"),
    current.supabase.from("projects").select("id, name", { count: "exact" })
      .eq("household_id", current.householdId).order("name").order("id").range(0, 999),
  ]);
  const project = projectRecord.nullable().safeParse(projectResult.data);
  const tasks = z.array(taskRecord).safeParse(taskResult.data);
  const members = z.array(memberRecord).safeParse(memberResult.data);
  const choices = z.array(choiceRecord).safeParse(choiceResult.data);
  if (projectResult.error || taskResult.error || memberResult.error || choiceResult.error ||
      !project.success || !tasks.success || !members.success || !choices.success ||
      choiceResult.count === null || choiceResult.count !== choices.data.length) {
    console.error("Falha ao carregar detalhes de projeto:", projectResult.error?.code ?? taskResult.error?.code ?? memberResult.error?.code ?? choiceResult.error?.code ?? "resposta inválida ou limite de projetos excedido");
    return { kind: "error", message: "Não foi possível carregar o projeto ou a lista completa de projetos." } as const;
  }
  if (!project.data) return { kind: "error", message: "Projeto não encontrado." } as const;
  return {
    kind: "ok", project: project.data, tasks: tasks.data.slice(0, pageSize),
    members: members.data, choices: choices.data, userId: current.userId,
    page, hasNext: tasks.data.length > pageSize,
  } as const;
}
