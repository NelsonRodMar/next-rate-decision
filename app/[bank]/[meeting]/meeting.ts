import { notFound } from "next/navigation";
import { BANK_LIST, BANKS, type BankId } from "@/lib/banks";
import { isMeetingKey, meetingKey } from "@/lib/meeting-path";
import { getMeeting } from "@/lib/meetings";
import { getNextDecision } from "@/lib/polymarket";

export type MeetingParams = Promise<{ bank: string; meeting: string }>;

// The page's bank and meeting, or a 404 for anything else under /<word>/<word>.
export async function loadMeeting(params: MeetingParams) {
  const { bank, meeting } = await params;
  if (!Object.hasOwn(BANKS, bank) || !isMeetingKey(meeting)) notFound();
  const bankId = bank as BankId;
  const page = await getMeeting(bankId, meeting);
  if (!page) notFound();
  return { bankId, meeting, page };
}

// Only each bank's next meeting is built ahead, as that's the one being shared. Past
// meetings are built on their first visit and then cached: building them all would
// fetch every market's price history during the build, which fails it whenever
// Polymarket is slow.
export async function meetingParams() {
  const params = await Promise.all(
    BANK_LIST.map(async (bank) => {
      const next = await getNextDecision(bank.id).catch(() => null);
      return next ? [{ bank: bank.id, meeting: meetingKey(bank, next.announcementDate) }] : [];
    }),
  );
  return params.flat();
}
