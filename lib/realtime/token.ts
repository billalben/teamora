import { z } from "zod";

/** Long enough to open a socket, too short to be worth stealing. */
export const TOKEN_LIFETIME_MS = 60_000;

const claimsSchema = z.object({
  room: z.string(),
  userId: z.string(),
  issuedAt: z.number(),
});

export type RoomClaims = z.infer<typeof claimsSchema>;

const encoder = new TextEncoder();

function importKey(secret: string, usage: "sign" | "verify") {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);
}

function toBase64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function fromBase64Url(value: string) {
  return Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0));
}

/**
 * Lets one user into one room. The app signs it after checking access, and the
 * Worker, which has no database, trusts nothing else about a connection.
 */
export async function createRoomToken(secret: string, claims: Omit<RoomClaims, "issuedAt">, now = Date.now()) {
  const payload = toBase64Url(encoder.encode(JSON.stringify({ ...claims, issuedAt: now } satisfies RoomClaims)));
  const signature = await crypto.subtle.sign("HMAC", await importKey(secret, "sign"), encoder.encode(payload));

  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

/** Returns the claims, or null when the token is forged, expired or for another room. */
export async function verifyRoomToken(
  secret: string,
  token: string,
  room: string,
  now = Date.now()
): Promise<RoomClaims | null> {
  try {
    const [payload, signature] = token.split(".");
    const isValid = await crypto.subtle.verify(
      "HMAC",
      await importKey(secret, "verify"),
      fromBase64Url(signature),
      encoder.encode(payload)
    );

    if (!isValid) return null;

    const claims = claimsSchema.parse(JSON.parse(new TextDecoder().decode(fromBase64Url(payload))));
    const isExpired = now - claims.issuedAt > TOKEN_LIFETIME_MS;

    return claims.room === room && !isExpired ? claims : null;
  } catch {
    return null;
  }
}
