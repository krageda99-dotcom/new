import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = getSessionFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Sign in with Discord to view the QR." }, { status: 401 });
  }

  const file = await fs.readFile(path.join(process.cwd(), "private", "esewa-qr.svg"));
  return new NextResponse(file, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "private, no-store"
    }
  });
}
