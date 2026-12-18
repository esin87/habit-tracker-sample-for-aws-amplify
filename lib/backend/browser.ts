import { createClient } from "@aws-amplifygen3/backend-client-js";

// Both values are public by design (the publishable key only grants `anon` or the signed-in user,
// with RLS on every table). next.config.ts inlines them at build time.
let client: ReturnType<typeof createClient> | undefined;

/** Browser-only client for sign-in / sign-up / sign-out. Never call during server render. */
export function backend() {
  client ??= createClient(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!, {
    // When the backend is on another host (token mode), keep the session in a first-party
    // `__Host-` cookie on this site, so server components and actions (createServerAuth) see it.
    // On a same-host backend the SDK uses the backend's own httpOnly cookie and ignores this.
    auth: { sessionStore: "cookie" },
  });
  return client;
}
