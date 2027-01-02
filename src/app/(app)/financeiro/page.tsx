import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountForm, NewTransactionForm, TransactionControls } from "@/modules/finance/components/forms";
import { formatAmount } from "@/modules/finance/schemas";
import { loadFinance, parseFilters, type Filters } from "@/modules/finance/service";

function pageLink(filters: Filters, page: number) {
  const query = new URLSearchParams();
  if (filters.inicio) query.set("inicio", filters.inicio);
  if (filters.fim) query.set("fim", filters.fim);
  if (filters.conta) query.set("conta", filters.conta);
  if (page > 1) query.set("pagina", String(page));
  const suffix = query.toString();
  return suffix ? `/financeiro?${suffix}` : "/financeiro";
}

async function FinanceContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const filters = parseFilters(await searchParams);
  if (!filters.success) {
    return <p role="alert">Filtros inválidos. Verifique a conta, as datas e a página. <Link className="underline" href="/financeiro">Limpar filtros</Link></p>;
  }
  const result = await loadFinance(filters.data);
  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "no-household") redirect("/ambiente");
  if (result.kind === "error") return <p role="alert">{result.message}</p>;

  return (
    <div className="space-y-10">
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Contas</h2>
        {result.accounts.length ? (
          <ul className="list-inside list-disc">
            {result.accounts.map((account) => (
              <li key={account.id}>{account.name} — {account.scope === "personal" ? "individual" : "compartilhada"}</li>
            ))}
          </ul>
        ) : <p>Nenhuma conta cadastrada.</p>}
        <AccountForm />
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Novo lançamento</h2>
        <NewTransactionForm key={result.accounts.map((account) => account.id).join(",")} accounts={result.accounts} />
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Histórico</h2>
        <form action="/financeiro" className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1"><span>De</span><input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" type="date" name="inicio" defaultValue={filters.data.inicio} /></label>
          <label className="space-y-1"><span>Até</span><input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" type="date" name="fim" defaultValue={filters.data.fim} /></label>
          <label className="space-y-1">
            <span>Conta</span>
            <select className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" name="conta" defaultValue={filters.data.conta}>
              <option value="">Todas</option>
              {result.accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
            </select>
          </label>
          <div className="flex gap-4 sm:col-span-3">
            <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Filtrar</button>
            <Link href="/financeiro" className="self-center text-primary underline">Limpar filtros</Link>
          </div>
        </form>
        {!result.transactions.length ? <p>Nenhum lançamento encontrado.</p> : (
          <ul className="space-y-4">
            {result.transactions.map((transaction) => {
              const account = result.accounts.find((item) => item.id === transaction.account_id);
              return (
                <li className="space-y-2 rounded-lg border bg-background p-4" key={transaction.id}>
                  <p className="font-semibold">{transaction.description}</p>
                  <p>{transaction.type === "income" ? "Receita" : "Despesa"}: {formatAmount(transaction.amount)}</p>
                  <p className="text-sm text-muted-foreground">
                    {transaction.occurred_date.split("-").reverse().join("/")} · {account?.name ?? "Conta indisponível"} · {transaction.scope === "personal" ? "Individual" : "Compartilhada"}
                  </p>
                  <p className="text-sm text-muted-foreground">Responsável: {transaction.created_by === result.userId ? "você" : "outro membro"} (criador do lançamento)</p>
                  <TransactionControls accounts={result.accounts} transaction={transaction} />
                </li>
              );
            })}
          </ul>
        )}
        <nav className="flex items-center gap-4" aria-label="Paginação do histórico">
          {result.page > 1 && <Link className="text-primary underline" href={pageLink(filters.data, result.page - 1)}>Anterior</Link>}
          <span>Página {result.page}</span>
          {result.hasNext && result.page < 9999 && <Link className="text-primary underline" href={pageLink(filters.data, result.page + 1)}>Próxima</Link>}
          {result.hasNext && result.page === 9999 && <span>Limite de páginas atingido; refine os filtros.</span>}
        </nav>
      </section>
    </div>
  );
}

export default function FinancePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-semibold">Financeiro</h1>
      <Suspense fallback={<p>Carregando financeiro...</p>}>
        <FinanceContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
