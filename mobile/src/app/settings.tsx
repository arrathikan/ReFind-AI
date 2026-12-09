import { Action, Card, Copy, Lead, Page } from "@/components/ui";
import { ServiceCard } from "@/features/service-card";

export default function SettingsScreen() {
  return (
    <Page>
      <Lead title="Settings" description="Review app information and check service availability." />
      <ServiceCard />
      <Card>
        <Copy variant="title">Getting started</Copy>
        <Copy>You can revisit the introduction any time.</Copy>
        <Action href="/onboarding" label="View Onboarding" variant="quiet" />
      </Card>
      <Action href="/about" label="About ReFind AI" variant="outline" />
      <Action href="/privacy" label="Privacy Principles" variant="outline" />
    </Page>
  );
}
