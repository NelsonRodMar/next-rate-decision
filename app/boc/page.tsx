import { DecisionPage, decisionMetadata } from "@/components/decision-page";

export const generateMetadata = () => decisionMetadata("boc");

export default function BankOfCanada() {
  return <DecisionPage bankId="boc" />;
}
