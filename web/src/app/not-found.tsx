import Link from "next/link";
import { PageIntro } from "@/components/content";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="shell page-stack">
      <PageIntro title="Page not found">The page may have been moved or the address may be incorrect.</PageIntro>
      <div><Button asChild><Link href="/">Go to homepage</Link></Button></div>
    </div>
  );
}
