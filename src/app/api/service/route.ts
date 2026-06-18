import { restartProxy, startProxy, stopProxy } from "@/lib/headroom";

export async function POST(request: Request) {
  const { action } = (await request.json()) as { action: string };
  try {
    if (action === "start") return Response.json(await startProxy());
    if (action === "stop") return Response.json(await stopProxy());
    if (action === "restart") return Response.json(await restartProxy());
    return Response.json({ error: "Ação inválida." }, { status: 400 });
  } catch (cause) {
    return Response.json(
      { error: cause instanceof Error ? cause.message : "Falha no serviço." },
      { status: 500 },
    );
  }
}
