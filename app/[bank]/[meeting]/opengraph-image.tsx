import {
  pendingImage,
  resultImage,
  shareImage,
  shareImageSize,
} from "@/components/share-image";
import { loadMeeting, meetingParams, type MeetingParams } from "./meeting";

export const alt = "Rate decision";
export const size = shareImageSize;
export const contentType = "image/png";

export const generateStaticParams = meetingParams;

// The live forecast until the decision, then the result.
export default async function Image({ params }: { params: MeetingParams }) {
  const { bankId, meeting, page } = await loadMeeting(params);
  if (page.status === "upcoming") return shareImage(bankId);
  if (page.status === "decided") return resultImage(bankId, page.meeting, page.forecast);
  return pendingImage(bankId, meeting);
}
