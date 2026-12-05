import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/features/auth/components/admin-login-form";
import { getCurrentSession } from "@/features/auth/services/session";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getCurrentSession();
  if (session?.user.role === "ADMIN") {
    redirect("/admin");
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] flex items-center justify-center px-4 py-12">
      <AdminLoginForm />
    </div>
  );
}
