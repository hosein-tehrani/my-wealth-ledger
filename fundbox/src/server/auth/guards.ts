import { getCurrentUser, type SessionUser } from "./session";

/** Server-component friendly session read (no throw). */
export async function requireUserOrNull(): Promise<SessionUser | null> {
  return getCurrentUser();
}
