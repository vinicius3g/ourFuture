import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatAmount } from "@/modules/finance/schemas";
import { NewTaskForm, ProjectControls, TaskControls } from "@/modules/projects/components/forms";
import { displayDate, projectStatuses, projectTypes, taskStatuses } from "@/modules/projects/labels";
import { loadProject, parsePage } from "@/modules/projects/service";

async function ProjectContent({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ pagina?: string | string[] }>;
}) {
  await connection();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const page = parsePage(search.pagina);
  if (!page) return <p role="alert">Página inválida.</p>;
  const result = await loadProject(id, page);
  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "no-household") redirect("/ambiente");
  if (result.kind === "error") return <p role="alert">{result.message}</p>;
  const project = result.project;
  return (
    <div className="space-y-8">
      <section className="space-y-3 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h1 className="text-3xl font-semibold">{project.name}</h1>
        {project.description && <p className="whitespace-pre-wrap">{project.description}</p>}
        <p>{projectTypes[project.type]} · {projectStatuses[project.status]}</p>
        {project.budget !== null && <p>Orçamento estimado: {formatAmount(project.budget)}</p>}
        {project.start_date && <p>Início: {displayDate(project.start_date)}</p>}
        {project.target_date && <p>Previsão: {displayDate(project.target_date)}</p>}
        <ProjectControls project={project} />
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Nova tarefa</h2>
        <NewTaskForm projectId={project.id} choices={result.choices} members={result.members} userId={result.userId} />
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Tarefas</h2>
        {result.tasks.length === 0 ? <p>Nenhuma tarefa encontrada nesta página.</p> : (
          <ul className="space-y-4">
            {result.tasks.map((task) => (
              <li key={task.id} className="space-y-2 rounded-lg border bg-background p-4">
                <p className="font-semibold">{task.title}</p>
                {task.description && <p className="whitespace-pre-wrap">{task.description}</p>}
                <p>{taskStatuses[task.status]} · {task.assigned_to === null ? "Sem responsável" : task.assigned_to === result.userId ? "Você" : "Parceiro(a)"}</p>
                {task.due_date && <p>Prazo: {displayDate(task.due_date)}</p>}
                <TaskControls task={task} choices={result.choices} members={result.members} userId={result.userId} />
              </li>
            ))}
          </ul>
        )}
        <nav className="flex items-center gap-4" aria-label="Paginação das tarefas">
          {page > 1 && <Link className="text-primary underline" href={page === 2 ? `/projetos/${id}` : `/projetos/${id}?pagina=${page - 1}`}>Anterior</Link>}
          <span>Página {page}</span>
          {result.hasNext && page < 9999 && <Link className="text-primary underline" href={`/projetos/${id}?pagina=${page + 1}`}>Próxima</Link>}
          {result.hasNext && page === 9999 && <span>Limite de páginas atingido.</span>}
        </nav>
      </section>
    </div>
  );
}

export default function ProjectPage(props: {
  params: Promise<{ id: string }>; searchParams: Promise<{ pagina?: string | string[] }>;
}) {
  return (
    <main className="space-y-6">
      <Link href="/projetos" className="text-primary underline">Voltar aos projetos</Link>
      <Suspense fallback={<p>Carregando projeto...</p>}><ProjectContent {...props} /></Suspense>
    </main>
  );
}
