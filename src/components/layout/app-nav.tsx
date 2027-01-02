"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { FolderKanban, Heart, LayoutDashboard, ShoppingCart, Target, Users, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { InstallApp } from "@/modules/pwa/components/install-app";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/metas", label: "Metas", icon: Target },
  { href: "/projetos", label: "Projetos", icon: FolderKanban },
  { href: "/compras", label: "Compras", icon: ShoppingCart },
  { href: "/convidados", label: "Convidados", icon: Heart },
  { href: "/ambiente", label: "Ambiente", icon: Users },
] as const;

export function AppNav() {
  return (
    <div className="space-y-3">
      <Suspense fallback={<NavLinks pathname={null} />}>
        <CurrentNavLinks />
      </Suspense>
      <InstallApp />
    </div>
  );
}

function CurrentNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Navegação principal" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
