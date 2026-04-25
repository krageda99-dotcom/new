import { NextResponse } from "next/server";
import {
  createSessionToken,
  oauthStateCookieName,
  sessionCookieName,
  sessionMaxAgeSeconds
} from "@/lib/auth";
import { DiscordSessionUser } from "@/lib/types";

export const dynamic = "force-dynamic";

type DiscordUserResponse = {
  id: string;
  username: string;
  global_name?: string | null;
  avatar?: string | null;
  email?: string | null;
};

function appOrigin(request: Request) {
  return process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
}

function cookieValue(request: Request, name: string) {
  return request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim().split("="))
    .find(([key]) => key === name)?.[1];
}

function avatarUrl(user: DiscordUserResponse) {
  if (!user.avatar) return undefined;
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = cookieValue(request, oauthStateCookieName);

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/?login=failed", appOrigin(request)));
  }

  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: "Discord login is not configured." }, { status: 500 });
  }

  const redirectUri = `${appOrigin(request)}/api/auth/discord/callback`;
  const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri
    }),
    cache: "no-store"
  });

  if (!tokenResponse.ok) {
    return NextResponse.redirect(new URL("/?login=failed", appOrigin(request)));
  }

  const token = (await tokenResponse.json()) as { access_token: string };
  const userResponse = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: "no-store"
  });

  if (!userResponse.ok) {
    return NextResponse.redirect(new URL("/?login=failed", appOrigin(request)));
  }

  const discordUser = (await userResponse.json()) as DiscordUserResponse;
  const user: DiscordSessionUser = {
    id: discordUser.id,
    username: discordUser.global_name || discordUser.username,
    email: discordUser.email || "",
    avatarUrl: avatarUrl(discordUser)
  };

  const response = NextResponse.redirect(new URL("/#subscribe", appOrigin(request)));
  response.cookies.delete(oauthStateCookieName);
  response.cookies.set(sessionCookieName, createSessionToken(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionMaxAgeSeconds
  });
  return response;
}
