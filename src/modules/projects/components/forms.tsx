"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { deleteProject, deleteTask, saveProject, saveTask } from "../actions";
import { projectSchema, taskSchema } from "../schemas";
import type { Member, Project, ProjectChoice, Task } from "../service";

const input = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm";
const button = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50";

export function ProjectForm({ project, onSaved }: { project?: Project; onSaved?: () => void }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof projectSchema>>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: project?.name ?? "", description: project?.description ?? "", type: project?.type ?? "home",
      budget: project?.budget?.replace(".", ",") ?? "", status: project?.status ?? "planned",
      startDate: project?.start_date ?? "", targetDate: project?.target_date ?? "",
    },
  });
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async (values) => {
      setMessage("");
      try {
        const result = await saveProject(values, project?.id);
        setMessage(result.message);
        if (result.ok) {
          if (!project) reset();
          onSaved?.();
          router.refresh();
        }
      } catch {
        setMessage("Não foi possível conectar ao servidor.");
      }
    })}>
      <label className="block space-y-1"><span>Nome</span><input className={input} maxLength={100} {...register("name")} />
        {errors.name && <span role="alert" className="text-sm text-destructive">{errors.name.message}</span>}
      </label>
      <label className="block space-y-1"><span>Descrição</span><textarea className={input} maxLength={2000} {...register("description")} />
        {errors.description && <span role="alert" className="text-sm text-destructive">{errors.description.message}</span>}
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1"><span>Tipo</span><select className={input} {...register("type")}>
          <option value="home">Casa</option><option value="wedding">Casamento</option><option value="construction">Construção</option>
        </select></label>
        <label className="block space-y-1"><span>Status</span><select className={input} {...register("status")}>
          <option value="planned">Planejado</option><option value="in_progress">Em andamento</option><option value="done">Concluído</option>
        </select></label>
      </div>
      <label className="block space-y-1"><span>Orçamento estimado (opcional)</span><input className={input} inputMode="decimal" placeholder="0,00" {...register("budget")} />
        {errors.budget && <span role="alert" className="text-sm text-destructive">{errors.budget.message}</span>}
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1"><span>Início (opcional)</span><input className={input} type="date" min="1900-01-01" max="9998-12-31" {...register("startDate")} />
          {errors.startDate && <span role="alert" className="text-sm text-destructive">{errors.startDate.message}</span>}
        </label>
        <label className="block space-y-1"><span>Previsão (opcional)</span><input className={input} type="date" min="1900-01-01" max="9998-12-31" {...register("targetDate")} />
          {errors.targetDate && <span role="alert" className="text-sm text-destructive">{errors.targetDate.message}</span>}
        </label>
      </div>
      {message && <p role="status">{message}</p>}
      <button className={button} disabled={isSubmitting}>{isSubmitting ? "Salvando..." : project ? "Salvar projeto" : "Criar projeto"}</button>
    </form>
  );
}

function TaskForm({ projectId, choices, members, userId, task, onSaved }: {
  projectId: string; choices: ProjectChoice[]; members: Member[]; userId: string; task?: Task; onSaved?: () => void;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof taskSchema>>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      projectId: task?.project_id ?? projectId, title: task?.title ?? "", description: task?.description ?? "",
      assignedTo: task?.assigned_to ?? "", status: task?.status ?? "todo", dueDate: task?.due_date ?? "",
    },
  });
  return (
    <form className="space-y-3" onSubmit={handleSubmit(async (values) => {
      setMessage("");
      try {
        const result = await saveTask(values, task?.id);
        setMessage(result.message);
        if (result.ok) {
          if (!task) reset({ ...values, projectId, title: "", description: "", assignedTo: "", status: "todo", dueDate: "" });
          onSaved?.();
          router.refresh();
        }
      } catch {
        setMessage("Não foi possível conectar ao servidor.");
      }
    })}>
      <label className="block space-y-1"><span>Título</span><input className={input} maxLength={200} {...register("title")} />
        {errors.title && <span role="alert" className="text-sm text-destructive">{errors.title.message}</span>}
      </label>
      <label className="block space-y-1"><span>Descrição</span><textarea className={input} maxLength={2000} {...register("description")} />
        {errors.description && <span role="alert" className="text-sm text-destructive">{errors.description.message}</span>}
      </label>
      <label className="block space-y-1"><span>Projeto</span><select className={input} {...register("projectId")}>
        {choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.name}</option>)}
      </select>
        {errors.projectId && <span role="alert" className="text-sm text-destructive">{errors.projectId.message}</span>}
      </label>
      <label className="block space-y-1"><span>Responsável (opcional)</span><select className={input} {...register("assignedTo")}>
        <option value="">Sem responsável</option>
        {members.map((member) => <option key={member.user_id} value={member.user_id}>{member.user_id === userId ? "Você" : "Parceiro(a)"}</option>)}
      </select>
        {errors.assignedTo && <span role="alert" className="text-sm text-destructive">{errors.assignedTo.message}</span>}
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1"><span>Status</span><select className={input} {...register("status")}>
          <option value="todo">A fazer</option><option value="in_progress">Em andamento</option><option value="done">Concluída</option>
        </select></label>
        <label className="block space-y-1"><span>Prazo (opcional)</span><input className={input} type="date" min="1900-01-01" max="9998-12-31" {...register("dueDate")} />
          {errors.dueDate && <span role="alert" className="text-sm text-destructive">{errors.dueDate.message}</span>}
        </label>
      </div>
      {message && <p role="status">{message}</p>}
      <button className={button} disabled={isSubmitting}>{isSubmitting ? "Salvando..." : task ? "Salvar tarefa" : "Criar tarefa"}</button>
    </form>
  );
}

export function NewTaskForm(props: { projectId: string; choices: ProjectChoice[]; members: Member[]; userId: string }) {
  return <TaskForm {...props} />;
}

export function ProjectControls({ project }: { project: Project }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className="space-y-3">
      <div className="flex gap-4">
        <button className="text-primary underline" onClick={() => setEditing(!editing)}>{editing ? "Cancelar edição" : "Editar projeto"}</button>
        <button className="text-destructive underline disabled:opacity-50" disabled={pending} onClick={async () => {
          if (!window.confirm("Excluir este projeto? Projetos com tarefas ou compras vinculadas não podem ser excluídos.")) return;
          setPending(true);
          setMessage("");
          try {
            const result = await deleteProject(project.id);
            setMessage(result.message);
            if (result.ok) { router.push("/projetos"); router.refresh(); }
          } catch { setMessage("Não foi possível conectar ao servidor."); }
          finally { setPending(false); }
        }}>Excluir projeto</button>
      </div>
      {message && <p role="status">{message}</p>}
      {editing && <ProjectForm project={project} onSaved={() => setEditing(false)} />}
    </div>
  );
}

export function TaskControls(props: { task: Task; choices: ProjectChoice[]; members: Member[]; userId: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className="space-y-3">
      <div className="flex gap-4 text-sm">
        <button className="text-primary underline" onClick={() => setEditing(!editing)}>{editing ? "Cancelar edição" : "Editar"}</button>
        <button className="text-destructive underline disabled:opacity-50" disabled={pending} onClick={async () => {
          if (!window.confirm("Excluir esta tarefa?")) return;
          setPending(true);
          setMessage("");
          try {
            const result = await deleteTask(props.task.id, props.task.project_id);
            setMessage(result.message);
            if (result.ok) router.refresh();
          } catch { setMessage("Não foi possível conectar ao servidor."); }
          finally { setPending(false); }
        }}>Excluir</button>
      </div>
      {message && <p role="status">{message}</p>}
      {editing && <TaskForm {...props} projectId={props.task.project_id} onSaved={() => setEditing(false)} />}
    </div>
  );
}
