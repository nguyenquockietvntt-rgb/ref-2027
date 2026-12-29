import { redirect } from "next/navigation";
import { canCheckIn, getCurrentAdmin } from "@/lib/auth";
import { CheckInClient } from "@/components/CheckInClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Hệ thống QR Check-in",
  robots: { index: false, follow: false },
};

export default async function CheckInPage() {
  const user = await getCurrentAdmin();
  if (!user) {
    redirect("/admin/login");
  }
  if (!canCheckIn(user.role)) {
    redirect("/admin");
  }
  return <CheckInClient user={user} />;
}
