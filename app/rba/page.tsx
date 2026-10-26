import { DecisionPage, decisionMetadata } from "@/components/decision-page";

export const generateMetadata = () => decisionMetadata("rba");

export default function ReserveBankOfAustralia() {
  return <DecisionPage bankId="rba" />;
}
