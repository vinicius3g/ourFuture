import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { AcceptInvitation, HouseholdInvite, HouseholdSetup, SignOut } from "@/modules/household/components/household-forms";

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
        {invitation.success ? <AcceptInvitation invitationId={invitation.data} /> : <HouseholdSetup />}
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
  return (
    <div className="space-y-8">
      <h2 className="text-xl font-medium">{parsedHousehold.data.name}</h2>
      <nav className="flex flex-wrap gap-4 text-sm" aria-label="Navegação principal">
        <Link className="text-emerald-800 underline" href="/dashboard">Dashboard</Link>
        <Link className="text-emerald-800 underline" href="/financeiro">Financeiro</Link>
        <Link className="text-emerald-800 underline" href="/projetos">Projetos</Link>
        <Link className="text-emerald-800 underline" href="/compras">Compras</Link>
        <Link className="text-emerald-800 underline" href="/metas">Metas</Link>
      </nav>
      <section>
        <h3 className="font-semibold">Membros</h3>
        <ul className="list-inside list-disc">
          {parsedMembers.data.map((member) => (
            <li key={member.user_id}>{member.user_id === user.id ? "Você" : "Parceiro(a)"} — {member.role === "owner" ? "responsável" : "membro"}</li>
          ))}
        </ul>
      </section>
      {membership.data.role === "owner" && parsedMembers.data.length < 2 && <HouseholdInvite />}
      <SignOut />
    </div>
  );
}

export default function HouseholdPage({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  return (
    <main className="mx-auto max-w-lg space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Nosso ambiente</h1>
      <Suspense fallback={<p>Carregando...</p>}>
        <HouseholdContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
