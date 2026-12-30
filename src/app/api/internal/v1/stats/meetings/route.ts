import { countMeetingsByDay } from "@/lib/events";
import { refuseCaller } from "@/lib/internal-auth";

/** Created meetings for each of the last `days` days in Seoul. Today is the last day. */
export async function GET(req: Request) {
  const refusal = await refuseCaller(req);
  if (refusal) return refusal;
  const headers = { "cache-control": "no-store" };
  const input = new URL(req.url).searchParams.get("days") ?? "30";
  const count = /^\d{1,3}$/.test(input) ? Number(input) : 0;
  if (count < 1 || count > 366) {
    return Response.json({ error: "days must be a whole number from 1 to 366" }, { status: 400, headers });
  }
  const days = await countMeetingsByDay(count);
  const meetings = days.reduce((sum, d) => sum + d.meetings, 0);
  return Response.json({ timeZone: "Asia/Seoul", totals: { meetings }, days }, { headers });
}
