import { Action, Lead, Page } from "@/components/ui";

export default function NotFound() {
  return (
    <Page>
      <Lead title="Screen not found" description="The link may be out of date." />
      <Action href="/" label="Go to Home" />
    </Page>
  );
}
