import { cookies } from "next/headers";
import { verifySessionToken, sessionCookieName } from "@/lib/auth";
import SubscribeClient from "./subscribe-client";

export default async function HomePage() {
  const cookieStore = await cookies();
  const user = verifySessionToken(cookieStore.get(sessionCookieName)?.value);

  return <SubscribeClient user={user} />;
}
