import { describe, expect, it } from "vitest";
import { createRoomToken, TOKEN_LIFETIME_MS, verifyRoomToken } from "@/lib/realtime/token";

const secret = "a-secret";
const claims = { room: "channel-1", userId: "user-é" };

describe("room tokens", () => {
  it("carry the user into the room they were issued for", async () => {
    const token = await createRoomToken(secret, claims, 1_000);

    expect(await verifyRoomToken(secret, token, "channel-1", 1_000)).toEqual({ ...claims, issuedAt: 1_000 });
  });

  it("are refused in another room, after expiry, or with another secret", async () => {
    const token = await createRoomToken(secret, claims, 1_000);

    expect(await verifyRoomToken(secret, token, "channel-2", 1_000)).toBeNull();
    expect(await verifyRoomToken(secret, token, "channel-1", 1_001 + TOKEN_LIFETIME_MS)).toBeNull();
    expect(await verifyRoomToken("other", token, "channel-1", 1_000)).toBeNull();
  });

  it("are refused when tampered with or malformed", async () => {
    const [, signature] = (await createRoomToken(secret, claims, 1_000)).split(".");
    const forged = btoa(JSON.stringify({ ...claims, userId: "admin", issuedAt: 1_000 }));

    for (const token of [`${forged}.${signature}`, forged, `${forged}.`, "", ".", "%%%.%%%"]) {
      expect(await verifyRoomToken(secret, token, "channel-1", 1_000)).toBeNull();
    }
  });
});
