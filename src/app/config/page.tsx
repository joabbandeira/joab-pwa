"use client";

import { useEffect, useState } from "react";
import { Database, Gauge, Network, Save, Shield, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { HeadroomConfig } from "@/lib/types";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-5 rounded-md border bg-muted/15 p-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/20";

export default function ConfigPage() {
  const [config, setConfig] = useState<HeadroomConfig | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/config").then((response) => response.json()).then(setConfig);
  }, []);

  function patch<K extends keyof HeadroomConfig>(key: K, value: HeadroomConfig[K]) {
    setConfig((current) => (current ? { ...current, [key]: value } : current));
  }

  async function save() {
    if (!config) return;
    setSaving(true);
    const response = await fetch("/api/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
    if (response.ok) toast.success("Configuração salva. Reinicie o proxy para aplicar.");
    else toast.error("Falha ao salvar.");
    setSaving(false);
  }

  if (!config) return null;

  return (
    <>
      <PageHeader
        eyebrow="Configuration matrix"
        title="Configuração do Headroom"
        description="Parâmetros persistidos localmente no SQLite. Mudanças entram em vigor após reiniciar o serviço."
        actions={<Button onClick={save} disabled={saving}><Save className="size-4" /> Salvar configuração</Button>}
      />

      <Tabs defaultValue="runtime">
        <TabsList className="mb-5 h-auto w-full justify-start overflow-x-auto p-1">
          <TabsTrigger value="runtime">Runtime</TabsTrigger>
          <TabsTrigger value="optimization">Otimização</TabsTrigger>
          <TabsTrigger value="memory">Memória</TabsTrigger>
          <TabsTrigger value="network">Rede</TabsTrigger>
          <TabsTrigger value="observability">Observabilidade</TabsTrigger>
        </TabsList>

        <TabsContent value="runtime">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Gauge className="size-4 text-primary" /> Processo</CardTitle></CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2">
                <Field label="Host"><Input value={config.host} onChange={(e) => patch("host", e.target.value)} /></Field>
                <Field label="Porta"><Input type="number" value={config.port} onChange={(e) => patch("port", Number(e.target.value))} /></Field>
                <Field label="Workers"><Input type="number" min={1} value={config.workers} onChange={(e) => patch("workers", Number(e.target.value))} /></Field>
                <Field label="Modo">
                  <select className={selectClass} value={config.mode} onChange={(e) => patch("mode", e.target.value as "token" | "cache")}>
                    <option value="token">token — máxima compressão</option>
                    <option value="cache">cache — estabilidade de prefixo</option>
                  </select>
                </Field>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Network className="size-4 text-primary" /> Backend</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <Field label="Backend principal" hint="Use anyllm para Ollama, DeepSeek e outros provedores compatíveis.">
                  <select className={selectClass} value={config.backend} onChange={(e) => patch("backend", e.target.value)}>
                    {["anthropic", "anyllm", "openrouter", "bedrock", "litellm-openai", "litellm-vertex"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </Field>
                <Field label="Provider anyllm">
                  <select className={selectClass} value={config.anyllmProvider} onChange={(e) => patch("anyllmProvider", e.target.value)}>
                    {["openai", "anthropic", "ollama", "deepseek", "mistral", "groq", "gemini"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </Field>
                <Field label="Região"><Input value={config.region} onChange={(e) => patch("region", e.target.value)} /></Field>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="optimization">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Sparkles className="size-4 text-primary" /> Pipeline de otimização</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              <Toggle label="Otimização" description="Ativa a compressão do contexto antes do upstream." checked={config.optimize} onChange={(v) => patch("optimize", v)} />
              <Toggle label="Cache semântico" description="Reutiliza respostas equivalentes quando seguro." checked={config.cache} onChange={(v) => patch("cache", v)} />
              <Toggle label="Kompress ML" description="Compressão semântica com modelo ONNX local." checked={config.kompress} onChange={(v) => patch("kompress", v)} />
              <Toggle label="Code-aware" description="Ativa compressão baseada em AST; requer extra code." checked={config.codeAware} onChange={(v) => patch("codeAware", v)} />
              <Toggle label="Code graph" description="Indexa e acompanha o workspace atual." checked={config.codeGraph} onChange={(v) => patch("codeGraph", v)} />
              <Toggle label="Interceptar tool results" description="Otimiza resultados de ferramentas, ainda opt-in." checked={config.interceptToolResults} onChange={(v) => patch("interceptToolResults", v)} />
              <Toggle label="CCR retrieve tool" description="Injeta ferramenta para recuperar conteúdo comprimido." checked={config.ccrInjectTool} onChange={(v) => patch("ccrInjectTool", v)} />
              <Toggle label="Marcadores CCR" description="Adiciona hashes de recuperação ao conteúdo." checked={config.ccrMarker} onChange={(v) => patch("ccrMarker", v)} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="memory">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Database className="size-4 text-primary" /> Memória persistente</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Toggle label="Memory" description="Ativa armazenamento e recuperação de memórias." checked={config.memory} onChange={(v) => patch("memory", v)} />
                <Toggle label="Live learning" description="Aprende padrões de erro, recuperação e preferências." checked={config.learn} onChange={(v) => patch("learn", v)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Escopo e recuperação</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <Field label="Particionamento">
                  <select className={selectClass} value={config.memoryStorage} onChange={(e) => patch("memoryStorage", e.target.value as HeadroomConfig["memoryStorage"])}>
                    <option value="project">project — isolado por workspace</option>
                    <option value="user">user — isolado por usuário</option>
                    <option value="global">global — banco compartilhado</option>
                  </select>
                </Field>
                <Field label="Top K de memórias"><Input type="number" min={1} max={100} value={config.memoryTopK} onChange={(e) => patch("memoryTopK", Number(e.target.value))} /></Field>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="network">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Network className="size-4 text-primary" /> Limites e retry</CardTitle></CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2">
                <Field label="Concorrência máxima"><Input type="number" value={config.limitConcurrency} onChange={(e) => patch("limitConcurrency", Number(e.target.value))} /></Field>
                <Field label="Conexões upstream"><Input type="number" value={config.maxConnections} onChange={(e) => patch("maxConnections", Number(e.target.value))} /></Field>
                <Field label="Keep-alive"><Input type="number" value={config.maxKeepalive} onChange={(e) => patch("maxKeepalive", Number(e.target.value))} /></Field>
                <Field label="Tentativas"><Input type="number" min={1} max={10} value={config.retryMaxAttempts} onChange={(e) => patch("retryMaxAttempts", Number(e.target.value))} /></Field>
                <Field label="Timeout de conexão"><Input type="number" value={config.connectTimeout} onChange={(e) => patch("connectTimeout", Number(e.target.value))} /></Field>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Upstreams customizados</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <Field label="Anthropic URL"><Input placeholder="https://api.anthropic.com" value={config.anthropicApiUrl} onChange={(e) => patch("anthropicApiUrl", e.target.value)} /></Field>
                <Field label="OpenAI URL"><Input placeholder="https://api.openai.com" value={config.openaiApiUrl} onChange={(e) => patch("openaiApiUrl", e.target.value)} /></Field>
                <Field label="Gemini URL"><Input placeholder="URL regional ou proxy" value={config.geminiApiUrl} onChange={(e) => patch("geminiApiUrl", e.target.value)} /></Field>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="observability">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Shield className="size-4 text-primary" /> Privacidade e logs</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Toggle label="Telemetria anônima" description="Permite telemetria anônima do Headroom." checked={config.telemetry} onChange={(v) => patch("telemetry", v)} />
                <Toggle label="Logar mensagens" description="Registra conteúdo completo. Pode conter dados sensíveis." checked={config.logMessages} onChange={(v) => patch("logMessages", v)} />
                <Toggle label="Stateless" description="Desativa gravações locais do proxy." checked={config.stateless} onChange={(v) => patch("stateless", v)} />
                <Toggle label="Rate limit" description="Protege o proxy contra excesso de requisições." checked={config.rateLimit} onChange={(v) => patch("rateLimit", v)} />
                <Toggle label="Tracking de assinatura" description="Consulta uso de assinatura quando disponível." checked={config.subscriptionTracking} onChange={(v) => patch("subscriptionTracking", v)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Orçamento e arquivos</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <Field label="Arquivo JSONL"><Input value={config.logFile} onChange={(e) => patch("logFile", e.target.value)} /></Field>
                <Field label="Budget USD (0 desativa)"><Input type="number" min={0} step=".01" value={config.budget} onChange={(e) => patch("budget", Number(e.target.value))} /></Field>
                <Field label="Período">
                  <select className={selectClass} value={config.budgetPeriod} onChange={(e) => patch("budgetPeriod", e.target.value as HeadroomConfig["budgetPeriod"])}>
                    <option value="hourly">hourly</option><option value="daily">daily</option><option value="monthly">monthly</option>
                  </select>
                </Field>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
