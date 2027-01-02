import { AppNav } from "@/components/layout/app-nav";
import { Brand } from "@/components/layout/brand";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-muted/40 md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 z-10 min-w-0 border-b bg-background/95 px-4 py-3 backdrop-blur md:h-screen md:border-r md:border-b-0 md:px-3 md:py-6">
        <div className="mb-3 px-1 md:mb-6 md:px-3">
          <Brand href="/dashboard" />
        </div>
        <AppNav />
      </aside>
      <div className="mx-auto w-full max-w-5xl min-w-0 px-4 py-6 sm:px-8 sm:py-10">{children}</div>
    </div>
  );
}
