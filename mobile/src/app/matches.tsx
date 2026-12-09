import { Sparkles } from "lucide-react-native";
import { EmptyState, Lead, Page } from "@/components/ui";

export default function MatchesScreen() {
  return (
    <Page>
      <Lead title="AI Matches" description="Potential matches will compare descriptions, photos, and approximate locations." />
      <EmptyState icon={Sparkles} title="No matches to review" description="AI matching is in development. A future match will suggest an item for human review." />
    </Page>
  );
}
