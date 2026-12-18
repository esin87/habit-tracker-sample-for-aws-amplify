import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { TZ_COOKIE } from "@/lib/constants";
import { isValidTimeZone, todayKey } from "@/lib/dates";

/** Injected by Amplify into every deployment of an app with a backend. */
export function backendConfig() {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

/** The signed-in user's session, read from the request's backend session cookie. */
const getSession = cache(async () => {
  const cfg = backendConfig();
  if (!cfg) return null;
  const auth = createServerAuth({
    baseUrl: `${cfg.url}/auth`,
    publishableKey: cfg.key,
    cookies: await cookies(),
  });
  const { data } = await auth.getSession();
  return data.session;
});

/**
 * A Data API client that acts as the signed-in user (their JWT), so every query is filtered by
 * row level security. Returns null when signed out. Never uses service_role.
 */
export async function userDb() {
  const cfg = backendConfig();
  const session = await getSession();
  if (!cfg || !session) return null;
  const db = createClient(cfg.url, cfg.key, { webTokenProvider: () => session.access_token });
  return { db, user: session.user };
}

/** "Today" in the browser's time zone (sent as a cookie), so days roll over at local midnight. */
export async function userToday(): Promise<string> {
  const tz = (await cookies()).get(TZ_COOKIE)?.value;
  return todayKey(tz && isValidTimeZone(tz) ? tz : undefined);
}
