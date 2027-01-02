export default function Home() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-muted/40 px-6 py-12">
      <AuthReturnRedirect />
      <div className="w-full max-w-xl space-y-5 rounded-2xl border bg-card p-8 shadow-sm sm:p-10">
        <Brand />
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Planejando nosso futuro, juntos.
        </h1>
        <p className="text-lg leading-relaxed text-muted-foreground">
          Estamos construindo um espaço privado para organizar finanças, metas
          e projetos compartilhados.
        </p>
        <p className="text-sm text-muted-foreground">
          A aplicação está em desenvolvimento. Os módulos do MVP ainda não
          estão disponíveis.
        </p>
        <Link href="/login" className="inline-block rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground transition-colors hover:bg-primary/90">
          Entrar
        </Link>
      </div>
    </main>
  );
}
import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { AuthReturnRedirect } from "@/modules/auth/components/auth-return";

