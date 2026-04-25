import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { DiscordSessionUser } from "./types";

const sessionCookieName = "supscripe_session";
const oauthStateCookieName = "supscripe_oauth_state";
const sessionMaxAgeSeconds = 60 * 60 * 24 * 14;

type SessionPayload = {
  user: DiscordSessionUser;
  exp: number;
};

function secret() {
  const value = process.env.COOKIE_SECRET || process.env.ADMIN_SECRET;
  if (!value || value.length < 24) {
    throw new Error("COOKIE_SECRET must be set to a long random value.");
  }
  return value;
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function createSessionToken(user: DiscordSessionUser) {
  const payload: SessionPayload = {
    user,
    exp: Date.now() + sessionMaxAgeSeconds * 1000
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifySessionToken(token?: string) {
  if (!token) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature || !safeEqual(sign(encoded), signature)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.user?.id || payload.exp < Date.now()) return null;
    return payload.user;
  } catch {
    return null;
  }
}

export function getSessionFromRequest(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const cookies = Object.fromEntries(
    cookieHeader
      .split(";")
      .map((part) => part.trim().split("="))
      .filter(([key, value]) => key && value)
  );
  return verifySessionToken(cookies[sessionCookieName]);
}

export function createOauthState() {
  return randomBytes(32).toString("base64url");
}

export { oauthStateCookieName, sessionCookieName, sessionMaxAgeSeconds };
