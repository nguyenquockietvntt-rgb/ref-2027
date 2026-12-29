-- ============================================================================
-- DIỄN ĐÀN KINH TẾ KỶ LỤC 2027 — Supabase Seed Data
-- Chạy sau `supabase/migrations/0001_init.sql`
-- ============================================================================

insert into event_settings (
  id, event_title_vi, event_title_en, event_year, theme_vi, theme_en,
  dual_label_vi, dual_label_en, slogan_vi, slogan_en,
  message_vi, message_en, closing_motto_vi, closing_motto_en,
  event_date, start_time, end_time, city_vi, city_en,
  organizer_name, registration_open, auto_approve,
  capacity_full_day, capacity_morning, capacity_afternoon, capacity_gala,
  retention_days, email_footer_note
) values (
  'default',
  'DIỄN ĐÀN KINH TẾ KỶ LỤC 2027',
  'RECORD ECONOMIC FORUM 2027',
  '2027',
  'ĐIỂM HẸN VƯƠN MÌNH TRONG KỶ NGUYÊN SỐ',
  'RISING TOGETHER IN THE DIGITAL ERA',
  'CHƯƠNG TRÌNH CHUYỂN ĐỔI KÉP',
  'DUAL TRANSFORMATION PROGRAM',
  'SÁNG TẠO VÀ SỐNG BẰNG SÁNG TẠO',
  'CREATE AND THRIVE THROUGH CREATIVITY',
  'Phát triển vốn giá trị kỷ lục nội dung trong tiến trình chuyển đổi kép trên cơ sở lý luận Phát triển bền vững chủ động.',
  'Developing record-level content value capital in the dual transformation process based on the theory of Proactive Sustainable Development.',
  'CHỦ ĐỘNG CHUYỂN ĐỔI – ĐỒNG KIẾN TẠO TƯƠNG LAI',
  'PROACTIVE TRANSFORMATION – CO-CREATING THE FUTURE',
  '2027-01-10',
  '08:00',
  '17:00',
  'TP. Hồ Chí Minh',
  'Ho Chi Minh City',
  'VIỆN KỶ LỤC VIỆT NAM – VIETMASTER',
  true,
  false,
  500, 400, 400, 250, 365,
  'Chương trình dự kiến — Có thể điều chỉnh phù hợp thực tiễn.'
)
on conflict (id) do nothing;

insert into partners (id, name, tier, scale, sort_order, visible) values
  ('pt-vietmaster', 'Viện Kỷ lục Việt Nam – VietMaster', 'organizer', 'lg', 1, true)
on conflict (id) do nothing;

-- Ghi chú: Các bản ghi speakers, program_sessions, honor_items, gallery_media, faq_items
-- sẽ tự động được ứng dụng fallback từ `src/lib/seed-data.ts` nếu bảng trống,
-- hoặc có thể lưu trực tiếp từ trang `/admin` (CMS) sau khi kết nối Supabase.
-- Để tạo tài khoản Super Admin đầu tiên trong Supabase:
-- 1. Tạo user trong Authentication > Users.
-- 2. Chạy SQL:
--    insert into admin_profiles (id, email, full_name, role, active)
--    values ('<USER_UUID>', 'admin@yourdomain.vn', 'Super Admin', 'super_admin', true);
