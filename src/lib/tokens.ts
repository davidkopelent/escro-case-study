import { createHash, randomBytes } from "node:crypto";

/** 32 random bytes, URL-safe. Only the hash is stored in the database. */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const PARTY_LINK_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export function partyLinkPath(token: string): string {
  return `/formular/${token}`;
}
