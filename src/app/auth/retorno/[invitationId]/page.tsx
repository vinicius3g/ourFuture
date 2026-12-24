import { Suspense } from "react";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AuthReturnForm } from "@/modules/auth/components/auth-return";

async function InvitationReturn({ params }: { params: Promise<{ invitationId: string }> }) {
  const { invitationId } = await params;
  if (!z.uuid().safeParse(invitationId).success) redirect("/auth/erro");
  return <AuthReturnForm invitationId={invitationId} />;
}

export default function InvitationReturnPage({ params }: { params: Promise<{ invitationId: string }> }) {
  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Confirmar acesso</h1>
      <Suspense fallback={<p>Carregando...</p>}>
        <InvitationReturn params={params} />
      </Suspense>
    </main>
  );
}
