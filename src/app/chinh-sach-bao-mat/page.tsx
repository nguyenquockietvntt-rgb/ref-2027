import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Chính sách bảo mật dữ liệu cá nhân",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F3F8FC] px-4 py-14">
      <div className="mx-auto max-w-3xl rounded-[24px] border border-[#D9E5F1] bg-white p-8 sm:p-10 shadow-sm space-y-5 text-sm leading-relaxed text-[#354B66]">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004A98] hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại trang chủ
        </Link>
        <h1 className="font-display text-3xl font-extrabold text-[#002B63]">
          Chính sách bảo mật &amp; Xử lý dữ liệu cá nhân
        </h1>
        <p>
          Ban tổ chức <strong>Diễn đàn Kinh tế Kỷ lục 2027</strong> cam kết bảo vệ thông tin cá nhân của đại biểu theo đúng mục đích tổ chức sự kiện, xét duyệt thư mời, phát hành vé điện tử và hỗ trợ check-in.
        </p>
        <h2 className="text-base font-bold text-[#002B63]">1. Phạm vi thu thập</h2>
        <p>Bao gồm họ tên, học hàm/học vị, chức vụ, đơn vị công tác, số điện thoại, email, tỉnh/thành phố, nhóm đại biểu và nhu cầu tham dự các phiên.</p>
        <h2 className="text-base font-bold text-[#002B63]">2. Bảo mật mã QR</h2>
        <p>Mã QR trên vé điện tử chỉ chứa chuỗi mã định danh ngẫu nhiên (opaque token), tuyệt đối không lưu trực tiếp tên, số điện thoại hay email bên trong nội dung QR.</p>
        <h2 className="text-base font-bold text-[#002B63]">3. Thời hạn lưu trữ &amp; Quyền truy cập</h2>
        <p>Dữ liệu đại biểu không bao giờ được công khai. Thời hạn lưu trữ mặc định được cấu hình trong hệ thống quản trị (365 ngày) và chỉ nhân sự có phân quyền mới được phép truy cập.</p>
        <p className="text-xs text-[#647991]">Thông tin đầu mối yêu cầu xóa/chỉnh sửa dữ liệu sẽ cập nhật cùng hotline và email chính thức của Ban tổ chức.</p>
      </div>
    </div>
  );
}
