import { RefreshSession, SignOut } from "@/components/session-actions";
import { getUserProfile, needsRenewal, readWebSession } from "@/lib/auth";
import { getAuthConfig } from "@/lib/auth-config";

export const metadata = { title: "Profile", robots: { index: false, follow: false } };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  const config = getAuthConfig();
  const session = await readWebSession(config);
  const renewal = session && needsRenewal(session);
  const profile = session && !renewal ? await getUserProfile(session) : null;
  const { auth } = await searchParams;
  const message = auth === "failed" ? "Sign-in could not finish. Please try again."
    : auth === "expired" ? "Your session has expired. Sign in again to continue."
    : auth === "logout" ? "You’re signed out here. The identity provider could not confirm sign-out." : null;

  return (
    <div className="shell page-stack">
      <header className="page-intro"><h1>Profile</h1></header>
      <section className="reading-panel">
        {message && <p role="status">{message}</p>}
        {renewal ? <RefreshSession /> : profile?.state === "signed-in" ? (
          <><h2>{profile.data.display_name}</h2><SignOut /></>
        ) : session ? (
          <>
            <p role="status">{profile?.state === "denied" ? "This session cannot access your profile." : "Your profile is temporarily unavailable."}</p>
            <SignOut />
          </>
        ) : (
          <>
            <h2>Guest</h2>
            {config ? (
              <div className="account-links">
                <a className="text-link" href={new URL("/auth/sign-in", config.site).href}>Sign in</a>
                <a className="text-link" href={new URL("/auth/register", config.site).href}>Create account</a>
              </div>
            ) : <p>Account sign-in is temporarily unavailable.</p>}
          </>
        )}
      </section>
    </div>
  );
}
