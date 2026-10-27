import { BANKS, type BankId } from "@/lib/banks";
import { getNextDecision } from "@/lib/polymarket";
import { reminderIcs } from "@/lib/reminder";

// /reminder/boj.ics: the bank's next decision as a calendar file. Served as
// text/calendar so iPhones offer to add it to Calendar instead of saving it.
export async function GET(_request: Request, ctx: RouteContext<"/reminder/[file]">) {
  const { file } = await ctx.params;
  const id = file.replace(/\.ics$/, "");
  if (!file.endsWith(".ics") || !Object.hasOwn(BANKS, id)) {
    return new Response("Not found", { status: 404 });
  }
  const bank = BANKS[id as BankId];
  const d = await getNextDecision(bank.id);
  return new Response(reminderIcs(bank, d), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${bank.id}-rate-decision.ics"`,
    },
  });
}
