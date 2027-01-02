import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DeleteGuestButton, GuestForm } from "@/modules/guests/components/forms";
import { countPeople, guestSides } from "@/modules/guests/schemas";
import { loadGuests } from "@/modules/guests/service";

const card = "space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6";

async function GuestsContent() {
  await connection();
  const result = await loadGuests();
  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "no-household") redirect("/ambiente");
  if (result.kind === "error") return <p role="alert">{result.message}</p>;
  const { guests } = result;
  return (
    <div className="space-y-8">
      <section className={card}>
        <h2 className="text-xl font-semibold">Novo convidado</h2>
        <p className="text-sm text-muted-foreground">A lista é compartilhada com os membros do ambiente.</p>
        <GuestForm />
      </section>
      <section className={card}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">Lista de convidados</h2>
          <p className="text-sm text-muted-foreground">
            {guests.length} {guests.length === 1 ? "convite" : "convites"} · {countPeople(guests)} {countPeople(guests) === 1 ? "pessoa" : "pessoas"}
          </p>
        </div>
        {guests.length === 0 ? <p>Nenhum convidado cadastrado.</p> : (
          <ul className="divide-y">
            {guests.map((guest) => (
              <li key={guest.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium break-words">{guest.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {guestSides[guest.side]} · {guest.companions === 0 ? "sem acompanhantes" : `${guest.companions} ${guest.companions === 1 ? "acompanhante" : "acompanhantes"}`}
                  </p>
                </div>
                <DeleteGuestButton id={guest.id} name={guest.name} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function GuestsPage() {
  return (
    <main className="space-y-6">
      <header>
        <p className="text-sm font-medium text-primary">Casamento</p>
        <h1 className="text-3xl font-semibold">Convidados</h1>
      </header>
      <Suspense fallback={<p>Carregando convidados...</p>}><GuestsContent /></Suspense>
    </main>
  );
}
