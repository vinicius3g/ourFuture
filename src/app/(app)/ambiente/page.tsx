import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { AcceptInvitation, HouseholdInvite, HouseholdSetup, SignOut } from "@/modules/household/components/household-forms";

const card = "space-y-3 rounded-xl border bg-card p-5 shadow-sm sm:p-6";

async function HouseholdContent({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  await connection();
  const [{ convite }, supabase] = await Promise.all([searchParams, createClient()]);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data, error } = await supabase.from("household_members").select("household_id, role").eq("user_id", user.id).maybeSingle();
  if (error) {
    console.error("Falha ao consultar ambiente:", error.code);
    return <><p role="alert">Não foi possível consultar o ambiente. Verifique a configuração do banco.</p><SignOut /></>;
  }
  const membership = z.object({ household_id: z.uuid(), role: z.enum(["owner", "member"]) }).nullable().safeParse(data);
  if (!membership.success) {
    console.error("Resposta inválida ao consultar ambiente.");
    return <><p role="alert">Não foi possível consultar o ambiente.</p><SignOut /></>;
  }

  const invitation = z.uuid().safeParse(convite);
  if (!membership.data) {
    return (
      <div className="space-y-8">
        <section className={card}>
          {invitation.success ? <AcceptInvitation invitationId={invitation.data} /> : (
            <>
              <h2 className="text-xl font-semibold">Criar ambiente</h2>
              <p className="text-sm text-muted-foreground">Crie o ambiente compartilhado do casal. Depois você poderá convidar seu parceiro ou parceira.</p>
              <HouseholdSetup />
            </>
          )}
        </section>
        <SignOut />
      </div>
    );
  }

  const householdId = membership.data.household_id;
  const [household, members] = await Promise.all([
    supabase.from("households").select("name").eq("id", householdId).single(),
    supabase.from("household_members").select("user_id, role").eq("household_id", householdId),
  ]);
  if (household.error || members.error) {
    console.error("Falha ao consultar dados do ambiente:", household.error?.code ?? members.error?.code);
    return <><p role="alert">Não foi possível carregar os dados do ambiente.</p><SignOut /></>;
  }
  const parsedHousehold = z.object({ name: z.string() }).safeParse(household.data);
  const parsedMembers = z.array(z.object({ user_id: z.uuid(), role: z.enum(["owner", "member"]) })).safeParse(members.data);
  if (!parsedHousehold.success || !parsedMembers.success) {
    console.error("Resposta inválida ao consultar dados do ambiente.");
    return <><p role="alert">Não foi possível carregar os dados do ambiente.</p><SignOut /></>;
  }
  const isOwner = membership.data.role === "owner";
  const isFull = parsedMembers.data.length >= 2;
  return (
    <div className="space-y-8">
      <section className={card}>
        <h2 className="text-xl font-semibold">{parsedHousehold.data.name}</h2>
        <h3 className="font-semibold">Membros</h3>
        <ul className="list-inside list-disc">
          {parsedMembers.data.map((member) => (
            <li key={member.user_id}>{member.user_id === user.id ? "Você" : "Parceiro(a)"} — {member.role === "owner" ? "responsável" : "membro"}</li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          Cada pessoa participa de um único ambiente, por isso não é possível criar outro.
        </p>
      </section>
      <section className={card}>
        <h2 className="text-xl font-semibold">Adicionar membro</h2>
        {isFull ? (
          <p className="text-sm text-muted-foreground">O ambiente já tem dois membros, o limite do casal.</p>
        ) : isOwner ? (
          <>
            <p className="text-sm text-muted-foreground">Envie um convite por e-mail para seu parceiro ou parceira.</p>
            <HouseholdInvite />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Somente o responsável pelo ambiente pode enviar convites.</p>
        )}
      </section>
      <SignOut />
    </div>
  );
}

export default function HouseholdPage({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-semibold">Nosso ambiente</h1>
      <Suspense fallback={<p>Carregando...</p>}>
        <HouseholdContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
