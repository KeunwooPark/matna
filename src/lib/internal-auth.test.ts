import assert from "node:assert/strict";
import { test } from "node:test";
import { createLocalJWKSet, createRemoteJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTPayload, type JWTVerifyGetKey } from "jose";
import { refuseCaller } from "./internal-auth.ts";
import { SITE_URL } from "./site.ts";

const google = await generateKeyPair("RS256");
const stranger = await generateKeyPair("RS256");
const keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(google.publicKey)), kid: "k1", alg: "RS256" }] });

const now = Math.floor(Date.now() / 1000);
const good = { iss: "https://accounts.google.com", aud: new URL(SITE_URL).origin, sub: "123", exp: now + 600 };

const sign = (claims: JWTPayload, key = google.privateKey) =>
  new SignJWT(claims).setProtectedHeader({ alg: "RS256", kid: "k1" }).sign(key);

async function status(authorization?: string, keySet: JWTVerifyGetKey = keys) {
  const req = new Request("http://localhost/", { headers: authorization ? { authorization } : {} });
  return (await refuseCaller(req, keySet))?.status ?? 200;
}

test("lets an allowed caller in", async () => {
  process.env.INTERNAL_API_CALLERS = "999, 123";
  assert.equal(await status(`Bearer ${await sign(good)}`), 200);
});

test("replies 403 to a caller that is not on the list", async () => {
  process.env.INTERNAL_API_CALLERS = "999";
  assert.equal(await status(`Bearer ${await sign(good)}`), 403);
  for (const empty of ["", ","]) {
    process.env.INTERNAL_API_CALLERS = empty;
    assert.equal(await status(`Bearer ${await sign(good)}`), 403);
    assert.equal(await status(`Bearer ${await sign({ ...good, sub: "" })}`), 403);
  }
  delete process.env.INTERNAL_API_CALLERS;
  assert.equal(await status(`Bearer ${await sign(good)}`), 403);
});

test("replies 401 to a bad token", async () => {
  process.env.INTERNAL_API_CALLERS = "123";
  const token = await sign(good);
  const unsigned = `${Buffer.from('{"alg":"none"}').toString("base64url")}.${token.split(".")[1]}.`;
  const bad = {
    "no header": undefined,
    "other scheme": `Basic ${token}`,
    garbage: "Bearer abc",
    unsigned: `Bearer ${unsigned}`,
    "other signer": `Bearer ${await sign(good, stranger.privateKey)}`,
    "other issuer": `Bearer ${await sign({ ...good, iss: "https://example.com" })}`,
    "other audience": `Bearer ${await sign({ ...good, aud: "https://example.com" })}`,
    expired: `Bearer ${await sign({ ...good, exp: now - 60 })}`,
    "no exp": `Bearer ${await sign({ ...good, exp: undefined })}`,
    "no sub": `Bearer ${await sign({ ...good, sub: undefined })}`,
  };
  for (const [name, header] of Object.entries(bad)) assert.equal(await status(header), 401, name);
});

test("does not blame the token when the keys do not load", async () => {
  const down = createRemoteJWKSet(new URL("http://127.0.0.1:1/"));
  await assert.rejects(status(`Bearer ${await sign(good)}`, down));
});
