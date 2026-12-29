export type Locale = "vi" | "en";

export type AdminRole =
  | "super_admin"
  | "organizer"
  | "reception"
  | "media"
  | "checkin";

export type RegistrationStatus =
  | "pending"
  | "approved"
  | "waitlist"
  | "rejected";

export type BadgeTier =
  | "VVIP"
  | "VIP"
  | "Speaker"
  | "Guest"
  | "Media"
  | "Staff";

export type DelegateCategory =
  | "guest"
  | "record_holder"
  | "expert_scientist"
  | "entrepreneur"
  | "enterprise"
  | "institute_university"
  | "media"
  | "student"
  | "other";

export const DELEGATE_CATEGORY_LABELS: Record<DelegateCategory, { vi: string; en: string }> = {
  guest: { vi: "Đại biểu khách mời", en: "Invited Guest" },
  record_holder: { vi: "Kỷ lục gia", en: "Record Holder" },
  expert_scientist: { vi: "Chuyên gia, nhà khoa học", en: "Expert / Scientist" },
  entrepreneur: { vi: "Doanh nhân", en: "Entrepreneur" },
  enterprise: { vi: "Đại diện doanh nghiệp", en: "Corporate Representative" },
  institute_university: { vi: "Đại diện viện, trường", en: "Institute / University" },
  media: { vi: "Báo chí, truyền thông", en: "Press & Media" },
  student: { vi: "Sinh viên", en: "Student" },
  other: { vi: "Khác", en: "Other" },
};

export const STATUS_LABELS: Record<RegistrationStatus, { vi: string; en: string }> = {
  pending: { vi: "Chờ xác nhận", en: "Pending Review" },
  approved: { vi: "Đã xác nhận", en: "Confirmed" },
  waitlist: { vi: "Danh sách chờ", en: "Waitlist" },
  rejected: { vi: "Từ chối", en: "Declined" },
};

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  organizer: "Ban tổ chức",
  reception: "Nhân sự lễ tân",
  media: "Nhân sự truyền thông",
  checkin: "Nhân sự check-in",
};

export type AttendanceKey =
  | "full_day"
  | "morning"
  | "afternoon"
  | "gala"
  | "exhibition"
  | "b2b_matching"
  | "interested_speaking"
  | "interested_sponsorship"
  | "interested_booth"
  | "interested_record_nomination";

export const ATTENDANCE_OPTION_LABELS: Record<AttendanceKey, { vi: string; en: string }> = {
  full_day: { vi: "Tham dự toàn bộ chương trình", en: "Full-day Forum (08:00 – 17:00)" },
  morning: { vi: "Tham dự buổi sáng", en: "Morning Sessions (08:00 – 12:00)" },
  afternoon: { vi: "Tham dự buổi chiều", en: "Afternoon Sessions (14:00 – 17:00)" },
  gala: { vi: "Tham dự Gala Luncheon", en: "Gala Luncheon (12:00 – 14:00)" },
  exhibition: { vi: "Tham quan triển lãm", en: "Dual Transformation Exhibition" },
  b2b_matching: { vi: "Kết nối giao thương", en: "B2B Networking" },
  interested_speaking: { vi: "Quan tâm đăng ký tham luận", en: "Interested in Speaking (15-min slot)" },
  interested_sponsorship: { vi: "Quan tâm tài trợ, đồng hành", en: "Interested in Sponsorship" },
  interested_booth: { vi: "Quan tâm đăng ký gian hàng", en: "Interested in Exhibition Booth" },
  interested_record_nomination: { vi: "Quan tâm đề cử Kỷ lục", en: "Interested in Record Nomination" },
};

export type ProgramPillar = "ceremony" | "digital" | "honor" | "gala" | "green" | "launch";

export interface EventSettings {
  id: string;
  eventTitleVi: string;
  eventTitleEn: string;
  eventYear: string;
  themeVi: string;
  themeEn: string;
  dualLabelVi: string;
  dualLabelEn: string;
  sloganVi: string;
  sloganEn: string;
  messageVi: string;
  messageEn: string;
  closingMottoVi: string;
  closingMottoEn: string;
  eventDate: string; // ISO date e.g. 2027-01-10
  startTime: string; // 08:00
  endTime: string; // 17:00
  cityVi: string;
  cityEn: string;
  venueName: string; // Empty string if unconfirmed
  venueAddress: string;
  mapsEmbedUrl: string;
  mapsDirectionsUrl: string;
  parkingGuide: string;
  transitGuide: string;
  organizerName: string;
  hotline: string;
  email: string;
  zaloUrl: string;
  facebookUrl: string;
  websiteUrl: string;
  logoUrl: string;
  heroImageUrl: string;
  introVideoUrl: string;
  programPdfUrl: string;
  registrationOpen: boolean;
  autoApprove: boolean;
  capacityFullDay: number;
  capacityMorning: number;
  capacityAfternoon: number;
  capacityGala: number;
  retentionDays: number;
  emailSubjectPending: string;
  emailSubjectApproved: string;
  emailFooterNote: string;
  updatedAt: string;
}

export interface ProgramSession {
  id: string;
  blockCode: string; // "", "01", "02", "03", "04", "05", "06"
  blockTitleVi: string;
  blockTitleEn: string;
  blockTimeRange: string;
  sessionCode: string; // e.g. "PHIÊN 01", "TỌA ĐÀM 01"
  typeLabelVi: string;
  typeLabelEn: string;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  timeStart: string; // "09:25"
  timeEnd: string; // "09:35"
  period: "morning" | "noon" | "afternoon";
  pillar: ProgramPillar;
  isPanel: boolean;
  speakerNames: string[];
  moderator?: string;
  suggestedTopics?: string;
  imageUrl?: string;
  isProposed?: boolean;
  capacity: number;
  sortOrder: number;
}

export interface Speaker {
  id: string;
  title: string; // e.g. "TS.", "KTS.", "TS. KLGTG."
  fullName: string;
  roleVi: string;
  roleEn: string;
  organizationVi: string;
  organizationEn: string;
  topicVi: string;
  topicEn: string;
  bioVi: string;
  bioEn: string;
  photoUrl: string; // Empty string -> clean silhouette placeholder
  sessionRefs: string[];
  isTentative?: boolean;
  isGroupPlaceholder?: boolean;
  sortOrder: number;
}

export type PartnerTier =
  | "directing"
  | "organizer"
  | "co_organizer"
  | "implementing"
  | "co_creator"
  | "strategic_partner"
  | "sponsor"
  | "media_partner";

export const PARTNER_TIER_LABELS: Record<PartnerTier, { vi: string; en: string }> = {
  directing: { vi: "Đơn vị chỉ đạo", en: "Directing Organization" },
  organizer: { vi: "Đơn vị tổ chức", en: "Organizer" },
  co_organizer: { vi: "Đơn vị phối hợp tổ chức", en: "Co-Organizer" },
  implementing: { vi: "Đơn vị thực hiện", en: "Implementing Partner" },
  co_creator: { vi: "Đơn vị đồng kiến tạo", en: "Co-Creation Partner" },
  strategic_partner: { vi: "Đối tác chiến lược", en: "Strategic Partner" },
  sponsor: { vi: "Nhà tài trợ", en: "Sponsors" },
  media_partner: { vi: "Đơn vị bảo trợ truyền thông", en: "Media Partners" },
};

export interface Partner {
  id: string;
  name: string;
  tier: PartnerTier;
  logoUrl: string;
  websiteUrl: string;
  scale: "sm" | "md" | "lg";
  sortOrder: number;
  visible: boolean;
}

export interface HonorItem {
  id: string;
  code: string; // "01" .. "04"
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  summaryEn: string;
  detailVi: string;
  detailEn: string;
  imageUrl: string; // Uploaded artifact image or empty -> refined graphic emblem
  sortOrder: number;
}

export interface FaqItem {
  id: string;
  questionVi: string;
  questionEn: string;
  answerVi: string;
  answerEn: string;
  sortOrder: number;
  visible: boolean;
}

export interface GalleryMedia {
  id: string;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  imageUrl: string;
  category: "exhibition" | "digital" | "heritage" | "b2b" | "honor" | "gala" | "signing" | "launch";
  sortOrder: number;
}

export interface Registration {
  id: string;
  registrationCode: string; // REF2027-000001
  qrToken: string; // Random opaque hex token (no PII)
  fullName: string;
  academicTitle: string;
  position: string;
  organization: string;
  phone: string;
  email: string;
  province: string;
  country: string;
  industry: string;
  category: DelegateCategory;
  attendance: AttendanceKey[];
  invitationCode: string;
  networkingNeeds: string;
  specialSupport: string;
  note: string;
  consentAccurate: boolean;
  consentPrivacy: boolean;
  consentNewsletter: boolean;
  status: RegistrationStatus;
  badgeTier: BadgeTier;
  internalNotes: string;
  checkedIn: boolean;
  checkedInAt: string | null;
  checkedInBy: string | null;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  emailSentPending: boolean;
  emailSentApproved: boolean;
  emailLastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  actorRole: AdminRole;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface AdminUserSession {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  mode: "demo" | "supabase";
}

export interface SiteDataSnapshot {
  settings: EventSettings;
  sessions: ProgramSession[];
  speakers: Speaker[];
  partners: Partner[];
  honors: HonorItem[];
  faqs: FaqItem[];
  media: GalleryMedia[];
}

export interface FullStoreData extends SiteDataSnapshot {
  registrations: Registration[];
  auditLogs: AuditLogEntry[];
  sequenceCounter: number;
}
