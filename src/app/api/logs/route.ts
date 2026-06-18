import { readServiceLogs } from "@/lib/headroom";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const lines = Number(new URL(request.url).searchParams.get("lines") || 300);
  return Response.json({ logs: readServiceLogs(Math.min(lines, 2000)) });
}
