"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Boxes,
  Cable,
  CircleDollarSign,
  Cpu,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
  TimerReset,
  Workflow,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useDashboard } from "@/hooks/use-dashboard";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

function nested(source: Record<string, unknown> | null, path: string, fallback = 0) {
  let value: unknown = source;
  for (const key of path.split(".")) {
    if (!value || typeof value !== "object") return fallback;
    value = (value as Record<string, unknown>)[key];
  }
  return typeof value === "number" ? value : fallback;
}

export default function DashboardPage() {
  const { data, loading, refresh } = useDashboard();

  async function service(action: "start" | "stop" | "restart") {
    const response = await fetch("/api/service", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const body = await response.json();
    if (!response.ok) toast.error(body.error);
    else toast.success(`Serviço: ${action}`);
    setTimeout(refresh, 700);
  }

  if (loading || !data) {
    return <div className="space-y-5"><Skeleton className="h-24" /><Skeleton className="h-80" /></div>;
  }

  const stats = data.service.stats;
  const requests = nested(stats, "requests.total");
  const tokensSaved = nested(stats, "tokens.saved");
  const savings = nested(stats, "tokens.savings_percent");
  const latency = nested(stats, "latency.average_ms");
  const toolsReady = data.tools.filter((tool) => tool.installed).length;

  return (
    <>
      <PageHeader
        eyebrow="System overview"
        title="Painel de controle"
        description="Saúde, economia e estado operacional do Headroom em uma única superfície local."
        actions={
          <>
            <Button variant="outline" onClick={() => refresh()}>
              <RefreshCw className="size-4" /> Atualizar
            </Button>
            {data.service.running ? (
              <>
                <Button variant="outline" onClick={() => service("restart")}>
                  <TimerReset className="size-4" /> Reiniciar
                </Button>
                <Button variant="destructive" onClick={() => service("stop")}>
                  <Square className="size-4" /> Parar
                </Button>
              </>
            ) : (
              <Button onClick={() => service("start")}>
                <Play className="size-4 fill-current" /> Iniciar proxy
              </Button>
            )}
          </>
        }
      />

      <section className="panel-noise mb-5 rounded-lg border bg-card p-5 shadow-sm md:p-7">
        <div className="relative grid gap-6 lg:grid-cols-[1.2fr_.8fr] lg:items-center">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge variant={data.service.running ? "default" : "destructive"}>
                <span className="mr-1.5 size-1.5 rounded-full bg-current" />
                {data.service.running ? "OPERACIONAL" : "OFFLINE"}
              </Badge>
              <Badge variant="outline">{data.headroom.version ?? "Headroom não detectado"}</Badge>
              {data.service.managed && <Badge variant="secondary">PID {data.service.pid}</Badge>}
            </div>
            <h2 className="max-w-3xl text-2xl font-semibold tracking-[-.03em] md:text-3xl">
              {data.service.running
                ? "O proxy está pronto para otimizar contexto."
                : "O proxy está parado. Inicie para habilitar compressão e métricas."}
            </h2>
            <p className="mt-3 font-mono text-xs text-muted-foreground">
              {data.service.url} · {data.headroom.path ?? "binário ausente"}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border">
            {[
              { label: "Proxy", ok: data.service.running, icon: Activity },
              { label: "Headroom CLI", ok: data.headroom.installed, icon: Cpu },
              { label: "Ferramentas", ok: toolsReady >= 3, icon: Boxes },
              { label: "Configuração", ok: true, icon: ShieldCheck },
            ].map(({ label, ok, icon: Icon }) => (
              <div key={label} className="bg-card p-4">
                <Icon className={`mb-5 size-4 ${ok ? "text-primary" : "text-destructive"}`} />
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 text-sm font-semibold">{ok ? "Saudável" : "Atenção"}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Requisições", value: requests.toLocaleString("pt-BR"), icon: Workflow, sub: "processadas pelo proxy" },
          { label: "Tokens salvos", value: tokensSaved.toLocaleString("pt-BR"), icon: Zap, sub: `${savings.toFixed(1)}% de economia` },
          { label: "Latência média", value: `${latency.toFixed(0)} ms`, icon: Activity, sub: "overhead observado" },
          { label: "Economia estimada", value: `$${nested(stats, "cost.savings_usd").toFixed(2)}`, icon: CircleDollarSign, sub: "USD acumulado" },
        ].map((metric) => (
          <Card key={metric.label}>
            <CardContent className="p-5">
              <div className="mb-7 flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{metric.label}</span>
                <metric.icon className="size-4 text-primary" />
              </div>
              <p className="font-mono text-2xl font-semibold tracking-tight">{metric.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{metric.sub}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Cable className="size-4 text-primary" /> Ecossistema local
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {data.tools.map((tool) => (
                <div key={tool.name} className="rounded-md border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold">{tool.name}</span>
                    <span className={`size-2 rounded-full ${tool.installed ? "bg-primary" : "bg-muted-foreground/35"}`} />
                  </div>
                  <p className="mt-3 truncate font-mono text-[10px] text-muted-foreground">
                    {tool.path ?? "não instalado"}
                  </p>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="mt-4 w-full"
              render={<Link href="/integrations" />}
              nativeButton={false}
            >
              Gerenciar integrações <ArrowRight className="size-4" />
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="size-4 text-primary" /> Eficiência de contexto
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {[
              ["Compressão", nested(stats, "tokens.proxy_savings_percent")],
              ["Cache prefix", nested(stats, "prefix_cache.totals.hit_rate")],
              ["Cobertura", requests ? (nested(stats, "compression.requests_compressed") / requests) * 100 : 0],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <div className="mb-2 flex justify-between text-xs">
                  <span>{String(label)}</span>
                  <span className="font-mono text-muted-foreground">{Number(value).toFixed(1)}%</span>
                </div>
                <Progress value={Math.min(100, Number(value))} />
              </div>
            ))}
            <div className="rounded-md border border-primary/25 bg-primary/5 p-4 text-sm leading-relaxed text-muted-foreground">
              As métricas aparecem depois que um cliente é roteado pelo proxy. Use a página de integrações para configurar Codex, Claude ou provedores compatíveis.
            </div>
          </CardContent>
        </Card>
      </section>
    </>
  );
}
