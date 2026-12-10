import { getMobileIssuer } from "@/lib/auth-config";
import { createMobileSession, SessionExpired } from "@/lib/auth-session";

function storage(initial: string | null = null) {
  let token = initial;
  return {
    read: jest.fn(async () => token),
    write: jest.fn(async (value: string) => { token = value; }),
    clear: jest.fn(async () => { token = null; }),
  };
}

it("stores only a refresh token and serializes refresh across concurrent callers", async () => {
  const state = storage("old-refresh");
  const renew = jest.fn(async () => ({ accessToken: "access", refreshToken: "new-refresh", expiresIn: 60 }));
  const session = createMobileSession(state, renew, () => 1_000);
  expect(await Promise.all([session.accessToken(), session.accessToken()])).toEqual(["access", "access"]);
  expect(renew).toHaveBeenCalledTimes(1);
  expect(state.write).toHaveBeenCalledWith("new-refresh");
  expect(await session.signOut()).toBe("new-refresh");
  expect(await session.accessToken()).toBeNull();
  expect(state.clear).toHaveBeenCalledTimes(1);
});

it("restores new grants, clears rejected refresh tokens and keeps them during outages", async () => {
  const state = storage();
  let now = 1_000;
  const renew = jest.fn().mockRejectedValueOnce(new Error("temporarily offline"))
    .mockRejectedValueOnce(new SessionExpired());
  const session = createMobileSession(state, renew, () => now);
  await session.signIn({ accessToken: "access", refreshToken: "refresh", expiresIn: 30 });
  now += 31_000;
  await expect(session.accessToken()).rejects.toThrow("temporarily offline");
  expect(await state.read()).toBe("refresh");
  expect(await session.accessToken()).toBeNull();
  expect(await state.read()).toBeNull();
});

it("permits only the fixed realm over trusted transport", () => {
  expect(getMobileIssuer("http://10.0.2.2:8080/realms/refind-ai", true)).toMatch(/^http:/);
  expect(getMobileIssuer("http://10.0.2.2:8080/realms/refind-ai", false)).toBeNull();
  expect(getMobileIssuer("http://public.test/realms/refind-ai", true)).toBeNull();
  expect(getMobileIssuer("https://identity.example.test/realms/master", true)).toBeNull();
  expect(getMobileIssuer("https://identity.example.test/realms/refind-ai", false)).toMatch(/^https:/);
});
