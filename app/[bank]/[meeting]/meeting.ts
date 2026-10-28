import { notFound } from "next/navigation";
import { getSettledMeetings } from "@/lib/accuracy";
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

// Every meeting page and share image is built ahead, so crawlers and social networks
// get ready files; a meeting decided after the build is rendered on its first visit.
export async function meetingParams() {
  const params = await Promise.all(
    BANK_LIST.map(async (bank) => {
      const [next, settled] = await Promise.all([
        getNextDecision(bank.id).catch(() => null),
        getSettledMeetings(bank.id).catch(() => []),
      ]);
      const dates = [
        ...settled.map((s) => s.meeting.decidedAt),
        ...(next ? [next.announcementDate] : []),
      ];
      const keys = new Set(dates.map((date) => meetingKey(bank, date)));
      return [...keys].map((meeting) => ({ bank: bank.id, meeting }));
    }),
  );
  return params.flat();
}
