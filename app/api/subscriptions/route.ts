import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { assertDiscordGuildMember } from "@/lib/discord";
import { assertRateLimit, requestIp } from "@/lib/rate-limit";
import { createSubscription } from "@/lib/store";
import { validateSubscriptionInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertRateLimit(`subscribe:${requestIp(request)}`, 8, 60_000);
    const user = getSessionFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Sign in with Discord before submitting payment." }, { status: 401 });
    }

    await assertDiscordGuildMember(user.id);
    const body = await request.json();
    const input = validateSubscriptionInput(body, user);
    const subscription = await createSubscription(input);
    return NextResponse.json({ subscription }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not submit subscription." },
      { status: 400 }
    );
  }
}
