import AdminLoginClient from "@/components/AdminLoginClient";

export const metadata = {
  title: "Đăng nhập Quản trị",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return <AdminLoginClient nextPath="/admin" />;
}
