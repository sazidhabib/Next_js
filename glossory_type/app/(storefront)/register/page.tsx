import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CustomerAuthForm } from "@/features/auth/components/customer-auth-form";
import { getCurrentSession } from "@/features/auth/services/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Account",
};

export default async function CustomerRegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, rawSearch] = await Promise.all([
    getCurrentSession(),
    searchParams,
  ]);

  if (session) {
    redirect("/account");
  }

  const nextPath = Array.isArray(rawSearch.next)
    ? rawSearch.next[0]
    : rawSearch.next;

  return <CustomerAuthForm mode="register" nextPath={nextPath} />;
}
