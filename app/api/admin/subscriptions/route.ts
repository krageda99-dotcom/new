import { NextResponse } from "next/server";
import { assertRateLimit, requestIp } from "@/lib/rate-limit";
import { listSubscriptions } from "@/lib/store";
import { assertAdmin, getAdminSecretFromHeader } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    assertRateLimit(`admin-list:${requestIp(request)}`, 30, 60_000);
    assertAdmin(getAdminSecretFromHeader(request.headers.get("authorization")));
    const subscriptions = await listSubscriptions();
    return NextResponse.json({ subscriptions });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load subscriptions." },
      { status: 401 }
    );
  }
}
