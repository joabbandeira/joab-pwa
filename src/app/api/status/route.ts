import { snapshot } from "@/lib/headroom";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await snapshot());
}
