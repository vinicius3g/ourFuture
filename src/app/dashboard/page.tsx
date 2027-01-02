import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatAmount } from "@/modules/finance/schemas";
import { formatProgress } from "@/modules/planning/schemas";
import { loadDashboard } from "@/modules/dashboard/service";

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-xl border bg-white p-5 shadow-sm">
      <p className="text-sm text-stone-600">{label}</p>
      <p className="mt-2 break-words text-2xl font-semibold">R$ {value}</p>
    </article>
  );
}

async function DashboardContent() {
  await connection();
  const result = await loadDashboard();
  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "no-household") redirect("/ambiente");
  if (result.kind === "error") return <p role="alert">{result.message}</p>;

  const { summary } = result;
  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-3" aria-label="Resumo financeiro do mês">
        <Metric label="Saldo do mês" value={formatAmount(summary.balance)} />
        <Metric label="Receitas" value={formatAmount(summary.income)} />
        <Metric label="Despesas" value={formatAmount(summary.expenses)} />
      </section>
      <p className="text-sm text-stone-600">Valores do mês atual em UTC, considerando apenas lançamentos visíveis a você.</p>

      <section className="grid gap-6 lg:grid-cols-2">
        <article className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Metas</h2>
            <Link className="text-sm text-emerald-800 underline" href="/metas">Ver todas</Link>
          </div>
          {summary.goals.length === 0 ? <p className="text-stone-600">Nenhuma meta cadastrada.</p> : (
            <ul className="space-y-3">
              {summary.goals.map((goal) => (
                <li key={goal.id} className="border-b pb-3 last:border-0 last:pb-0">
                  <Link className="font-medium text-emerald-800 underline" href={`/metas/${goal.id}`}>{goal.name}</Link>
                  <p className="text-sm text-stone-600">
                    {formatAmount(goal.current_amount)} de {formatAmount(goal.target_amount)} · {formatProgress(goal.current_amount, goal.target_amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Projetos ativos</h2>
            <Link className="text-sm text-emerald-800 underline" href="/projetos">Ver todos</Link>
          </div>
          {summary.activeProjects.length === 0 ? <p className="text-stone-600">Nenhum projeto ativo.</p> : (
            <ul className="space-y-2">
              {summary.activeProjects.map((project) => (
                <li key={project.id}><Link className="text-emerald-800 underline" href={`/projetos/${project.id}`}>{project.name}</Link></li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Tarefas pendentes</h2>
          {summary.pendingTasks.length === 0 ? <p className="text-stone-600">Nenhuma tarefa pendente.</p> : (
            <ul className="space-y-3">
              {summary.pendingTasks.map((task) => (
                <li key={task.id} className="flex justify-between gap-3 border-b pb-3 last:border-0 last:pb-0">
                  <Link className="break-words text-emerald-800 underline" href={`/projetos/${task.project_id}`}>{task.title}</Link>
                  {task.due_date && <time className="shrink-0 text-sm text-stone-600" dateTime={task.due_date}>{task.due_date.split("-").reverse().join("/")}</time>}
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Compras planejadas</h2>
            <Link className="text-sm text-emerald-800 underline" href="/compras">Ver todas</Link>
          </div>
          {summary.plannedPurchases.length === 0 ? <p className="text-stone-600">Nenhuma compra pendente.</p> : (
            <ul className="space-y-2">
              {summary.plannedPurchases.map((purchase) => (
                <li key={purchase.id} className="flex justify-between gap-3">
                  <span>{purchase.name}</span>
                  {purchase.estimated_price !== null && <span className="text-sm text-stone-600">{formatAmount(purchase.estimated_price)}</span>}
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
      <p className="text-sm text-stone-600">As listas exibem até cinco itens; acesse cada módulo para consultar todos.</p>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-6 bg-stone-50 p-4 sm:p-6">
      <nav className="flex flex-wrap gap-4 border-b pb-4 text-sm" aria-label="Navegação principal">
        <Link className="font-semibold text-emerald-800" href="/dashboard" aria-current="page">Dashboard</Link>
        <Link className="underline" href="/financeiro">Financeiro</Link>
        <Link className="underline" href="/metas">Metas</Link>
        <Link className="underline" href="/projetos">Projetos</Link>
        <Link className="underline" href="/compras">Compras</Link>
        <Link className="underline" href="/ambiente">Ambiente</Link>
      </nav>
      <header>
        <p className="text-sm text-emerald-700">Visão geral</p>
        <h1 className="text-3xl font-semibold">Dashboard</h1>
      </header>
      <Suspense fallback={<p>Carregando resumo...</p>}><DashboardContent /></Suspense>
    </main>
  );
}
