import { Brand } from "@/components/brand";
import { Action, Card, Copy, Lead, Page } from "@/components/ui";

export default function AboutScreen() {
  return (
    <Page>
      <Brand />
      <Lead title="About ReFind AI" description="We’re building a way for people who lose items and people who find them to reconnect." />
      <Card>
        <Copy variant="title">Why we’re building it</Copy>
        <Copy>Reports often get scattered across noticeboards and group chats. ReFind AI plans to bring those details together and suggest potential matches with a private recovery process.</Copy>
      </Card>
      <Action href="/onboarding" label="Explore the Recovery Process" variant="outline" />
    </Page>
  );
}
