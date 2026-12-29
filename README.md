# Diễn đàn Kinh tế Kỷ lục 2027 — Record Economic Forum

Website sự kiện chính thức và hệ thống vận hành đăng ký, phê duyệt, phát hành vé điện tử QR và check-in cho **Diễn đàn Kinh tế Kỷ lục 2027** (*Điểm hẹn vươn mình trong kỷ nguyên số*).

- **Thời gian dự kiến:** `08:00 – 17:00`, ngày `10/01/2027` (`Asia/Ho_Chi_Minh`)
- **Địa điểm:** TP. Hồ Chí Minh *(địa điểm cụ thể cập nhật trong CMS)*
- **Đơn vị tổ chức:** Viện Kỷ lục Việt Nam – VietMaster

---

## 1. Cấu trúc tuyến đường (Routes)

| Đường dẫn | Mô tả | Truy cập |
| --- | --- | --- |
| `/` | Landing Page hoàn chỉnh (Header, Hero 3D Three.js, Stats Count Up, Tổng quan, Hai trục chuyển đổi, Chương trình tương tác, Diễn giả, Bento Grid, Sân khấu Tôn vinh trống đồng, Đối tượng, Đối tác, Form đăng ký, Địa điểm, FAQ, Footer) | Công khai |
| `/dang-ky` | Biểu mẫu đăng ký 3 bước (có thanh tiến độ, kiểm tra chỗ trống, danh sách chờ, UTM, honeypot chống spam) | Công khai |
| `/xac-nhan/[code]` | Màn hình xác nhận mã đăng ký (`REF2027-XXXXXX`) và trạng thái gửi email trung thực | Công khai |
| `/tra-cuu` | Tra cứu hồ sơ bằng mã đăng ký + email | Công khai |
| `/ve/[token]` | Vé điện tử QR Code bảo mật (token ngẫu nhiên, không chứa PII trong QR), in/lưu PDF, thêm Google/Outlook/Apple Calendar | Đại biểu đã duyệt |
| `/chuong-trinh-pdf` | Bản in chương trình chuẩn A4 (lưu PDF qua trình duyệt) | Công khai |
| `/admin/login` | Đăng nhập quản trị phân quyền (RBAC) | Công khai |
| `/admin` | Dashboard thống kê (Recharts), quản lý đại biểu, duyệt hàng loạt, Import/Export Excel (`ExcelJS`) & CSV, in thẻ đeo, CMS nội dung, sao lưu JSON & nhật ký thao tác | Đăng nhập RBAC |
| `/check-in` | Quét QR bằng camera (`html5-qrcode`) + tìm kiếm thủ công SĐT/mã đăng ký, chống check-in trùng lặp | `super_admin`, `organizer`, `reception`, `checkin` |
| `/sitemap.xml`, `/robots.txt` | SEO tự động (chặn index `/admin`, `/check-in`, `/api`, `/ve`, `/xac-nhan`) | Công khai |

---

## 2. Chế độ Demo cục bộ (khi chưa gắn API Key)

Ứng dụng chạy được ngay trên `localhost` **không cần tạo tài khoản bên ngoài trước**:

```bash
npm install
npm run dev
# hoặc chạy production build:
npm run build && npm run start
```

- **Lưu trữ dữ liệu thật ở chế độ Demo:** Mọi thao tác đăng ký, phê duyệt, check-in, sửa CMS, nhật ký thao tác đều được lưu nguyên tử vào tệp `data/demo-store.json` (tự sinh 05 hồ sơ mẫu để kiểm thử).
- **Trung thực về trạng thái Email:** Khi chưa cấu hình `RESEND_API_KEY` + `EMAIL_FROM`, hệ thống **KHÔNG giả lập gửi email thành công** mà hiển thị rõ thông báo chưa cấu hình email.
- **Tài khoản Demo cục bộ (chỉ hoạt động khi chưa cấu hình Supabase):**
  - `Super Admin`: `admin@ref2027.local` / `Ref2027@AdminDemo!`
  - `Nhân sự Check-in`: `checkin@ref2027.local` / `Ref2027@Checkin!`
- **Dữ liệu tra cứu & check-in mẫu:**
  - `REF2027-000001` (`khang.demo@example.invalid`) — Đã duyệt, chưa check-in
  - `REF2027-000002` (`ha.demo@example.invalid`) — Chờ duyệt
  - `REF2027-000003` (`bao.demo@example.invalid`) — Đã duyệt & đã check-in (test cảnh báo vàng trùng lặp)

---

## 3. Hướng dẫn kết nối Supabase PostgreSQL, Auth & Storage

1. Tạo một project mới trên [Supabase](https://supabase.com).
2. Vào **SQL Editor**, chạy lần lượt:
   - `supabase/migrations/0001_init.sql` (tạo enums, tables, sequence sinh mã `REF2027-XXXXXX`, hàm RPC `perform_qr_checkin` chống trùng lặp, RLS policies, bucket `event-assets`).
   - `supabase/seed.sql` (khởi tạo bản ghi `event_settings` và đơn vị tổ chức).
3. Vào **Authentication → Users**, tạo tài khoản Super Admin (email & mật khẩu mạnh), copy **User UID**.
4. Gán quyền RBAC trong SQL Editor:
   ```sql
   insert into admin_profiles (id, email, full_name, role, active)
   values ('<USER_UUID>', 'admin@yourdomain.vn', 'Ban Tổ Chức', 'super_admin', true);
   ```
   Các vai trò hỗ trợ: `super_admin`, `organizer`, `reception`, `media`, `checkin`.
5. Sao chép `.env.example` thành `.env.local` và điền:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(tuyệt đối chỉ dùng server-side, không gắn `NEXT_PUBLIC_`)*
   - `APP_SESSION_SECRET` và `QR_TOKEN_SECRET` (chuỗi ngẫu nhiên ≥ 32 ký tự).

Ngay khi 3 biến Supabase trên có giá trị, `src/lib/store.ts` và `src/lib/auth.ts` tự động chuyển từ `demo-file` sang **Supabase PostgreSQL / Auth / Storage** thật.

---

## 4. Hướng dẫn cấu hình Email (Resend)

1. Đăng ký [Resend](https://resend.com) và xác thực domain gửi email của bạn (SPF/DKIM).
2. Tạo API Key và khai báo vào `.env.local` (hoặc Environment Variables trên Vercel):
   ```env
   RESEND_API_KEY=re_xxxxxxxxx
   EMAIL_FROM="Diễn đàn Kinh tế Kỷ lục 2027 <noreply@yourdomain.vn>"
   EMAIL_REPLY_TO=btc@yourdomain.vn
   ```
3. Hai mẫu email (`pending` — đã tiếp nhận đăng ký; `approved` — xác nhận tham dự kèm nút mở Vé điện tử QR) nằm trong `src/lib/email.ts`. Tiêu đề email có thể chỉnh trong `/admin → Nội dung CMS`.

---

## 5. Hướng dẫn triển khai lên Vercel

1. Đưa mã nguồn lên GitHub repository (đảm bảo `.env.local` và `data/demo-store.json` nằm trong `.gitignore`).
2. Đăng nhập [Vercel](https://vercel.com) → **Add New Project** → chọn repo.
3. Khai báo toàn bộ biến môi trường từ `.env.example` (đặt `NEXT_PUBLIC_SITE_URL` thành domain thật `https://...`).
4. Nhấn **Deploy**. Vercel tự động nhận diện Next.js App Router và build production.

> **Lưu ý:** Trên môi trường Serverless (Vercel), **bắt buộc kết nối Supabase** để lưu dữ liệu bền vững; không dùng chế độ tệp JSON cục bộ trên production.

---

## 6. Định dạng tệp Import Excel khách mời (`.xlsx`)

Trong `/admin → Đại biểu → Import`, dòng 1 là tiêu đề, dữ liệu từ dòng 2 theo thứ tự cột:
1. `Họ và tên` *(bắt buộc)*
2. `Học hàm/học vị`
3. `Chức vụ`
4. `Đơn vị công tác`
5. `Số điện thoại` *(bắt buộc)*
6. `Email` *(bắt buộc)*
7. `Hạng thẻ` (`VVIP` | `VIP` | `Speaker` | `Guest` | `Media` | `Staff`)
8. `Trạng thái` (`approved` hoặc `pending`)

---

## 7. Checklist vận hành bảo mật

- [x] Không công khai dữ liệu cá nhân đại biểu (RLS chặn public SELECT trên bảng `registrations`).
- [x] Validate cả frontend và backend bằng `Zod`.
- [x] Honeypot chống spam và giới hạn tần suất (rate-limit) cho `/api/registrations`, `/api/lookup`, `/api/auth/login`.
- [x] QR Code chỉ chứa token ngẫu nhiên (`rt_...`), không chứa họ tên/email/SĐT.
- [x] Chống check-in trùng lặp nguyên tử (hàm RPC `perform_qr_checkin` có `FOR UPDATE` trên PostgreSQL và khóa ghi tuần tự trên chế độ Demo).
- [x] Ghi nhật ký thao tác quản trị (`audit_logs`) và hỗ trợ sao lưu/khôi phục JSON.
- [x] Xử lý múi giờ chuẩn `Asia/Ho_Chi_Minh`.
- [ ] Bật thêm Cloudflare Turnstile nếu dự kiến lưu lượng đăng ký công khai rất lớn.
