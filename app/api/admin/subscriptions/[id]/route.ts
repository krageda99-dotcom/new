import { NextResponse } from "next/server";
import { assignDiscordRole } from "@/lib/discord";
import { assertRateLimit, requestIp } from "@/lib/rate-limit";
import { getSubscription, updateSubscriptionStatus } from "@/lib/store";
import { assertAdmin, getAdminSecretFromHeader } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    assertRateLimit(`admin-action:${requestIp(request)}`, 20, 60_000);
    assertAdmin(getAdminSecretFromHeader(request.headers.get("authorization")));
    const body = await request.json();
    const action = String(body.action ?? "");

    if (action !== "approve" && action !== "reject") {
      return NextResponse.json({ error: "Unknown admin action." }, { status: 400 });
    }

    if (action === "reject") {
      const subscription = await updateSubscriptionStatus(id, "rejected");
      return NextResponse.json({ subscription });
    }

    const pending = await getSubscription(id);
    if (pending.status === "approved") {
      return NextResponse.json({ subscription: pending });
    }

    await assignDiscordRole(pending.discordId);
    const subscription = await updateSubscriptionStatus(id, "approved");
    return NextResponse.json({ subscription });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Admin action failed." },
      { status: 400 }
    );
  }
}
