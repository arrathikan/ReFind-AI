import { ShieldCheck } from "lucide-react-native";
import { Card, Copy, IconTile, Lead, Page } from "@/components/ui";

export default function PrivacyScreen() {
  return (
    <Page>
      <Lead title="Privacy" description="These principles will guide how ReFind AI handles reports and ownership evidence." />
      <Card tinted>
        <IconTile icon={ShieldCheck} />
        <Copy variant="title">Share only what recovery needs</Copy>
        <Copy>We plan to show approximate locations and limited item details publicly, and to keep personal contact details and ownership evidence private.</Copy>
      </Card>
      <Card>
        <Copy variant="title">This version</Copy>
        <Copy>The app saves only an onboarding completion preference on the device. Report submissions and account forms are in development. A finalized production privacy policy is not yet available.</Copy>
      </Card>
    </Page>
  );
}
