import { refuseCaller } from "@/lib/internal-auth";

export async function GET(req: Request) {
  return (await refuseCaller(req)) ?? Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
