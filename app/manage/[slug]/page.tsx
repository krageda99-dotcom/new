import { notFound } from "next/navigation";
import AdminClient from "./admin-client";

export default async function PrivateAdminPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const expectedSlug = process.env.ADMIN_SLUG;

  if (!expectedSlug || slug !== expectedSlug) {
    notFound();
  }

  return <AdminClient />;
}
