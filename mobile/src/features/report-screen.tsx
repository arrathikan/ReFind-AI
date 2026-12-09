import { HandHeart, ScanSearch } from "lucide-react-native";
import { Card, Copy, EmptyState, Lead, Page } from "@/components/ui";

const planned = [
  "Photos and camera capture",
  "Written description, voice recording, or video",
  "Item category and identifying characteristics",
  "Approximate location and date and time",
  "Private evidence for ownership verification",
];

export function ReportScreen({ kind }: { kind: "lost" | "found" }) {
  const lost = kind === "lost";
  return (
    <Page>
      <Lead
        title={lost ? "Report Lost Item" : "Report Found Item"}
        description={lost ? "Describe what went missing so a future report can help reach the finder." :
          "Share what you found so a future report can help return it to its owner."}
      />
      <EmptyState
        icon={lost ? ScanSearch : HandHeart}
        title="Reporting is in development"
        description="This screen does not accept submissions or ask for device permissions."
      />
      <Card>
        <Copy variant="title">Planned report details</Copy>
        {planned.map((detail) => <Copy key={detail}>• {detail}</Copy>)}
      </Card>
    </Page>
  );
}
