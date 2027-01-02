import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatAmount } from "@/modules/finance/schemas";
import { PurchaseControls, PurchaseForm } from "@/modules/planning/components/forms";
import { loadPurchases } from "@/modules/planning/service";
import { parsePage } from "@/modules/projects/service";

const statuses = { planned: "Planejada", research: "Em pesquisa", purchased: "Comprada" };

async function PurchasesContent({ searchParams }: { searchParams: Promise<{ pagina?: string | string[] }> }) {
  await connection();
  const page = parsePage((await searchParams).pagina);
  if (!page) return <p role="alert">Página inválida. <Link className="underline" href="/compras">Voltar</Link></p>;
  const result = await loadPurchases(page);
  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "no-household") redirect("/ambiente");
  if (result.kind === "error") return <p role="alert">{result.message}</p>;
  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Nova compra</h2>
        <p>As compras são compartilhadas com os membros do ambiente.</p>
        <PurchaseForm choices={result.choices} />
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">Lista de compras</h2>
        {result.purchases.length === 0 ? <p>Nenhuma compra encontrada nesta página.</p> : (
          <ul className="space-y-4">
            {result.purchases.map((purchase) => (
              <li key={purchase.id} className="space-y-2 rounded-lg border bg-background p-4">
                <p className="font-semibold">{purchase.name}</p>
                <p>{statuses[purchase.status]}</p>
                {purchase.category && <p>Categoria: {purchase.category}</p>}
                {purchase.room && <p>Ambiente: {purchase.room}</p>}
                {purchase.project_id && <p>Projeto: {result.choices.find((choice) => choice.id === purchase.project_id)?.name ?? "Indisponível"}</p>}
                {purchase.estimated_price !== null && <p>Estimado: {formatAmount(purchase.estimated_price)}</p>}
                {purchase.actual_price !== null && <p>Real: {formatAmount(purchase.actual_price)}</p>}
                <PurchaseControls purchase={purchase} choices={result.choices} />
              </li>
            ))}
          </ul>
        )}
        <nav className="flex items-center gap-4" aria-label="Paginação das compras">
          {page > 1 && <Link className="text-primary underline" href={page === 2 ? "/compras" : `/compras?pagina=${page - 1}`}>Anterior</Link>}
          <span>Página {page}</span>
          {result.hasNext && page < 9999 && <Link className="text-primary underline" href={`/compras?pagina=${page + 1}`}>Próxima</Link>}
          {result.hasNext && page === 9999 && <span>Limite de páginas atingido.</span>}
        </nav>
      </section>
    </div>
  );
}

export default function PurchasesPage({ searchParams }: { searchParams: Promise<{ pagina?: string | string[] }> }) {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-semibold">Compras</h1>
      <Suspense fallback={<p>Carregando compras...</p>}><PurchasesContent searchParams={searchParams} /></Suspense>
    </main>
  );
}
