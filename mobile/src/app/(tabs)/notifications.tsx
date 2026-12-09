import { BellOff } from "lucide-react-native";
import { EmptyState, Lead, Page } from "@/components/ui";

export default function NotificationsScreen() {
  return (
    <Page safeTop tabScreen>
      <Lead title="Notifications" description="Follow updates about possible matches and your recovery activity." />
      <EmptyState icon={BellOff} title="No notifications yet" description="Opt-in alerts are in development. When available, they’ll appear here." />
    </Page>
  );
}
