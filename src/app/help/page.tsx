"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenText,
  Cable,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCog,
  Info,
  Keyboard,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const commands = [
  ["Abrir dashboard", "headroom-dashboard"],
  ["Status do dashboard", "headroom-dashboard status"],
  ["Parar dashboard", "headroom-dashboard stop"],
  ["Proxy manual", "headroom proxy"],
  ["Health", "curl http://127.0.0.1:8787/health"],
  ["Métricas", "curl http://127.0.0.1:8787/stats"],
  ["Performance 24h", "headroom perf --hours 24"],
  ["Inicializar Codex global", "headroom init -g codex"],
  ["Inicializar Claude global", "headroom init -g claude"],
  ["Instalar MCP", "headroom mcp install"],
  ["Status persistente", "headroom install status"],
];

const integrationGuide = [
  {
    name: "Codex",
    initialization: "Adiciona o provider Headroom ao config global, aponta para /v1 e habilita hooks.",
    prerequisite: "Codex instalado e autenticado.",
    after: "Inicie o proxy, encerre todas as sessões do Codex e abra uma sessão nova.",
    verify: "O contador requests.total aumenta em Métricas.",
  },
  {
    name: "Claude Code",
    initialization: "Instala hooks, marketplace e registra o roteamento/MCP disponível.",
    prerequisite: "Claude Code instalado e autenticado.",
    after: "Inicie o proxy e reinicie completamente o Claude Code.",
    verify: "Execute headroom mcp status e observe /stats.",
  },
  {
    name: "GitHub Copilot",
    initialization: "Configura hooks e variáveis persistentes para o Copilot CLI.",
    prerequisite: "Copilot CLI instalado; OAuth pode ser solicitado.",
    after: "Conclua o login, inicie o proxy e reinicie o Copilot CLI.",
    verify: "Confira os logs do proxy e uma requisição em /stats.",
  },
  {
    name: "OpenClaw",
    initialization: "Instala o plugin Headroom e seleciona o context engine.",
    prerequisite: "OpenClaw instalado e gateway configurado.",
    after: "A integração tenta reiniciar o gateway; revise a saída do comando.",
    verify: "openclaw plugins inspect headroom",
  },
  {
    name: "Ollama / DeepSeek",
    initialization: "Aplicar perfil muda o backend do proxy; não altera seu aplicativo ou CLI.",
    prerequisite: "Provider disponível e credencial/servidor configurado.",
    after: "Reinicie o proxy e execute o cliente com OPENAI_BASE_URL apontando para /v1.",
    verify: "Veja o provider e modelo em Logs/Métricas.",
  },
  {
    name: "OpenCode",
    initialization: "Não há init nativo; a console prepara apenas o perfil compatível.",
    prerequisite: "OpenCode instalado e provider OpenAI-compatible configurável.",
    after: "Inicie o proxy e abra o OpenCode com OPENAI_BASE_URL=http://127.0.0.1:8787/v1.",
    verify: "Nova atividade aparece nos logs do Headroom.",
  },
];

const configHelp = [
  {
    title: "Token mode vs. cache mode",
    body: "Token prioriza compressão máxima e pode reescrever turnos anteriores. Cache preserva prefixos estáveis para maximizar o cache nativo do provedor. Use token para reduzir contexto; use cache quando o desconto de prefix cache for mais relevante.",
  },
  {
    title: "CCR — Compress, Cache, Retrieve",
    body: "CCR comprime conteúdo grande e mantém o original associado a um hash. O agente pode solicitar o conteúdo completo usando headroom_retrieve. Desative a injeção da ferramenta em clientes que não executam tool calls.",
  },
  {
    title: "Kompress e compressão estrutural",
    body: "Kompress é a camada ML local baseada em ONNX. A compressão estrutural continua disponível quando Kompress está desativado. Desativar evita download e consumo do modelo, mas reduz a capacidade semântica.",
  },
  {
    title: "Memória e isolamento",
    body: "Project cria um banco por workspace e evita vazamento entre projetos. User compartilha por usuário. Global reutiliza um único banco e deve ser usado conscientemente.",
  },
  {
    title: "Live learning",
    body: "Observa padrões recorrentes de erro e recuperação e pode persistir conhecimento em arquivos nativos do agente. Ative somente em ambientes onde essa escrita automática é desejada.",
  },
  {
    title: "Privacidade e log de mensagens",
    body: "O proxy roda localmente. Porém, --log-messages grava prompts e respostas completos no disco. Mantenha desativado quando houver segredos, dados pessoais ou conteúdo sensível.",
  },
  {
    title: "Backends anyllm",
    body: "anyllm permite encaminhar para provedores como Ollama, DeepSeek, Mistral e Groq. A console configura o provider e o upstream; as chaves continuam sendo fornecidas pelas variáveis de ambiente oficiais de cada provedor.",
  },
];

type CommandRun = {
  id: number;
  command: string;
  status: string;
  output: string;
  started_at: string;
  finished_at: string | null;
};

export default function HelpPage() {
  const [history, setHistory] = useState<CommandRun[]>([]);
  useEffect(() => {
    fetch("/api/commands").then((r) => r.json()).then(setHistory);
  }, []);

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    toast.success("Comando copiado");
  }

  return (
    <>
      <PageHeader
        eyebrow="Knowledge base"
        title="Ajuda e referência"
        description="Guia operacional da console, conceitos do Headroom e comandos úteis para diagnóstico."
        actions={
          <Button
            variant="outline"
            render={
              <a href="https://headroom-docs.vercel.app/docs" target="_blank" rel="noreferrer" />
            }
            nativeButton={false}
          >
            Documentação oficial <ExternalLink className="size-4" />
          </Button>
        }
      />

      <Tabs defaultValue="start">
        <TabsList className="mb-5 h-auto w-full justify-start overflow-x-auto p-1">
          <TabsTrigger value="start">Comece aqui</TabsTrigger>
          <TabsTrigger value="integrations">Integrações</TabsTrigger>
          <TabsTrigger value="guide">Arquitetura</TabsTrigger>
          <TabsTrigger value="config">Configurações</TabsTrigger>
          <TabsTrigger value="commands">Comandos</TabsTrigger>
          <TabsTrigger value="history">Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="start">
          <div className="mb-5 rounded-lg border border-primary/30 bg-primary/[.035] p-5 md:p-7">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[.22em] text-primary">Fluxo recomendado</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Da configuração à primeira métrica</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              A integração só funciona quando três peças estão alinhadas: cliente configurado, proxy ativo e uma nova sessão do cliente.
            </p>
            <div className="mt-7 grid gap-3 lg:grid-cols-4">
              {[
                { n: "01", icon: FileCog, title: "Configure o cliente", body: "Em Integrações, escolha Codex, Claude ou outro cliente." },
                { n: "02", icon: Play, title: "Inicie o proxy", body: "Na página Serviço, confirme o estado ATIVO." },
                { n: "03", icon: RotateCcw, title: "Reabra o cliente", body: "Configurações duráveis entram em novas sessões." },
                { n: "04", icon: CheckCircle2, title: "Confirme o tráfego", body: "Métricas e Logs devem registrar a requisição." },
              ].map((step) => (
                <div key={step.n} className="rounded-md border bg-card p-4">
                  <div className="mb-6 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold text-primary">{step.n}</span>
                    <step.icon className="size-4 text-primary" />
                  </div>
                  <p className="text-sm font-semibold">{step.title}</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button render={<Link href="/integrations" />} nativeButton={false}>
                Abrir Integrações <ArrowRight className="size-4" />
              </Button>
              <Button variant="outline" render={<Link href="/service" />} nativeButton={false}>
                Ver Serviço
              </Button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Cable className="size-4 text-primary" /> O que “Inicializar” faz?</CardTitle></CardHeader>
              <CardContent className="space-y-4 text-sm leading-7 text-muted-foreground">
                <p>Executa um comando oficial do Headroom, como <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">headroom init -g codex</code>.</p>
                <ul className="space-y-2">
                  <li className="flex gap-2"><CheckCircle2 className="mt-1.5 size-3.5 shrink-0 text-primary" /> Grava configuração durável no cliente escolhido.</li>
                  <li className="flex gap-2"><CheckCircle2 className="mt-1.5 size-3.5 shrink-0 text-primary" /> Registra hooks, provider e/ou MCP suportados pelo cliente.</li>
                  <li className="flex gap-2"><CheckCircle2 className="mt-1.5 size-3.5 shrink-0 text-primary" /> Usa escopo global do usuário, não apenas o diretório da console.</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="border-amber-500/25">
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="size-4 text-amber-500" /> O que ele não faz?</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm leading-7 text-muted-foreground">
                <p>Não inicia o proxy, não abre automaticamente uma nova sessão do cliente e não cria credenciais de provedor.</p>
                <p>Ollama, DeepSeek e OpenCode usam configuração compatível. Aplicar um perfil prepara o proxy, mas você ainda precisa apontar o cliente para <code className="font-mono text-xs text-foreground">http://127.0.0.1:8787/v1</code>.</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="integrations">
          <Card>
            <CardHeader>
              <CardTitle>O que acontece em cada integração</CardTitle>
              <p className="text-sm text-muted-foreground">Use esta tabela antes de executar a inicialização.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {integrationGuide.map((item) => (
                <div key={item.name} className="rounded-md border">
                  <div className="border-b bg-muted/25 px-4 py-3">
                    <p className="font-semibold">{item.name}</p>
                  </div>
                  <div className="grid gap-4 p-4 text-sm md:grid-cols-2 xl:grid-cols-4">
                    <GuideCell label="O que muda" text={item.initialization} />
                    <GuideCell label="Antes de iniciar" text={item.prerequisite} />
                    <GuideCell label="Próximo passo" text={item.after} />
                    <GuideCell label="Como verificar" text={item.verify} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="guide">
          <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><BookOpenText className="size-5 text-primary" /> Como o sistema funciona</CardTitle></CardHeader>
              <CardContent className="space-y-5 text-sm leading-7 text-muted-foreground">
                <p>A console executa localmente e controla o binário <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">headroom</code> já instalado na máquina. Ela não substitui o Headroom; oferece uma camada visual e persistente de operação.</p>
                <div className="rounded-md border bg-muted/20 p-5 font-mono text-xs leading-6 text-foreground">
                  Cliente AI → Headroom :8787 → Provedor upstream
                  <br />　　　　↘ SQLite / logs / métricas locais
                </div>
                <p>As configurações da console ficam em <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">.data/headroom-console.db</code>. O serviço grava sua saída em <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">.data/headroom-service.log</code>.</p>
              </CardContent>
            </Card>
            <div className="space-y-5">
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Keyboard className="size-4 text-primary" /> Atalho global</CardTitle></CardHeader>
                <CardContent>
                  <p className="mb-4 text-sm text-muted-foreground">Depois de executar <code className="font-mono">npm link</code>, use:</p>
                  <div className="flex items-center gap-2 rounded-md bg-zinc-950 p-3 font-mono text-xs text-zinc-200">
                    <span className="text-primary">$</span><code className="flex-1">headroom-dashboard</code>
                    <Button size="icon" variant="ghost" className="size-7 text-zinc-400" onClick={() => copy("headroom-dashboard")}><Copy className="size-3.5" /></Button>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="size-4 text-primary" /> Segurança</CardTitle></CardHeader>
                <CardContent className="text-sm leading-6 text-muted-foreground">
                  A interface escuta somente em <strong className="text-foreground">127.0.0.1</strong>. As APIs aceitam apenas ações pré-definidas; não existe execução arbitrária de shell pela interface.
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="config">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Info className="size-5 text-primary" /> Conceitos e decisões</CardTitle></CardHeader>
            <CardContent>
              <Accordion>
                {configHelp.map((item, index) => (
                  <AccordionItem key={item.title} value={`item-${index}`}>
                    <AccordionTrigger>{item.title}</AccordionTrigger>
                    <AccordionContent className="max-w-4xl leading-7 text-muted-foreground">{item.body}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="commands">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Terminal className="size-5 text-primary" /> Referência rápida</CardTitle></CardHeader>
            <CardContent className="grid gap-2">
              {commands.map(([label, command]) => (
                <div key={command} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[180px_1fr_auto] sm:items-center">
                  <span className="text-xs font-medium text-muted-foreground">{label}</span>
                  <code className="break-all font-mono text-xs">{command}</code>
                  <Button size="icon" variant="ghost" className="size-8" onClick={() => copy(command)}><Copy className="size-3.5" /></Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader><CardTitle>Comandos executados pela console</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {history.length === 0 && <p className="text-sm text-muted-foreground">Nenhum comando foi executado.</p>}
              {history.map((run) => (
                <div key={run.id} className="rounded-md border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <code className="font-mono text-xs">{run.command}</code>
                    <Badge variant={run.status === "success" ? "default" : run.status === "error" ? "destructive" : "secondary"}>{run.status}</Badge>
                  </div>
                  {run.output && <pre className="mt-3 max-h-52 overflow-auto whitespace-pre-wrap rounded bg-muted p-3 font-mono text-[10px] leading-5">{run.output}</pre>}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}

function GuideCell({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">{label}</p>
      <p className="leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}
