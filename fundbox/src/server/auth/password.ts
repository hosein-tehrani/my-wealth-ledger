import { hash, verify } from "@node-rs/argon2";

/**
 * Argon2id password hashing (spec §51). Plaintext passwords are never stored,
 * logged, or returned.
 */
const OPTIONS = {
  // argon2id is the default algorithm in @node-rs/argon2
  memoryCost: 19_456, // 19 MiB — OWASP baseline
  timeCost: 2,
  parallelism: 1,
} as const;

export function hashPassword(plain: string): Promise<string> {
  return hash(plain, OPTIONS);
}

export async function verifyPassword(digest: string, plain: string): Promise<boolean> {
  try {
    return await verify(digest, plain);
  } catch {
    return false;
  }
}
