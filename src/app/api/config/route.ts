import { getConfig, saveConfig } from "@/lib/db";
import type { HeadroomConfig } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(getConfig());
}

export async function PUT(request: Request) {
  const config = (await request.json()) as HeadroomConfig;
  saveConfig(config);
  return Response.json({ ok: true, config });
}
