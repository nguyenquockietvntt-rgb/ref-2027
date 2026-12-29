-- ============================================================================
-- DIỄN ĐÀN KINH TẾ KỶ LỤC 2027 (RECORD ECONOMIC FORUM 2027)
-- Supabase PostgreSQL Initial Schema & RLS Policies
-- Timezone chuẩn: Asia/Ho_Chi_Minh
-- ============================================================================

create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type admin_role as enum ('super_admin', 'organizer', 'reception', 'media', 'checkin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type registration_status as enum ('pending', 'approved', 'waitlist', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type badge_tier as enum ('VVIP', 'VIP', 'Speaker', 'Guest', 'Media', 'Staff');
exception when duplicate_object then null; end $$;

do $$ begin
  create type delegate_category as enum (
    'guest',
    'record_holder',
    'expert_scientist',
    'entrepreneur',
    'enterprise',
    'institute_university',
    'media',
    'student',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type partner_tier as enum (
    'directing',
    'organizer',
    'co_organizer',
    'implementing',
    'co_creator',
    'strategic_partner',
    'sponsor',
    'media_partner'
  );
exception when duplicate_object then null; end $$;

-- Sequence cho mã đăng ký duy nhất REF2027-000001
create sequence if not exists registration_code_seq start 1;

-- 1. Event Settings (CMS singleton)
create table if not exists event_settings (
  id text primary key default 'default',
  event_title_vi text not null,
  event_title_en text not null,
  event_year text not null default '2027',
  theme_vi text not null,
  theme_en text not null,
  dual_label_vi text not null,
  dual_label_en text not null,
  slogan_vi text not null,
  slogan_en text not null,
  message_vi text not null,
  message_en text not null,
  closing_motto_vi text not null,
  closing_motto_en text not null,
  event_date date not null default '2027-01-10',
  start_time text not null default '08:00',
  end_time text not null default '17:00',
  city_vi text not null default 'TP. Hồ Chí Minh',
  city_en text not null default 'Ho Chi Minh City',
  venue_name text not null default '',
  venue_address text not null default '',
  maps_embed_url text not null default '',
  maps_directions_url text not null default '',
  parking_guide text not null default '',
  transit_guide text not null default '',
  organizer_name text not null default 'VIỆN KỶ LỤC VIỆT NAM – VIETMASTER',
  hotline text not null default '',
  email text not null default '',
  zalo_url text not null default '',
  facebook_url text not null default '',
  website_url text not null default '',
  logo_url text not null default '',
  hero_image_url text not null default '/images/hero-dual-transformation.webp',
  intro_video_url text not null default '',
  program_pdf_url text not null default '',
  registration_open boolean not null default true,
  auto_approve boolean not null default false,
  capacity_full_day integer not null default 500,
  capacity_morning integer not null default 400,
  capacity_afternoon integer not null default 400,
  capacity_gala integer not null default 250,
  retention_days integer not null default 365,
  email_subject_pending text not null default '[REF 2027] Đã tiếp nhận đăng ký tham dự — Mã {{code}}',
  email_subject_approved text not null default '[REF 2027] Xác nhận tham dự & Vé điện tử QR — Mã {{code}}',
  email_footer_note text not null default '',
  updated_at timestamptz not null default now()
);

-- 2. Admin Profiles (RBAC liên kết với auth.users)
create table if not exists admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role admin_role not null default 'checkin',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Program Sessions
create table if not exists program_sessions (
  id text primary key,
  block_code text not null default '',
  block_title_vi text not null,
  block_title_en text not null,
  block_time_range text not null,
  session_code text not null,
  type_label_vi text not null,
  type_label_en text not null,
  title_vi text not null,
  title_en text not null,
  description_vi text not null default '',
  description_en text not null default '',
  time_start text not null,
  time_end text not null,
  period text not null check (period in ('morning', 'noon', 'afternoon')),
  pillar text not null check (pillar in ('ceremony', 'digital', 'honor', 'gala', 'green', 'launch')),
  is_panel boolean not null default false,
  speaker_names text[] not null default '{}',
  moderator text,
  suggested_topics text,
  image_url text,
  is_proposed boolean not null default false,
  capacity integer not null default 400,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 4. Speakers
create table if not exists speakers (
  id text primary key,
  title text not null default '',
  full_name text not null,
  role_vi text not null default '',
  role_en text not null default '',
  organization_vi text not null default '',
  organization_en text not null default '',
  topic_vi text not null default '',
  topic_en text not null default '',
  bio_vi text not null default '',
  bio_en text not null default '',
  photo_url text not null default '',
  session_refs text[] not null default '{}',
  is_tentative boolean not null default false,
  is_group_placeholder boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 5. Partners & Sponsors
create table if not exists partners (
  id text primary key,
  name text not null,
  tier partner_tier not null,
  logo_url text not null default '',
  website_url text not null default '',
  scale text not null default 'md' check (scale in ('sm', 'md', 'lg')),
  sort_order integer not null default 0,
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 6. Record Honors (Section 09)
create table if not exists honor_items (
  id text primary key,
  code text not null,
  title_vi text not null,
  title_en text not null,
  summary_vi text not null default '',
  summary_en text not null default '',
  detail_vi text not null default '',
  detail_en text not null default '',
  image_url text not null default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 7. Experience Gallery Media (Section 08)
create table if not exists gallery_media (
  id text primary key,
  title_vi text not null,
  title_en text not null,
  subtitle_vi text not null default '',
  subtitle_en text not null default '',
  image_url text not null,
  category text not null,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 8. FAQ Items
create table if not exists faq_items (
  id text primary key,
  question_vi text not null,
  question_en text not null,
  answer_vi text not null,
  answer_en text not null,
  sort_order integer not null default 0,
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 9. Registrations (CHỈ đọc qua Server API / Admin — tuyệt đối không public SELECT)
create table if not exists registrations (
  id uuid primary key default gen_random_uuid(),
  registration_code text not null unique,
  qr_token text not null unique,
  full_name text not null,
  academic_title text not null default '',
  position text not null default '',
  organization text not null,
  phone text not null,
  email text not null,
  province text not null default '',
  country text not null default 'Việt Nam',
  industry text not null default '',
  category delegate_category not null,
  attendance text[] not null default '{}',
  invitation_code text not null default '',
  networking_needs text not null default '',
  special_support text not null default '',
  note text not null default '',
  consent_accurate boolean not null default true,
  consent_privacy boolean not null default true,
  consent_newsletter boolean not null default false,
  status registration_status not null default 'pending',
  badge_tier badge_tier not null default 'Guest',
  internal_notes text not null default '',
  checked_in boolean not null default false,
  checked_in_at timestamptz,
  checked_in_by text,
  utm_source text not null default '',
  utm_medium text not null default '',
  utm_campaign text not null default '',
  email_sent_pending boolean not null default false,
  email_sent_approved boolean not null default false,
  email_last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_registrations_email on registrations (lower(email));
create index if not exists idx_registrations_phone on registrations (phone);
create index if not exists idx_registrations_status on registrations (status);
create index if not exists idx_registrations_created on registrations (created_at desc);

-- Ngăn check-in trùng lặp ở mức DB bằng conditional update / function
create or replace function perform_qr_checkin(p_token text, p_actor text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_reg registrations%rowtype;
begin
  select * into v_reg from registrations where qr_token = p_token for update;
  if not found then
    return jsonb_build_object('result', 'invalid', 'message', 'Mã QR không hợp lệ hoặc không tồn tại.');
  end if;
  if v_reg.status <> 'approved' then
    return jsonb_build_object('result', 'unapproved', 'message', 'Hồ sơ chưa được phê duyệt.', 'registration', to_jsonb(v_reg));
  end if;
  if v_reg.checked_in then
    return jsonb_build_object('result', 'already', 'message', 'Đại biểu đã check-in trước đó.', 'registration', to_jsonb(v_reg));
  end if;
  update registrations
    set checked_in = true, checked_in_at = now(), checked_in_by = p_actor, updated_at = now()
    where id = v_reg.id
    returning * into v_reg;
  return jsonb_build_object('result', 'success', 'message', 'Check-in thành công.', 'registration', to_jsonb(v_reg));
end;
$$;

-- Trigger sinh mã REF2027-000001 nếu chưa truyền
create or replace function generate_registration_code()
returns trigger language plpgsql as $$
begin
  if new.registration_code is null or new.registration_code = '' then
    new.registration_code := 'REF2027-' || lpad(nextval('registration_code_seq')::text, 6, '0');
  end if;
  if new.qr_token is null or new.qr_token = '' then
    new.qr_token := encode(gen_random_bytes(20), 'hex');
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_reg_code on registrations;
create trigger trg_reg_code
  before insert on registrations
  for each row execute function generate_registration_code();

-- 10. Audit Logs
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  actor_role admin_role not null,
  action text not null,
  target_type text not null,
  target_id text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table event_settings enable row level security;
alter table program_sessions enable row level security;
alter table speakers enable row level security;
alter table partners enable row level security;
alter table honor_items enable row level security;
alter table gallery_media enable row level security;
alter table faq_items enable row level security;
alter table registrations enable row level security;
alter table admin_profiles enable row level security;
alter table audit_logs enable row level security;

-- Public read cho nội dung CMS công khai
create policy "Public read event_settings" on event_settings for select using (true);
create policy "Public read program_sessions" on program_sessions for select using (true);
create policy "Public read speakers" on speakers for select using (true);
create policy "Public read visible partners" on partners for select using (visible = true);
create policy "Public read honor_items" on honor_items for select using (true);
create policy "Public read gallery_media" on gallery_media for select using (true);
create policy "Public read visible faq_items" on faq_items for select using (visible = true);

-- Helper function kiểm tra quyền admin
create or replace function current_admin_role()
returns admin_role language sql stable security definer as $$
  select role from admin_profiles where id = auth.uid() and active = true;
$$;

-- Admin policies cho registrations (CHỈ admin đã xác thực mới xem/sửa; public tạo mới qua Server API dùng Service Role Key)
create policy "Admins read registrations" on registrations
  for select using (current_admin_role() is not null);

create policy "Organizers update registrations" on registrations
  for update using (current_admin_role() in ('super_admin', 'organizer', 'reception', 'checkin'));

create policy "Super admin delete registrations" on registrations
  for delete using (current_admin_role() = 'super_admin');

-- Admin CMS write policies
create policy "CMS editors manage event_settings" on event_settings
  for all using (current_admin_role() in ('super_admin', 'organizer'))
  with check (current_admin_role() in ('super_admin', 'organizer'));

create policy "CMS editors manage sessions" on program_sessions
  for all using (current_admin_role() in ('super_admin', 'organizer'))
  with check (current_admin_role() in ('super_admin', 'organizer'));

create policy "CMS editors manage speakers" on speakers
  for all using (current_admin_role() in ('super_admin', 'organizer', 'media'))
  with check (current_admin_role() in ('super_admin', 'organizer', 'media'));

create policy "CMS editors manage partners" on partners
  for all using (current_admin_role() in ('super_admin', 'organizer', 'media'))
  with check (current_admin_role() in ('super_admin', 'organizer', 'media'));

create policy "CMS editors manage honors" on honor_items
  for all using (current_admin_role() in ('super_admin', 'organizer', 'media'))
  with check (current_admin_role() in ('super_admin', 'organizer', 'media'));

create policy "CMS editors manage media" on gallery_media
  for all using (current_admin_role() in ('super_admin', 'organizer', 'media'))
  with check (current_admin_role() in ('super_admin', 'organizer', 'media'));

create policy "CMS editors manage faqs" on faq_items
  for all using (current_admin_role() in ('super_admin', 'organizer', 'media'))
  with check (current_admin_role() in ('super_admin', 'organizer', 'media'));

create policy "Admins view own profile" on admin_profiles
  for select using (id = auth.uid() or current_admin_role() = 'super_admin');

create policy "Admins read audit logs" on audit_logs
  for select using (current_admin_role() in ('super_admin', 'organizer'));

create policy "Admins insert audit logs" on audit_logs
  for insert with check (current_admin_role() is not null);

-- Storage bucket cho ảnh, logo, video và PDF chương trình
insert into storage.buckets (id, name, public)
values ('event-assets', 'event-assets', true)
on conflict (id) do nothing;

create policy "Public read event-assets" on storage.objects
  for select using (bucket_id = 'event-assets');

create policy "Admins upload event-assets" on storage.objects
  for insert with check (
    bucket_id = 'event-assets' and
    current_admin_role() in ('super_admin', 'organizer', 'media')
  );
