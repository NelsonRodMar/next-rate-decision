import { DecisionPage, decisionMetadata } from "@/components/decision-page";

export const generateMetadata = () => decisionMetadata("ecb");

export default function EuropeanCentralBank() {
  return <DecisionPage bankId="ecb" />;
}
