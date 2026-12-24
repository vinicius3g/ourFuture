import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { PasswordForm } from "@/modules/auth/components/password-form";

async function PasswordContent({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  await connection();
  const [{ convite }, supabase] = await Promise.all([searchParams, createClient()]);
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const invitationId = z.uuid().safeParse(convite);
  return <PasswordForm invitationId={invitationId.success ? invitationId.data : undefined} />;
}

export default function PasswordPage({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Definir senha</h1>
      <Suspense fallback={<p>Carregando...</p>}>
        <PasswordContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
