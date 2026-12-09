import { Search } from "lucide-react-native";
import { Action, EmptyState, Lead, Page } from "@/components/ui";

export default function SearchScreen() {
  return (
    <Page safeTop tabScreen>
      <Lead title="Search" description="Search will help you discover lost or found items by their details and approximate location." />
      <EmptyState icon={Search} title="Search is in development" description="Live reports will appear here in a future release." />
      <Action label="Explore AI Matches" href="/matches" variant="outline" />
    </Page>
  );
}
