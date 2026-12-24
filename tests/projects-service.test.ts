import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ createClient: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { deleteProject, saveProject, saveTask } from "../src/modules/projects/actions";
import { projectSchema, taskSchema } from "../src/modules/projects/schemas";
import { loadProject, loadProjects, parsePage } from "../src/modules/projects/service";

const userId = "10000000-0000-4000-8000-000000000001";
const householdId = "20000000-0000-4000-8000-000000000001";
const projectId = "30000000-0000-4000-8000-000000000001";
const taskId = "40000000-0000-4000-8000-000000000001";
const project = { name: " Projeto ", description: "", type: "home" as const, budget: "999999999999,99", status: "planned" as const, startDate: "2026-01-01", targetDate: "2026-12-31" };
const task = { projectId, title: " Tarefa ", description: "", assignedTo: userId, status: "todo" as const, dueDate: "2026-12-31" };

function query(result: { data: unknown; error: { code: string } | null; count?: number | null }) {
  const resolved = Promise.resolve(result);
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue(result),
    range: vi.fn().mockResolvedValue(result),
    then: resolved.then.bind(resolved),
  };
}

function useClient(queries: Record<string, ReturnType<typeof query>>, authenticated = true) {
  const from = vi.fn((name: string) => queries[name]);
  mocks.createClient.mockResolvedValue({
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: authenticated ? { id: userId } : null }, error: null }) },
    from,
  });
  return from;
}

beforeEach(() => vi.clearAllMocks());

describe("regras de projetos e tarefas", () => {
  it("valida orçamento decimal, prazos e atribuição", () => {
    expect(projectSchema.safeParse({ ...project, budget: "0" }).success).toBe(true);
    for (const budget of ["-1", "NaN", "1,234", "1000000000000"]) {
      expect(projectSchema.safeParse({ ...project, budget }).success).toBe(false);
    }
    expect(projectSchema.safeParse({ ...project, targetDate: "2025-12-31" }).success).toBe(false);
    expect(taskSchema.safeParse({ ...task, dueDate: "2023-02-29" }).success).toBe(false);
    expect(taskSchema.safeParse({ ...task, assignedTo: "" }).success).toBe(true);
    expect(taskSchema.safeParse({ ...task, assignedTo: "inválido" }).success).toBe(false);
    expect(parsePage("0")).toBeNull();
    expect(parsePage(["1", "2"])).toBeNull();
  });

  it("não grava sem sessão e deriva o ambiente da identidade", async () => {
    const from = useClient({}, false);
    expect((await saveProject(project)).ok).toBe(false);
    expect(from).not.toHaveBeenCalled();

    const membership = query({ data: { household_id: householdId }, error: null });
    const projects = query({ data: { id: projectId }, error: null });
    useClient({ household_members: membership, projects });
    const forged = { ...project, household_id: "outro" };
    expect((await saveProject(forged)).ok).toBe(true);
    expect(projects.insert).toHaveBeenCalledWith({
      household_id: householdId, name: "Projeto", description: "", type: "home",
      budget: "999999999999.99", status: "planned", start_date: "2026-01-01", target_date: "2026-12-31",
    });
  });

  it("permite atribuir e mover tarefa sem aceitar household falsificado", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const tasks = query({ data: { id: taskId }, error: null });
    useClient({ household_members: membership, tasks });
    const forged = { ...task, household_id: "outro" };
    expect((await saveTask(forged)).ok).toBe(true);
    expect(tasks.insert).toHaveBeenCalledWith({
      household_id: householdId, project_id: projectId, title: "Tarefa", description: "",
      assigned_to: userId, status: "todo", due_date: "2026-12-31",
    });
    expect((await saveTask({ ...task, assignedTo: "" }, taskId)).ok).toBe(true);
    expect(tasks.update).toHaveBeenCalledWith({
      project_id: projectId, title: "Tarefa", description: "", assigned_to: null, status: "todo", due_date: "2026-12-31",
    });
  });

  it("mostra bloqueio na exclusão e não informa sucesso para tarefa invisível", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const projects = query({ data: null, error: { code: "23503" } });
    const tasks = query({ data: null, error: null });
    useClient({ household_members: membership, projects, tasks });
    const logger = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect((await deleteProject(projectId)).message).toContain("tarefas");
      expect((await saveTask(task, taskId)).ok).toBe(false);
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    } finally { logger.mockRestore(); }
  });

  it("limita histórico de projetos ao ambiente e identifica próxima página", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const records = Array.from({ length: 26 }, (_, index) => ({
      id: `30000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      name: "Casa", description: "", type: "home", budget: "0.00", status: "planned",
      start_date: null, target_date: null,
    }));
    const projects = query({ data: records, error: null });
    useClient({ household_members: membership, project_list: projects });
    const result = await loadProjects(2);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") throw new Error("Projetos indisponíveis no teste");
    expect(result.projects).toHaveLength(25);
    expect(result.hasNext).toBe(true);
    expect(projects.eq).toHaveBeenCalledWith("household_id", householdId);
    expect(projects.range).toHaveBeenCalledWith(25, 50);
  });

  it("carrega tarefa e responsáveis do ambiente, sem omitir destinos", async () => {
    const membership = query({ data: { household_id: householdId }, error: null });
    const members = query({ data: [{ user_id: userId, role: "owner" }], error: null });
    const item = query({ data: {
      id: projectId, name: "Casa", description: "", type: "home", budget: "0.00",
      status: "planned", start_date: null, target_date: null,
    }, error: null });
    const tasks = query({ data: [{
      id: taskId, project_id: projectId, title: "Tarefa", description: "",
      assigned_to: userId, status: "todo", due_date: null,
    }], error: null });
    const choices = query({ data: [{ id: projectId, name: "Casa" }], error: null, count: 1 });
    const from = useClient({});
    let membershipReads = 0;
    from.mockImplementation((table: string) => {
      if (table === "household_members") return membershipReads++ === 0 ? membership : members;
      if (table === "project_list") return item;
      if (table === "tasks") return tasks;
      return choices;
    });
    const result = await loadProject(projectId, 1);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") throw new Error("Projeto indisponível no teste");
    expect(result.tasks[0].assigned_to).toBe(userId);
    expect(result.choices).toHaveLength(1);
    expect(tasks.eq).toHaveBeenCalledWith("household_id", householdId);
    expect(tasks.eq).toHaveBeenCalledWith("project_id", projectId);
    expect(tasks.range).toHaveBeenCalledWith(0, 25);
  });
});
