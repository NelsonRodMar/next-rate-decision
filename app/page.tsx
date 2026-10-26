import { DecisionPage, decisionMetadata } from "@/components/decision-page";

export const generateMetadata = () => decisionMetadata("fed");

export default function Home() {
  return <DecisionPage bankId="fed" />;
}
