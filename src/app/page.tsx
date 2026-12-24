export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-6 text-stone-900">
      <AuthReturnRedirect />
      <div className="max-w-xl space-y-5">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
          Our Future
        </p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Planejando nosso futuro, juntos.
        </h1>
        <p className="text-lg leading-relaxed text-stone-600">
          Estamos construindo um espaço privado para organizar finanças, metas
          e projetos compartilhados.
        </p>
        <p className="text-sm text-stone-500">
          A aplicação está em desenvolvimento. Os módulos do MVP ainda não
          estão disponíveis.
        </p>
        <Link href="/login" className="inline-block rounded bg-emerald-800 px-5 py-3 text-white">
          Entrar
        </Link>
      </div>
    </main>
  );
}
import Link from "next/link";
import { AuthReturnRedirect } from "@/modules/auth/components/auth-return";

