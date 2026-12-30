import "server-only";
import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from "jose";
import { SITE_URL } from "./site.ts";

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/**
 * Checks the Google ID token of a service that calls the private API. Returns the reply to send
 * when the check fails, or null when the caller is allowed. Each route in /api/internal must call it first.
 */
export async function refuseCaller(req: Request, keys: JWTVerifyGetKey = googleKeys): Promise<Response | null> {
  const token = /^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
  if (!token) return refuse(401);
  let sub: string | undefined;
  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ["RS256"],
      issuer: "https://accounts.google.com",
      audience: new URL(SITE_URL).origin,
      requiredClaims: ["exp", "sub"],
    });
    sub = payload.sub;
  } catch (err) {
    // A failure to load Google's keys says nothing about the token, so it becomes a 500.
    const badToken =
      err instanceof errors.JOSEError &&
      !["ERR_JWKS_TIMEOUT", "ERR_JWKS_INVALID", "ERR_JOSE_GENERIC"].includes(err.code);
    if (badToken) return refuse(401);
    throw err;
  }
  // Numeric `sub` values, separated by commas. No value means that no caller is allowed.
  const allowed = (process.env.INTERNAL_API_CALLERS ?? "").split(",").map((s) => s.trim());
  return sub && allowed.includes(sub) ? null : refuse(403);
}

function refuse(status: 401 | 403) {
  const error = status === 401 ? "unauthorized" : "forbidden";
  return Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
}
