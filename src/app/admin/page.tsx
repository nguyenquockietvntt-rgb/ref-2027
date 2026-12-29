import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Quản trị hệ thống",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const user = await getCurrentAdmin();
  if (!user) {
    redirect("/admin/login");
  }
  return <AdminDashboardClient initialUser={user} />;
}
