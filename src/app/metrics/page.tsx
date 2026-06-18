"use client";

import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, DatabaseZap, DollarSign, Gauge, RefreshCw, Zap } from "lucide-react";
import { useDashboard } from "@/hooks/use-dashboard";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function value(source: Record<string, unknown> | null, path: string) {
  let current: unknown = source;
  for (const part of path.split(".")) {
    if (!current || typeof current !== "object") return 0;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "number" ? current : 0;
}

type Point = { time: string; saved: number; requests: number; latency: number };

export default function MetricsPage() {
  const { data, refresh } = useDashboard(2500);
  const [history, setHistory] = useState<Point[]>([]);
  const stats = data?.service.stats ?? null;

  useEffect(() => {
    if (!data) return;
    // This effect intentionally samples an external telemetry stream.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHistory((current) => [
      ...current.slice(-39),
      {
        time: new Date(data.timestamp).toLocaleTimeString("pt-BR", { minute: "2-digit", second: "2-digit" }),
        saved: value(stats, "tokens.saved"),
        requests: value(stats, "requests.total"),
        latency: value(stats, "latency.average_ms"),
      },
    ]);
  }, [data?.timestamp]); // eslint-disable-line react-hooks/exhaustive-deps

  const cards = useMemo(() => [
    ["Input tokens", value(stats, "tokens.input").toLocaleString("pt-BR"), Gauge],
    ["Output tokens", value(stats, "tokens.output").toLocaleString("pt-BR"), Activity],
    ["Tokens salvos", value(stats, "tokens.saved").toLocaleString("pt-BR"), Zap],
    ["Cache hits", value(stats, "requests.cached").toLocaleString("pt-BR"), DatabaseZap],
    ["Economia USD", `$${value(stats, "cost.savings_usd").toFixed(3)}`, DollarSign],
  ] as const, [stats]);

  return (
    <>
      <PageHeader
        eyebrow="Live telemetry"
        title="Métricas em tempo real"
        description="Amostras coletadas a cada 2,5 segundos dos endpoints locais /stats e /health."
        actions={<Button variant="outline" onClick={refresh}><RefreshCw className="size-4" /> Atualizar</Button>}
      />
      <div className="mb-5 flex items-center gap-2">
        <span className={`size-2 rounded-full ${data?.service.running ? "bg-primary status-pulse" : "bg-destructive"}`} />
        <span className="font-mono text-xs text-muted-foreground">{data?.service.running ? "STREAMING LIVE" : "AGUARDANDO PROXY"}</span>
        <Badge variant="outline">2.5s</Badge>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, metric, Icon]) => (
          <Card key={label}>
            <CardContent className="p-5">
              <Icon className="mb-6 size-4 text-primary" />
              <p className="font-mono text-xl font-semibold">{metric}</p>
              <p className="mt-1 text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <MetricChart title="Tokens salvos acumulados" data={history} dataKey="saved" color="var(--primary)" />
        <MetricChart title="Latência média (ms)" data={history} dataKey="latency" color="var(--chart-2)" />
        <MetricChart title="Requisições acumuladas" data={history} dataKey="requests" color="var(--chart-3)" wide />
      </div>
    </>
  );
}

function MetricChart({
  title,
  data,
  dataKey,
  color,
  wide,
}: {
  title: string;
  data: Point[];
  dataKey: keyof Point;
  color: string;
  wide?: boolean;
}) {
  return (
    <Card className={wide ? "xl:col-span-2" : ""}>
      <CardHeader><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`fill-${String(dataKey)}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.35} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" />
            <YAxis tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" width={42} />
            <Tooltip
              contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12 }}
            />
            <Area type="monotone" dataKey={dataKey} stroke={color} fill={`url(#fill-${String(dataKey)})`} strokeWidth={2} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
