import { AuthForm } from "@/modules/auth/components/auth-form";

export default function RecoveryPage() {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-semibold">Recuperar acesso</h1>
      <AuthForm mode="recovery" />
    </main>
  );
}
