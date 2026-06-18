"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Pause, Play, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function LogsPage() {
  const [logs, setLogs] = useState("");
  const [paused, setPaused] = useState(false);
  const [lines, setLines] = useState(500);
  const bottomRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/logs?lines=${lines}`, { cache: "no-store" });
    const data = await response.json();
    setLogs(data.logs);
  }, [lines]);

  useEffect(() => {
    const initial = setTimeout(refresh, 0);
    if (paused) return;
    const timer = setInterval(refresh, 1600);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [paused, refresh]);

  useEffect(() => {
    if (!paused) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs, paused]);

  function download() {
    const blob = new Blob([logs], { type: "text/plain" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `headroom-${new Date().toISOString()}.log`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      <PageHeader
        eyebrow="Runtime stream"
        title="Logs do serviço"
        description="Saída combinada do processo Headroom gerenciado por esta console, atualizada em tempo real."
        actions={
          <>
            <Button variant="outline" onClick={() => setPaused((v) => !v)}>
              {paused ? <Play className="size-4" /> : <Pause className="size-4" />} {paused ? "Continuar" : "Pausar"}
            </Button>
            <Button variant="outline" onClick={refresh}><RefreshCw className="size-4" /> Atualizar</Button>
            <Button variant="outline" onClick={download}><Download className="size-4" /> Exportar</Button>
          </>
        }
      />
      <Card className="overflow-hidden border-zinc-800 bg-[#0b0e0c] text-zinc-200">
        <CardHeader className="flex-row items-center justify-between border-b border-zinc-800 py-3">
          <CardTitle className="font-mono text-xs font-normal text-zinc-400">.data/headroom-service.log</CardTitle>
          <div className="flex items-center gap-2">
            <select value={lines} onChange={(e) => setLines(Number(e.target.value))} className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-[10px]">
              <option value={200}>200 linhas</option><option value={500}>500 linhas</option><option value={1000}>1000 linhas</option><option value={2000}>2000 linhas</option>
            </select>
            <Badge variant="outline" className="border-zinc-700 text-zinc-400">{paused ? "PAUSADO" : "LIVE"}</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-260px)] min-h-[440px]">
            <pre className="whitespace-pre-wrap break-all p-5 font-mono text-[11px] leading-5 text-zinc-300">
              {logs || "Nenhum log disponível. Inicie o proxy para começar."}
              <div ref={bottomRef} />
            </pre>
          </ScrollArea>
        </CardContent>
      </Card>
    </>
  );
}
