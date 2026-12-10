"use client";

import { useEffect, useState } from "react";

export function SignOut() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      const { url } = await response.json() as { url: string };
      window.location.assign(url);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return <>
    <button type="button" className="text-link" onClick={() => void signOut()} disabled={busy}>
      {busy ? "Signing out…" : "Sign out"}
    </button>
    {failed && <p role="alert">Sign-out could not finish. Please try again.</p>}
  </>;
}

export function RefreshSession() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void fetch("/auth/refresh", { method: "POST" }).then((response) => {
      window.location.replace(response.ok ? "/profile" : "/profile?auth=expired");
    }, () => setFailed(true));
  }, []);

  return <p role="status">{failed ? "Couldn’t renew the session. Reload this page to try again." : "Renewing your session…"}</p>;
}
