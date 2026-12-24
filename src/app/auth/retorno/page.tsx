import { AuthReturnForm } from "@/modules/auth/components/auth-return";

export default function AuthReturnPage() {
  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Confirmar acesso</h1>
      <AuthReturnForm />
    </main>
  );
}
