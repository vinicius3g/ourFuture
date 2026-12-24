import { AuthForm } from "@/modules/auth/components/auth-form";

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Entrar no Our Future</h1>
      <AuthForm mode="login" />
    </main>
  );
}
