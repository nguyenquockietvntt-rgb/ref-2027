import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Điều khoản đăng ký tham dự",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F3F8FC] px-4 py-14">
      <div className="mx-auto max-w-3xl rounded-[24px] border border-[#D9E5F1] bg-white p-8 sm:p-10 shadow-sm space-y-5 text-sm leading-relaxed text-[#354B66]">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004A98] hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại trang chủ
        </Link>
        <h1 className="font-display text-3xl font-extrabold text-[#002B63]">
          Điều khoản đăng ký tham dự
        </h1>
        <p>
          Việc gửi biểu mẫu đăng ký trên website không đồng nghĩa với việc tự động xác nhận quyền tham dự, trừ khi Ban tổ chức kích hoạt chế độ duyệt tự động. Hồ sơ sẽ được Ban tổ chức xem xét theo sức chứa từng phiên.
        </p>
        <p>
          Chương trình, danh sách diễn giả dự kiến và địa điểm cụ thể có thể được điều chỉnh phù hợp với thực tiễn tổ chức. Đại biểu vui lòng theo dõi thông báo mới nhất tại trang Tra cứu đăng ký hoặc email chính thức từ Ban tổ chức.
        </p>
        <p className="text-xs text-[#647991]">Chính sách phí tham dự và hoàn/chuyển nhượng thư mời đang được cập nhật.</p>
      </div>
    </div>
  );
}
