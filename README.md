# Headroom Console

Dashboard local para instalar, configurar, iniciar e observar o Headroom AI.

## Recursos

- Health geral do Headroom, proxy e ferramentas locais
- Start, stop e restart do proxy
- Configuração persistida em SQLite
- Integrações nativas com Codex, Claude Code, Copilot e OpenClaw
- Perfis compatíveis com Ollama, DeepSeek e OpenCode
- Logs e métricas em tempo real
- Interface responsiva com light/dark mode
- CLI global `headroom-dashboard`

## Instalação

Pré-requisitos:

- Node.js 20+
- Headroom instalado (`headroom --version`)

```bash
npm install
npm link
headroom-dashboard
```

A console abre em <http://127.0.0.1:4242>.

## Atalho

```bash
headroom-dashboard          # inicia e abre no navegador
headroom-dashboard status   # consulta estado
headroom-dashboard stop     # encerra
```

## Desenvolvimento

```bash
npm run dev
npm run check
npm run build
```

Dados locais ficam em `.data/` e não são versionados.
