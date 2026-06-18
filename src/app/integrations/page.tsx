"use client";

import { useState } from "react";
import {
  Bot,
  Box,
  Braces,
  CheckCircle2,
  CircleDotDashed,
  CloudCog,
  Code2,
  Copy,
  FileCog,
  GitBranch,
  Info,
  PlugZap,
  Power,
  RotateCcw,
  Route,
  Terminal,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { useDashboard } from "@/hooks/use-dashboard";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const native = [
  {
    id: "codex",
    name: "Codex",
    icon: Braces,
    action: "init-codex",
    command: "headroom init -g codex",
    description: "Instala hooks e registra o proxy como provider do Codex.",
    changes: "Atualiza a configuração global do Codex, habilita hooks e aponta o provider para 127.0.0.1:8787/v1.",
    next: "Inicie o proxy e feche/reabra o Codex. Novas sessões passam pelo Headroom.",
  },
  {
    id: "claude",
    name: "Claude Code",
    icon: Bot,
    action: "init-claude",
    command: "headroom init -g claude",
    description: "Configura hooks, marketplace, MCP e roteamento Anthropic.",
    changes: "Grava configuração global do Claude Code e registra recursos do Headroom para o cliente.",
    next: "Inicie o proxy e reinicie o Claude Code. Confira /metrics após uma nova conversa.",
  },
  {
    id: "copilot",
    name: "GitHub Copilot",
    icon: GitBranch,
    action: "init-copilot",
    command: "headroom init -g copilot",
    description: "Configura hooks, ambiente do usuário e roteamento do Copilot CLI.",
    changes: "Aplica variáveis persistentes no usuário e instala a integração do Copilot.",
    next: "Conclua o login OAuth se solicitado, inicie o proxy e reinicie o Copilot CLI.",
  },
  {
    id: "openclaw",
    name: "OpenClaw",
    icon: PlugZap,
    action: "init-openclaw",
    command: "headroom init -g openclaw",
    description: "Instala o plugin Headroom e configura o context engine.",
    changes: "Instala/configura o plugin, valida a configuração e reinicia ou inicia o gateway quando possível.",
    next: "Confirme o plugin com openclaw plugins inspect headroom e observe os logs.",
  },
];

const compatible = [
  {
    id: "ollama",
    name: "Ollama",
    icon: Box,
    description: "Configura anyllm/ollama e o endpoint OpenAI-compatible local.",
    env: "OPENAI_BASE_URL=http://127.0.0.1:8787/v1",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    icon: CloudCog,
    description: "Configura anyllm/deepseek. A chave continua em DEEPSEEK_API_KEY.",
    env: "DEEPSEEK_API_KEY=... OPENAI_BASE_URL=http://127.0.0.1:8787/v1",
  },
  {
    id: "opencode",
    name: "OpenCode",
    icon: Code2,
    description: "Compatibilidade por endpoint OpenAI. Não existe init nativo nesta versão do Headroom.",
    env: "OPENAI_BASE_URL=http://127.0.0.1:8787/v1 opencode",
  },
];

export default function IntegrationsPage() {
  const { data } = useDashboard();
  const [busy, setBusy] = useState<string | null>(null);

  async function command(action: string, id: string) {
    setBusy(id);
    const response = await fetch("/api/commands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const body = await response.json();
    if (response.ok) toast.success("Integração configurada");
    else toast.error(body.error);
    setBusy(null);
  }

  async function profile(id: string) {
    setBusy(id);
    const response = await fetch("/api/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: id }),
    });
    if (response.ok) toast.success("Perfil aplicado. Reinicie o proxy.");
    else toast.error("Não foi possível aplicar o perfil.");
    setBusy(null);
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    toast.success("Comando copiado");
  }

  return (
    <>
      <PageHeader
        eyebrow="Client routing"
        title="Integrações"
        description="Configure clientes para enviarem suas novas sessões através do proxy Headroom desta máquina."
      />

      <Card className="panel-noise mb-8 border-primary/30 bg-primary/[.035]">
        <CardContent className="grid gap-5 p-5 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-center lg:p-6">
          {[
            { number: "01", title: "Inicializar", body: "Grava hooks e provider no cliente escolhido.", icon: FileCog },
            { number: "02", title: "Iniciar o proxy", body: "Suba o serviço Headroom na porta configurada.", icon: Power },
            { number: "03", title: "Reabrir o cliente", body: "Somente novas sessões carregam a configuração.", icon: RotateCcw },
          ].map((step, index) => (
            <div className="contents" key={step.number}>
              <div className="flex gap-4">
                <div className="grid size-10 shrink-0 place-items-center rounded-md border border-primary/30 bg-primary/10">
                  <step.icon className="size-4 text-primary" />
                </div>
                <div>
                  <p className="font-mono text-[10px] font-semibold tracking-widest text-primary">{step.number}</p>
                  <p className="mt-1 text-sm font-semibold">{step.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </div>
              {index < 2 && <Route className="hidden size-4 text-border lg:block" />}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="mb-6 flex items-start gap-3 rounded-md border border-amber-500/25 bg-amber-500/[.06] p-4">
        <Info className="mt-0.5 size-4 shrink-0 text-amber-500" />
        <p className="text-sm leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Inicializar não inicia o proxy.</strong>{" "}
          A ação altera a configuração global do cliente na sua conta de usuário. Depois, inicie o proxy na página Serviço e reabra o cliente.
        </p>
      </div>

      <div className="mb-8">
        <div className="mb-4 flex items-center gap-2">
          <Wrench className="size-4 text-primary" />
          <h2 className="text-sm font-semibold uppercase tracking-wider">Integrações nativas</h2>
          <Badge variant="secondary">Headroom 0.26</Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {native.map((item) => {
            const detected = data?.tools.find((tool) => tool.name === item.id)?.installed;
            return (
              <Card key={item.id} className="flex flex-col">
                <CardHeader>
                  <div className="mb-5 flex items-center justify-between">
                    <div className="grid size-10 place-items-center rounded-md border bg-primary/10 text-primary"><item.icon className="size-5" /></div>
                    <Badge variant={detected ? "default" : "outline"}>{detected ? "CLI ENCONTRADO" : "CLI AUSENTE"}</Badge>
                  </div>
                  <CardTitle>{item.name}</CardTitle>
                  <CardDescription className="min-h-14 leading-relaxed">{item.description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto">
                  <div className="mb-4 space-y-3 border-l-2 border-primary/25 pl-3 text-xs leading-relaxed">
                    <div>
                      <p className="font-semibold text-foreground">O que muda</p>
                      <p className="mt-1 text-muted-foreground">{item.changes}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">Depois faça isto</p>
                      <p className="mt-1 text-muted-foreground">{item.next}</p>
                    </div>
                  </div>
                  <div className="mb-3 rounded-md bg-muted p-3 font-mono text-[11px]">{item.command}</div>
                  <Button className="w-full" disabled={busy === item.id || !detected} onClick={() => command(item.action, item.id)}>
                    <Terminal className="size-4" /> Configurar nesta máquina
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-center gap-2">
          <CircleDotDashed className="size-4 text-primary" />
          <h2 className="text-sm font-semibold uppercase tracking-wider">Perfis compatíveis</h2>
          <Badge variant="outline">via anyllm / base URL</Badge>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {compatible.map((item) => {
            const detected = data?.tools.find((tool) => tool.name === item.id)?.installed;
            return (
              <Card key={item.id}>
                <CardHeader>
                  <div className="mb-4 flex items-center justify-between">
                    <item.icon className="size-6 text-primary" />
                    {detected ? <CheckCircle2 className="size-4 text-primary" /> : <Badge variant="outline">compatível</Badge>}
                  </div>
                  <CardTitle>{item.name}</CardTitle>
                  <CardDescription className="leading-relaxed">{item.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="mb-3 flex items-start gap-2 rounded-md border bg-muted/30 p-3 font-mono text-[10px] leading-relaxed">
                    <code className="flex-1 break-all">{item.env}</code>
                    <Button size="icon" variant="ghost" className="size-7 shrink-0" onClick={() => copy(item.env)}><Copy className="size-3.5" /></Button>
                  </div>
                  <Button variant="outline" className="w-full" disabled={busy === item.id} onClick={() => profile(item.id)}>
                    Aplicar configuração do proxy
                  </Button>
                  <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                    Isto configura o Headroom; não modifica automaticamente o cliente.
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
