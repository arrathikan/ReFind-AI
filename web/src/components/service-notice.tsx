import { Activity } from "lucide-react";
import { connection } from "next/server";
import { getServiceStatus, type ServiceState } from "@/lib/service-status";

const messages = {
  online: "The service checks are online.",
  limited: "The API is responding, but some service checks are temporarily unavailable.",
  unavailable: "Live service checks are temporarily unavailable. You can still browse the website.",
};

export function ServiceNotice({ state }: { state: ServiceState | "loading" }) {
  return (
    <section className="service-notice" aria-labelledby="service-title">
      <Activity aria-hidden="true" size={22} />
      <div>
        <h2 id="service-title">Service availability</h2>
        <p role="status">{state === "loading" ? "Checking service availability…" : messages[state]}</p>
      </div>
    </section>
  );
}

export async function LiveServiceNotice() {
  await connection();
  return <ServiceNotice state={await getServiceStatus()} />;
}
