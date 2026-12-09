"use client";

import { PageIntro } from "@/components/content";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="shell page-stack">
      <PageIntro title="This page couldn’t load">Please try opening it again.</PageIntro>
      <div><Button type="button" onClick={reset}>Try again</Button></div>
    </div>
  );
}
