import { recentCommands } from "@/lib/db";
import { runAllowedCommand } from "@/lib/headroom";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(recentCommands());
}

export async function POST(request: Request) {
  const { action } = (await request.json()) as { action: string };
  try {
    return Response.json(await runAllowedCommand(action));
  } catch (cause) {
    return Response.json(
      { error: cause instanceof Error ? cause.message : "Falha no comando." },
      { status: 500 },
    );
  }
}
