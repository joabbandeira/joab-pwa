import { getConfig, saveConfig } from "@/lib/db";

const profiles: Record<string, Partial<ReturnType<typeof getConfig>>> = {
  ollama: {
    backend: "anyllm",
    anyllmProvider: "ollama",
    openaiApiUrl: "http://127.0.0.1:11434/v1",
  },
  deepseek: {
    backend: "anyllm",
    anyllmProvider: "deepseek",
    openaiApiUrl: "https://api.deepseek.com",
  },
  opencode: {
    backend: "anyllm",
    anyllmProvider: "openai",
  },
};

export async function POST(request: Request) {
  const { profile } = (await request.json()) as { profile: string };
  if (!profiles[profile]) return Response.json({ error: "Perfil inválido." }, { status: 400 });
  const config = { ...getConfig(), ...profiles[profile] };
  saveConfig(config);
  return Response.json({ ok: true, config });
}
