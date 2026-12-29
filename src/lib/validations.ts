import { z } from "zod";

export const delegateCategorySchema = z.enum([
  "guest",
  "record_holder",
  "expert_scientist",
  "entrepreneur",
  "enterprise",
  "institute_university",
  "media",
  "student",
  "other",
]);

export const attendanceKeySchema = z.enum([
  "full_day",
  "morning",
  "afternoon",
  "gala",
  "exhibition",
  "b2b_matching",
  "interested_speaking",
  "interested_sponsorship",
  "interested_booth",
  "interested_record_nomination",
]);

export const registrationCreateSchema = z.object({
  fullName: z.string().trim().min(2, "Vui lòng nhập họ và tên đầy đủ.").max(120),
  academicTitle: z.string().trim().max(40).optional().default(""),
  position: z.string().trim().max(120).optional().default(""),
  organization: z.string().trim().min(2, "Vui lòng nhập đơn vị công tác.").max(180),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{8,20}$/, "Số điện thoại chưa hợp lệ."),
  email: z.string().trim().email("Địa chỉ email chưa hợp lệ.").max(160),
  province: z.string().trim().max(100).optional().default(""),
  country: z.string().trim().max(100).optional().default("Việt Nam"),
  industry: z.string().trim().max(120).optional().default(""),
  category: delegateCategorySchema,
  attendance: z
    .array(attendanceKeySchema)
    .min(1, "Vui lòng chọn ít nhất một nhu cầu tham dự."),
  invitationCode: z.string().trim().max(60).optional().default(""),
  networkingNeeds: z.string().trim().max(600).optional().default(""),
  specialSupport: z.string().trim().max(400).optional().default(""),
  note: z.string().trim().max(800).optional().default(""),
  consentAccurate: z.boolean().refine((v) => v === true, {
    message: "Vui lòng xác nhận thông tin đăng ký là chính xác.",
  }),
  consentPrivacy: z.boolean().refine((v) => v === true, {
    message: "Vui lòng đồng ý chính sách xử lý dữ liệu cá nhân.",
  }),
  consentNewsletter: z.boolean().optional().default(false),
  utmSource: z.string().trim().max(100).optional().default(""),
  utmMedium: z.string().trim().max(100).optional().default(""),
  utmCampaign: z.string().trim().max(120).optional().default(""),
  websiteTrap: z.string().optional().default(""), // Honeypot anti-spam
});

export type RegistrationCreateInput = z.infer<typeof registrationCreateSchema>;

export const lookupSchema = z.object({
  code: z.string().trim().min(4, "Vui lòng nhập mã đăng ký."),
  email: z.string().trim().email("Email chưa hợp lệ."),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Email chưa hợp lệ."),
  password: z.string().min(4, "Vui lòng nhập mật khẩu."),
});

export const registrationUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  academicTitle: z.string().trim().max(40).optional(),
  position: z.string().trim().max(120).optional(),
  organization: z.string().trim().min(2).max(180).optional(),
  phone: z.string().trim().min(8).max(20).optional(),
  email: z.string().trim().email().max(160).optional(),
  province: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  industry: z.string().trim().max(120).optional(),
  category: delegateCategorySchema.optional(),
  attendance: z.array(attendanceKeySchema).optional(),
  status: z.enum(["pending", "approved", "waitlist", "rejected"]).optional(),
  badgeTier: z.enum(["VVIP", "VIP", "Speaker", "Guest", "Media", "Staff"]).optional(),
  internalNotes: z.string().max(1000).optional(),
});

export const checkinSchema = z.object({
  token: z.string().trim().min(2).max(200).optional(),
  query: z.string().trim().min(2).max(120).optional(),
  confirm: z.boolean().optional().default(true),
});
