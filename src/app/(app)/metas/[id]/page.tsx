import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatAmount } from "@/modules/finance/schemas";
import { ContributionForm, GoalControls } from "@/modules/planning/components/forms";
import { formatProgress } from "@/modules/planning/schemas";
import { loadGoal } from "@/modules/planning/service";
import { displayDate } from "@/modules/projects/labels";
import { parsePage } from "@/modules/projects/service";

async function GoalContent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pagina?: string | string[] }> }) {
  await connection();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const page = parsePage(search.pagina);
  if (!page) return <p role="alert">Página inválida.</p>;
  const result = await loadGoal(id, page);
  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "no-household") redirect("/ambiente");
  if (result.kind === "error") return <p role="alert">{result.message}</p>;
  const goal = result.goal;
  return (
    <div className="space-y-8">
      <section className="space-y-3 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h1 className="text-3xl font-semibold">{goal.name}</h1>
        {goal.description && <p className="whitespace-pre-wrap">{goal.description}</p>}
        <p>{goal.scope === "personal" ? "Individual" : "Compartilhada"} · Responsável: {goal.created_by === result.userId ? "você" : "outro membro"} (criador)</p>
        <p>Acumulado: {formatAmount(goal.current_amount)} de {formatAmount(goal.target_amount)} ({formatProgress(goal.current_amount, goal.target_amount)})</p>
        {goal.target_date && <p>Data objetivo: {displayDate(goal.target_date)}</p>}
        {goal.over_target_reason && <p className="whitespace-pre-wrap">Justificativa da primeira ultrapassagem: {goal.over_target_reason}</p>}
        <GoalControls goal={goal} />
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Nova contribuição</h2>
        <p>Contribuições são positivas e não podem ser alteradas ou removidas individualmente.</p>
        <ContributionForm goalId={goal.id} />
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Histórico de contribuições</h2>
        {result.history.length === 0 ? <p>Nenhuma contribuição encontrada nesta página.</p> : (
          <ul className="space-y-3">
            {result.history.map((entry) => (
              <li key={entry.id} className="space-y-1 rounded-lg border bg-background p-4">
                <p className="font-semibold">{formatAmount(entry.amount)}</p>
                <p>{entry.created_by === result.userId ? "Você" : "Outro membro"} · {displayDate(entry.created_at.slice(0, 10))} (UTC)</p>
                {entry.justification && <p className="whitespace-pre-wrap">Justificativa: {entry.justification}</p>}
              </li>
            ))}
          </ul>
        )}
        <nav className="flex items-center gap-4" aria-label="Paginação das contribuições">
          {page > 1 && <Link className="text-primary underline" href={page === 2 ? `/metas/${id}` : `/metas/${id}?pagina=${page - 1}`}>Anterior</Link>}
          <span>Página {page}</span>
          {result.hasNext && page < 9999 && <Link className="text-primary underline" href={`/metas/${id}?pagina=${page + 1}`}>Próxima</Link>}
          {result.hasNext && page === 9999 && <span>Limite de páginas atingido.</span>}
        </nav>
      </section>
    </div>
  );
}

export default function GoalPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ pagina?: string | string[] }> }) {
  return (
    <main className="space-y-6">
      <Link href="/metas" className="text-primary underline">Voltar às metas</Link>
      <Suspense fallback={<p>Carregando meta...</p>}><GoalContent {...props} /></Suspense>
    </main>
  );
}
