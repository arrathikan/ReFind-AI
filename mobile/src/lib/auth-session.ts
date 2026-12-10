export type TokenGrant = { accessToken: string; refreshToken?: string; expiresIn?: number };
export type RefreshStorage = {
  read: () => Promise<string | null>;
  write: (token: string) => Promise<void>;
  clear: () => Promise<void>;
};

export class SessionExpired extends Error {}

export function createMobileSession(
  storage: RefreshStorage,
  renew: (refreshToken: string) => Promise<TokenGrant>,
  now = Date.now,
) {
  let access: { token: string; expiresAt: number } | undefined;
  let pending: Promise<unknown> = Promise.resolve();

  function serialize<T>(operation: () => Promise<T>): Promise<T> {
    const result = pending.then(operation);
    pending = result.catch(() => undefined);
    return result;
  }

  async function save(grant: TokenGrant) {
    const { accessToken, refreshToken, expiresIn } = grant;
    if (!accessToken || !refreshToken || expiresIn === undefined || !Number.isFinite(expiresIn) || expiresIn <= 0) {
      throw new SessionExpired("A rotating refresh token and positive lifetime are required.");
    }
    await storage.write(refreshToken);
    access = { token: accessToken, expiresAt: now() + expiresIn * 1000 };
    return access.token;
  }

  return {
    signIn: (grant: TokenGrant) => serialize(() => save(grant)),
    accessToken: () => serialize(async () => {
      if (access && access.expiresAt > now() + 10_000) return access.token;
      const token = await storage.read();
      if (!token) return null;
      try {
        return await save(await renew(token));
      } catch (error) {
        if (error instanceof SessionExpired) {
          access = undefined;
          await storage.clear();
          return null;
        }
        throw error;
      }
    }),
    signOut: () => serialize(async () => {
      access = undefined;
      const token = await storage.read();
      await storage.clear();
      return token;
    }),
  };
}
