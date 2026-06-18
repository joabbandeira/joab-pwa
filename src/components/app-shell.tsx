"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpenText,
  Cable,
  ChartNoAxesCombined,
  Command,
  FileTerminal,
  Gauge,
  Menu,
  Settings2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";

const items = [
  { href: "/", label: "Visão geral", icon: Gauge },
  { href: "/service", label: "Serviço", icon: Activity },
  { href: "/config", label: "Configuração", icon: Settings2 },
  { href: "/integrations", label: "Integrações", icon: Cable },
  { href: "/metrics", label: "Métricas", icon: ChartNoAxesCombined },
  { href: "/logs", label: "Logs", icon: FileTerminal },
  { href: "/help", label: "Ajuda", icon: BookOpenText },
];

function Navigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_3px_0_0_var(--primary)]"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
              mobile && "py-3",
            )}
          >
            <item.icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[248px_1fr]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r bg-sidebar/95 backdrop-blur md:flex md:flex-col">
        <div className="flex h-18 items-center gap-3 border-b px-5">
          <div className="grid size-9 place-items-center rounded-md border border-primary/40 bg-primary/10 text-primary">
            <Command className="size-5" />
          </div>
          <div>
            <p className="font-semibold tracking-tight">HEADROOM</p>
            <p className="font-mono text-[10px] uppercase tracking-[.22em] text-muted-foreground">
              operations console
            </p>
          </div>
        </div>
        <div className="flex-1 p-3">
          <Navigation />
        </div>
        <div className="border-t p-4">
          <div className="rounded-md border bg-background/60 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
              <span className="size-2 rounded-full bg-primary status-pulse" />
              LOCAL FIRST
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Configurações e telemetria permanecem nesta máquina.
            </p>
          </div>
        </div>
      </aside>
      <div className="md:col-start-2">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/85 px-4 backdrop-blur-xl md:px-7">
          <div className="flex items-center gap-2 md:hidden">
            <Sheet>
              <SheetTrigger render={<Button variant="ghost" size="icon" />}>
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-4">
                <SheetTitle className="mb-6 flex items-center gap-2">
                  <Command className="size-5 text-primary" /> Headroom Console
                </SheetTitle>
                <Navigation mobile />
              </SheetContent>
            </Sheet>
            <span className="font-semibold">Headroom</span>
          </div>
          <div className="hidden items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <span className="size-1.5 rounded-full bg-primary" />
            localhost / secure control plane
          </div>
          <ThemeToggle />
        </header>
        <main className="mx-auto w-full max-w-[1600px] p-4 md:p-7">{children}</main>
      </div>
    </div>
  );
}
