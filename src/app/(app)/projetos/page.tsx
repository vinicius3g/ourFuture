import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatAmount } from "@/modules/finance/schemas";
import { ProjectForm } from "@/modules/projects/components/forms";
import { projectStatuses, projectTypes } from "@/modules/projects/labels";
import { loadProjects, parsePage } from "@/modules/projects/service";

async function ProjectsContent({ searchParams }: { searchParams: Promise<{ pagina?: string | string[] }> }) {
  await connection();
  const page = parsePage((await searchParams).pagina);
  if (!page) return <p role="alert">Página inválida. <Link className="underline" href="/projetos">Voltar</Link></p>;
  const result = await loadProjects(page);
  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "no-household") redirect("/ambiente");
  if (result.kind === "error") return <p role="alert">{result.message}</p>;
  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Novo projeto</h2>
        <p>Projetos e tarefas são compartilhados com os membros do ambiente.</p>
        <ProjectForm />
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Projetos</h2>
        {result.projects.length === 0 ? <p>Nenhum projeto encontrado nesta página.</p> : (
          <ul className="space-y-3">
            {result.projects.map((project) => (
              <li key={project.id} className="space-y-1 rounded-lg border bg-background p-4">
                <Link className="font-semibold text-primary underline" href={`/projetos/${project.id}`}>{project.name}</Link>
                <p>{projectTypes[project.type]} · {projectStatuses[project.status]}</p>
                {project.budget !== null && <p>Orçamento: {formatAmount(project.budget)}</p>}
              </li>
            ))}
          </ul>
        )}
        <nav className="flex items-center gap-4" aria-label="Paginação dos projetos">
          {page > 1 && <Link className="text-primary underline" href={page === 2 ? "/projetos" : `/projetos?pagina=${page - 1}`}>Anterior</Link>}
          <span>Página {page}</span>
          {result.hasNext && page < 9999 && <Link className="text-primary underline" href={`/projetos?pagina=${page + 1}`}>Próxima</Link>}
          {result.hasNext && page === 9999 && <span>Limite de páginas atingido.</span>}
        </nav>
      </section>
    </div>
  );
}

export default function ProjectsPage({ searchParams }: { searchParams: Promise<{ pagina?: string | string[] }> }) {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-semibold">Projetos</h1>
      <Suspense fallback={<p>Carregando projetos...</p>}><ProjectsContent searchParams={searchParams} /></Suspense>
    </main>
  );
}
