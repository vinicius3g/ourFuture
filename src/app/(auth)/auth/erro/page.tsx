import Link from "next/link";

export default function AuthErrorPage() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">Não foi possível confirmar o acesso</h1>
      <p>O link pode ser inválido ou ter expirado. Solicite um novo convite ou recuperação de senha.</p>
      <Link href="/login" className="text-primary underline">Voltar para o login</Link>
    </main>
  );
}
