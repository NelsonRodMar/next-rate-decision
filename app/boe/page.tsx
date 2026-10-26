import { DecisionPage, decisionMetadata } from "@/components/decision-page";

export const generateMetadata = () => decisionMetadata("boe");

export default function BankOfEngland() {
  return <DecisionPage bankId="boe" />;
}
