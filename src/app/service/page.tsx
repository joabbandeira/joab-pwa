"use client";

import { useState } from "react";
import { Activity, Play, RefreshCw, Square, TerminalSquare } from "lucide-react";
import { toast } from "sonner";
import { useDashboard } from "@/hooks/use-dashboard";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ServicePage() {
  const { data, refresh } = useDashboard(2500);
  const [busy, setBusy] = useState(false);

  async function action(name: string) {
    setBusy(true);
    const response = await fetch("/api/service", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: name }),
    });
    const body = await response.json();
    if (response.ok) toast.success(`Ação ${name} concluída`);
    else toast.error(body.error);
    setBusy(false);
    setTimeout(refresh, 700);
  }

  return (
    <>
      <PageHeader
        eyebrow="Runtime"
        title="Gerenciamento do serviço"
        description="Controle o proxy executado por esta console. O processo roda em background e usa a configuração salva no SQLite."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="panel-noise">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="size-5 text-primary" /> Proxy Headroom
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between rounded-md border bg-muted/20 p-5">
              <div>
                <p className="text-sm font-semibold">Estado atual</p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">{data?.service.url}</p>
              </div>
              <Badge variant={data?.service.running ? "default" : "destructive"}>
                {data?.service.running ? "ATIVO" : "PARADO"}
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Button disabled={busy || data?.service.running} onClick={() => action("start")}>
                <Play className="size-4" /> Iniciar
              </Button>
              <Button disabled={busy || !data?.service.running} variant="outline" onClick={() => action("restart")}>
                <RefreshCw className="size-4" /> Reiniciar
              </Button>
              <Button disabled={busy || !data?.service.running} variant="destructive" onClick={() => action("stop")}>
                <Square className="size-4" /> Parar
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><TerminalSquare className="size-5 text-primary" /> Endpoints</CardTitle></CardHeader>
          <CardContent className="space-y-2 font-mono text-xs">
            {["/health", "/readyz", "/stats", "/stats-history", "/metrics"].map((path) => (
              <div key={path} className="flex items-center justify-between rounded-md border px-4 py-3">
                <span>{data?.service.url}{path}</span>
                <span className="text-primary">GET</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
