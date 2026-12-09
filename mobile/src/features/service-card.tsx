import { useQuery } from "@tanstack/react-query";
import { Activity } from "lucide-react-native";
import { Action, Card, Copy, IconTile, Loading } from "@/components/ui";
import { getServiceStatus } from "@/lib/service-status";

const messages = {
  online: "The service checks are online.",
  limited: "The API is responding. Some service checks are temporarily unavailable.",
  unavailable: "Service checks are temporarily unavailable. The app is still available to browse.",
};

export function ServiceCard() {
  const { data, isFetching, refetch } = useQuery({
    queryKey: ["service-availability"],
    queryFn: getServiceStatus,
    networkMode: "always",
  });
  return (
    <Card tinted>
      <IconTile icon={Activity} />
      <Copy variant="title">Service availability</Copy>
      {isFetching ? <Loading label="Checking service availability…" /> :
        <Copy accessibilityLiveRegion="polite">{messages[data ?? "unavailable"]}</Copy>}
      <Action label="Check Again" onPress={() => { void refetch(); }} disabled={isFetching} variant="outline" />
    </Card>
  );
}
