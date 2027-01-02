import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatAmount } from "@/modules/finance/schemas";
import { GoalForm } from "@/modules/planning/components/forms";
import { formatProgress } from "@/modules/planning/schemas";
import { loadGoals } from "@/modules/planning/service";
import { parsePage } from "@/modules/projects/service";

async function GoalsContent({ searchParams }: { searchParams: Promise<{ pagina?: string | string[] }> }) {
  await connection();
  const page = parsePage((await searchParams).pagina);
  if (!page) return <p role="alert">Página inválida. <Link className="underline" href="/metas">Voltar</Link></p>;
  const result = await loadGoals(page);
  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "no-household") redirect("/ambiente");
  if (result.kind === "error") return <p role="alert">{result.message}</p>;
  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6"><h2 className="text-xl font-semibold">Nova meta</h2><GoalForm /></section>
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Metas</h2>
        {result.goals.length === 0 ? <p>Nenhuma meta encontrada nesta página.</p> : (
          <ul className="space-y-4">
            {result.goals.map((goal) => (
              <li key={goal.id} className="space-y-2 rounded-lg border bg-background p-4">
                <Link className="font-semibold text-primary underline" href={`/metas/${goal.id}`}>{goal.name}</Link>
                <p>{goal.scope === "personal" ? "Individual" : "Compartilhada"}</p>
                <p>Acumulado: {formatAmount(goal.current_amount)} de {formatAmount(goal.target_amount)} ({formatProgress(goal.current_amount, goal.target_amount)})</p>
              </li>
            ))}
          </ul>
        )}
        <nav className="flex items-center gap-4" aria-label="Paginação das metas">
          {page > 1 && <Link className="text-primary underline" href={page === 2 ? "/metas" : `/metas?pagina=${page - 1}`}>Anterior</Link>}
          <span>Página {page}</span>
          {result.hasNext && page < 9999 && <Link className="text-primary underline" href={`/metas?pagina=${page + 1}`}>Próxima</Link>}
          {result.hasNext && page === 9999 && <span>Limite de páginas atingido.</span>}
        </nav>
      </section>
    </div>
  );
}

export default function GoalsPage({ searchParams }: { searchParams: Promise<{ pagina?: string | string[] }> }) {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-semibold">Metas financeiras</h1>
      <Suspense fallback={<p>Carregando metas...</p>}><GoalsContent searchParams={searchParams} /></Suspense>
    </main>
  );
}
