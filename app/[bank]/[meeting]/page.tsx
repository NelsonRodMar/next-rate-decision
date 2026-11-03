import type { Metadata } from "next";
import { DecisionPage, decisionMetadata } from "@/components/decision-page";
import { PendingPage, ResultPage, resultMetadata } from "@/components/result-page";
import { BANKS } from "@/lib/banks";
import { monthLabel } from "@/lib/meeting-path";
import { loadMeeting, meetingParams, type MeetingParams } from "./meeting";

export const generateStaticParams = meetingParams;

export async function generateMetadata({ params }: { params: MeetingParams }): Promise<Metadata> {
  const { bankId, meeting, page } = await loadMeeting(params);
  if (page.status === "upcoming") return decisionMetadata(bankId, meeting);
  if (page.status === "decided") {
    return resultMetadata(bankId, meeting, page.meeting, page.forecast);
  }
  return {
    title: { absolute: `${BANKS[bankId].shortName} Rate Decision, ${monthLabel(meeting)}` },
    robots: { index: false },
  };
}

// A single meeting: live like the bank's page until the decision, then its result.
export default async function Meeting({ params }: { params: MeetingParams }) {
  const { bankId, meeting, page } = await loadMeeting(params);
  if (page.status === "upcoming") return <DecisionPage bankId={bankId} meeting={meeting} />;
  if (page.status === "decided") {
    return (
      <ResultPage
        bankId={bankId}
        meetingKey={meeting}
        meeting={page.meeting}
        forecast={page.forecast}
        odds={page.odds}
      />
    );
  }
  return <PendingPage bankId={bankId} meeting={meeting} />;
}
