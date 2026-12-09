import { MessageCircle } from "lucide-react-native";
import { EmptyState, Lead, Page } from "@/components/ui";

export default function MessagesScreen() {
  return (
    <Page>
      <Lead title="Messages" description="Coordinate item recovery through planned private conversations." />
      <EmptyState icon={MessageCircle} title="No conversations yet" description="Private messaging is in development." />
    </Page>
  );
}
