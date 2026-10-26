import { DecisionPage, decisionMetadata } from "@/components/decision-page";

export const generateMetadata = () => decisionMetadata("boj");

export default function BankOfJapan() {
  return <DecisionPage bankId="boj" />;
}
