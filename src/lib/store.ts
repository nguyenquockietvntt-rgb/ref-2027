import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  AdminUserSession,
  AttendanceKey,
  AuditLogEntry,
  EventSettings,
  FaqItem,
  FullStoreData,
  GalleryMedia,
  HonorItem,
  Partner,
  ProgramSession,
  Registration,
  RegistrationStatus,
  SiteDataSnapshot,
  Speaker,
} from "./types";
import { DEFAULT_STORE_DATA } from "./seed-data";
import { isSupabaseConfigured } from "./env";
import { createSupabaseAdmin } from "./supabase/server";
import { generateOpaqueQrToken } from "./auth";
import type { RegistrationCreateInput } from "./validations";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "demo-store.json");

let writeQueue: Promise<unknown> = Promise.resolve();

function cloneSeed(): FullStoreData {
  return JSON.parse(JSON.stringify(DEFAULT_STORE_DATA));
}

async function readLocalStore(): Promise<FullStoreData> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<FullStoreData>;
    return {
      ...cloneSeed(),
      ...parsed,
      settings: { ...cloneSeed().settings, ...(parsed.settings || {}) },
    };
  } catch {
    const seeded = cloneSeed();
    await writeLocalStore(seeded);
    return seeded;
  }
}

async function writeLocalStore(data: FullStoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, DATA_FILE);
}

function withLocalLock<T>(fn: (store: FullStoreData) => Promise<T> | T): Promise<T> {
  const next = writeQueue.then(async () => {
    const store = await readLocalStore();
    const result = await fn(store);
    await writeLocalStore(store);
    return result;
  });
  writeQueue = next.catch(() => {});
  return next;
}

// ============================================================================
// Public Site Snapshot (CMS data only — NO personal delegate data)
// ============================================================================

export async function getSiteData(): Promise<SiteDataSnapshot> {
  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (sb) {
      const [settingsRes, sessionsRes, speakersRes, partnersRes, honorsRes, faqsRes, mediaRes] =
        await Promise.all([
          sb.from("event_settings").select("*").eq("id", "default").maybeSingle(),
          sb.from("program_sessions").select("*").order("sort_order", { ascending: true }),
          sb.from("speakers").select("*").order("sort_order", { ascending: true }),
          sb.from("partners").select("*").order("sort_order", { ascending: true }),
          sb.from("honor_items").select("*").order("sort_order", { ascending: true }),
          sb.from("faq_items").select("*").order("sort_order", { ascending: true }),
          sb.from("gallery_media").select("*").order("sort_order", { ascending: true }),
        ]);

      const seed = cloneSeed();
      return {
        settings: settingsRes.data ? mapSettingsFromDb(settingsRes.data) : seed.settings,
        sessions: sessionsRes.data?.length
          ? sessionsRes.data.map(mapSessionFromDb)
          : seed.sessions,
        speakers: speakersRes.data?.length
          ? speakersRes.data.map(mapSpeakerFromDb)
          : seed.speakers,
        partners: partnersRes.data?.length
          ? partnersRes.data.map(mapPartnerFromDb)
          : seed.partners,
        honors: honorsRes.data?.length
          ? honorsRes.data.map(mapHonorFromDb)
          : seed.honors,
        faqs: faqsRes.data?.length ? faqsRes.data.map(mapFaqFromDb) : seed.faqs,
        media: mediaRes.data?.length
          ? mediaRes.data.map(mapMediaFromDb)
          : seed.media,
      };
    }
  }

  const store = await readLocalStore();
  return {
    settings: store.settings,
    sessions: [...store.sessions].sort((a, b) => a.sortOrder - b.sortOrder),
    speakers: [...store.speakers].sort((a, b) => a.sortOrder - b.sortOrder),
    partners: [...store.partners].sort((a, b) => a.sortOrder - b.sortOrder),
    honors: [...store.honors].sort((a, b) => a.sortOrder - b.sortOrder),
    faqs: [...store.faqs].sort((a, b) => a.sortOrder - b.sortOrder),
    media: [...store.media].sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

// ============================================================================
// Capacity Counts (Anonymous aggregates only)
// ============================================================================

export async function getCapacitySummary() {
  const { settings } = await getSiteData();
  const regs = await listRegistrationsInternal();
  const active = regs.filter((r) => r.status === "approved" || r.status === "pending");

  const usedFullDay = active.filter((r) => r.attendance.includes("full_day")).length;
  const usedMorning = active.filter(
    (r) => r.attendance.includes("morning") || r.attendance.includes("full_day")
  ).length;
  const usedAfternoon = active.filter(
    (r) => r.attendance.includes("afternoon") || r.attendance.includes("full_day")
  ).length;
  const usedGala = active.filter((r) => r.attendance.includes("gala")).length;

  return {
    full_day: { used: usedFullDay, capacity: settings.capacityFullDay },
    morning: { used: usedMorning, capacity: settings.capacityMorning },
    afternoon: { used: usedAfternoon, capacity: settings.capacityAfternoon },
    gala: { used: usedGala, capacity: settings.capacityGala },
  };
}

// ============================================================================
// Registrations CRUD
// ============================================================================

async function listRegistrationsInternal(): Promise<Registration[]> {
  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (sb) {
      const { data } = await sb
        .from("registrations")
        .select("*")
        .order("created_at", { ascending: false });
      return (data || []).map(mapRegistrationFromDb);
    }
  }
  const store = await readLocalStore();
  return [...store.registrations].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function listRegistrations(): Promise<Registration[]> {
  return listRegistrationsInternal();
}

export async function findRegistrationByCodeAndEmail(
  code: string,
  email: string
): Promise<Registration | null> {
  const normCode = code.trim().toUpperCase();
  const normEmail = email.trim().toLowerCase();
  const regs = await listRegistrationsInternal();
  return (
    regs.find(
      (r) =>
        r.registrationCode.toUpperCase() === normCode &&
        r.email.toLowerCase() === normEmail
    ) || null
  );
}

export async function findRegistrationByToken(
  token: string
): Promise<Registration | null> {
  const clean = token.trim();
  if (!clean) return null;
  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (sb) {
      const { data } = await sb
        .from("registrations")
        .select("*")
        .eq("qr_token", clean)
        .maybeSingle();
      return data ? mapRegistrationFromDb(data) : null;
    }
  }
  const store = await readLocalStore();
  return store.registrations.find((r) => r.qrToken === clean) || null;
}

export async function createRegistration(
  input: RegistrationCreateInput
): Promise<
  | { ok: true; registration: Registration; waitlisted: boolean }
  | { ok: false; error: string; status: number }
> {
  const now = new Date().toISOString();
  const normEmail = input.email.trim().toLowerCase();
  const normPhone = input.phone.replace(/[\s\-()]/g, "");

  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (!sb) return { ok: false, error: "Supabase chưa sẵn sàng.", status: 500 };

    const { settings } = await getSiteData();
    if (!settings.registrationOpen) {
      return {
        ok: false,
        error: "Cổng đăng ký hiện đang tạm đóng.",
        status: 403,
      };
    }

    const { data: dup } = await sb
      .from("registrations")
      .select("id, registration_code")
      .ilike("email", normEmail)
      .maybeSingle();
    if (dup) {
      return {
        ok: false,
        error: `Email này đã đăng ký với mã ${dup.registration_code}. Vui lòng dùng mục Tra cứu đăng ký.`,
        status: 409,
      };
    }

    const cap = await getCapacitySummary();
    const waitlisted = shouldWaitlist(input.attendance, cap);
    const status: RegistrationStatus = waitlisted
      ? "waitlist"
      : settings.autoApprove
      ? "approved"
      : "pending";

    const qrToken = generateOpaqueQrToken();
    const { data, error } = await sb
      .from("registrations")
      .insert({
        qr_token: qrToken,
        full_name: input.fullName,
        academic_title: input.academicTitle || "",
        position: input.position || "",
        organization: input.organization,
        phone: input.phone,
        email: normEmail,
        province: input.province || "",
        country: input.country || "Việt Nam",
        industry: input.industry || "",
        category: input.category,
        attendance: input.attendance,
        invitation_code: input.invitationCode || "",
        networking_needs: input.networkingNeeds || "",
        special_support: input.specialSupport || "",
        note: input.note || "",
        consent_accurate: true,
        consent_privacy: true,
        consent_newsletter: Boolean(input.consentNewsletter),
        status,
        badge_tier: input.category === "media" ? "Media" : "Guest",
        utm_source: input.utmSource || "",
        utm_medium: input.utmMedium || "",
        utm_campaign: input.utmCampaign || "",
      })
      .select("*")
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Lỗi lưu đăng ký.", status: 500 };
    }
    return { ok: true, registration: mapRegistrationFromDb(data), waitlisted };
  }

  return withLocalLock((store) => {
    if (!store.settings.registrationOpen) {
      return {
        ok: false as const,
        error: "Cổng đăng ký hiện đang tạm đóng.",
        status: 403,
      };
    }

    const duplicate = store.registrations.find(
      (r) =>
        r.email.toLowerCase() === normEmail ||
        r.phone.replace(/[\s\-()]/g, "") === normPhone
    );
    if (duplicate) {
      return {
        ok: false as const,
        error: `Email hoặc số điện thoại này đã được đăng ký (mã ${duplicate.registrationCode}). Bạn có thể kiểm tra tại trang Tra cứu đăng ký.`,
        status: 409,
      };
    }

    const active = store.registrations.filter(
      (r) => r.status === "approved" || r.status === "pending"
    );
    const cap = {
      full_day: {
        used: active.filter((r) => r.attendance.includes("full_day")).length,
        capacity: store.settings.capacityFullDay,
      },
      morning: {
        used: active.filter(
          (r) => r.attendance.includes("morning") || r.attendance.includes("full_day")
        ).length,
        capacity: store.settings.capacityMorning,
      },
      afternoon: {
        used: active.filter(
          (r) => r.attendance.includes("afternoon") || r.attendance.includes("full_day")
        ).length,
        capacity: store.settings.capacityAfternoon,
      },
      gala: {
        used: active.filter((r) => r.attendance.includes("gala")).length,
        capacity: store.settings.capacityGala,
      },
    };

    const waitlisted = shouldWaitlist(input.attendance, cap);
    const status: RegistrationStatus = waitlisted
      ? "waitlist"
      : store.settings.autoApprove
      ? "approved"
      : "pending";

    const codeNum = store.sequenceCounter++;
    const registrationCode = `REF2027-${String(codeNum).padStart(6, "0")}`;
    const reg: Registration = {
      id: "reg-" + crypto.randomUUID(),
      registrationCode,
      qrToken: generateOpaqueQrToken(),
      fullName: input.fullName,
      academicTitle: input.academicTitle || "",
      position: input.position || "",
      organization: input.organization,
      phone: input.phone,
      email: normEmail,
      province: input.province || "",
      country: input.country || "Việt Nam",
      industry: input.industry || "",
      category: input.category,
      attendance: input.attendance,
      invitationCode: input.invitationCode || "",
      networkingNeeds: input.networkingNeeds || "",
      specialSupport: input.specialSupport || "",
      note: input.note || "",
      consentAccurate: true,
      consentPrivacy: true,
      consentNewsletter: Boolean(input.consentNewsletter),
      status,
      badgeTier: input.category === "media" ? "Media" : "Guest",
      internalNotes: "",
      checkedIn: false,
      checkedInAt: null,
      checkedInBy: null,
      utmSource: input.utmSource || "",
      utmMedium: input.utmMedium || "",
      utmCampaign: input.utmCampaign || "",
      emailSentPending: false,
      emailSentApproved: false,
      emailLastError: null,
      createdAt: now,
      updatedAt: now,
    };
    store.registrations.unshift(reg);
    return { ok: true as const, registration: reg, waitlisted };
  });
}

function shouldWaitlist(
  attendance: AttendanceKey[],
  cap: {
    full_day: { used: number; capacity: number };
    morning: { used: number; capacity: number };
    afternoon: { used: number; capacity: number };
    gala: { used: number; capacity: number };
  }
): boolean {
  if (attendance.includes("full_day") && cap.full_day.used >= cap.full_day.capacity)
    return true;
  if (attendance.includes("morning") && cap.morning.used >= cap.morning.capacity)
    return true;
  if (attendance.includes("afternoon") && cap.afternoon.used >= cap.afternoon.capacity)
    return true;
  if (attendance.includes("gala") && cap.gala.used >= cap.gala.capacity)
    return true;
  return false;
}

export async function updateRegistration(
  id: string,
  patch: Partial<Registration>,
  actor: AdminUserSession
): Promise<Registration | null> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (!sb) return null;
    const dbPatch: Record<string, unknown> = { updated_at: now };
    if (patch.fullName !== undefined) dbPatch.full_name = patch.fullName;
    if (patch.academicTitle !== undefined) dbPatch.academic_title = patch.academicTitle;
    if (patch.position !== undefined) dbPatch.position = patch.position;
    if (patch.organization !== undefined) dbPatch.organization = patch.organization;
    if (patch.phone !== undefined) dbPatch.phone = patch.phone;
    if (patch.email !== undefined) dbPatch.email = patch.email.toLowerCase();
    if (patch.province !== undefined) dbPatch.province = patch.province;
    if (patch.country !== undefined) dbPatch.country = patch.country;
    if (patch.industry !== undefined) dbPatch.industry = patch.industry;
    if (patch.category !== undefined) dbPatch.category = patch.category;
    if (patch.attendance !== undefined) dbPatch.attendance = patch.attendance;
    if (patch.status !== undefined) dbPatch.status = patch.status;
    if (patch.badgeTier !== undefined) dbPatch.badge_tier = patch.badgeTier;
    if (patch.internalNotes !== undefined) dbPatch.internal_notes = patch.internalNotes;
    if (patch.emailSentPending !== undefined) dbPatch.email_sent_pending = patch.emailSentPending;
    if (patch.emailSentApproved !== undefined) dbPatch.email_sent_approved = patch.emailSentApproved;
    if (patch.emailLastError !== undefined) dbPatch.email_last_error = patch.emailLastError;

    const { data } = await sb
      .from("registrations")
      .update(dbPatch)
      .eq("id", id)
      .select("*")
      .single();
    if (!data) return null;
    await appendAuditLog(actor, "UPDATE_REGISTRATION", "registration", id, `Cập nhật hồ sơ ${data.registration_code} (${patch.status || "info"})`);
    return mapRegistrationFromDb(data);
  }

  return withLocalLock((store) => {
    const idx = store.registrations.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    const updated: Registration = {
      ...store.registrations[idx],
      ...patch,
      updatedAt: now,
    };
    store.registrations[idx] = updated;
    store.auditLogs.unshift({
      id: "log-" + crypto.randomUUID(),
      actorEmail: actor.email,
      actorRole: actor.role,
      action: patch.status ? `STATUS_${patch.status.toUpperCase()}` : "UPDATE_REGISTRATION",
      targetType: "registration",
      targetId: updated.registrationCode,
      summary: `Cập nhật hồ sơ ${updated.fullName} (${updated.registrationCode})`,
      createdAt: now,
    });
    store.auditLogs = store.auditLogs.slice(0, 300);
    return updated;
  });
}

export async function deleteRegistration(
  id: string,
  actor: AdminUserSession
): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (!sb) return false;
    const { error } = await sb.from("registrations").delete().eq("id", id);
    if (!error) {
      await appendAuditLog(actor, "DELETE_REGISTRATION", "registration", id, `Xóa hồ sơ ID ${id}`);
    }
    return !error;
  }
  return withLocalLock((store) => {
    const target = store.registrations.find((r) => r.id === id);
    if (!target) return false;
    store.registrations = store.registrations.filter((r) => r.id !== id);
    store.auditLogs.unshift({
      id: "log-" + crypto.randomUUID(),
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "DELETE_REGISTRATION",
      targetType: "registration",
      targetId: target.registrationCode,
      summary: `Xóa hồ sơ ${target.fullName} (${target.registrationCode})`,
      createdAt: new Date().toISOString(),
    });
    return true;
  });
}

// Atomic QR Check-in
export async function performCheckIn(
  input: { token?: string; query?: string; confirm?: boolean },
  actor: AdminUserSession
): Promise<{
  result: "success" | "already" | "invalid" | "unapproved" | "preview";
  message: string;
  registration?: Registration;
}> {
  if (isSupabaseConfigured() && input.token && input.confirm !== false) {
    const sb = createSupabaseAdmin();
    if (sb) {
      const { data } = await sb.rpc("perform_qr_checkin", {
        p_token: input.token,
        p_actor: actor.email,
      });
      if (data) {
        const reg = data.registration
          ? mapRegistrationFromDb(data.registration)
          : undefined;
        if (data.result === "success" && reg) {
          await appendAuditLog(actor, "CHECKIN", "registration", reg.registrationCode, `Check-in QR: ${reg.fullName}`);
        }
        return {
          result: data.result,
          message: data.message,
          registration: reg,
        };
      }
    }
  }

  return withLocalLock((store) => {
    const q = (input.query || "").trim().toLowerCase();
    const qDigits = q.replace(/[\s\-()]/g, "");
    let target: Registration | undefined;

    if (input.token) {
      target = store.registrations.find((r) => r.qrToken === input.token!.trim());
    } else if (q) {
      target = store.registrations.find(
        (r) =>
          r.registrationCode.toLowerCase() === q ||
          r.phone.replace(/[\s\-()]/g, "") === qDigits ||
          r.email.toLowerCase() === q ||
          r.qrToken.toLowerCase() === q
      );
    }

    if (!target) {
      return {
        result: "invalid" as const,
        message: "Vé không hợp lệ hoặc không tìm thấy đại biểu.",
      };
    }

    if (target.status !== "approved") {
      return {
        result: "unapproved" as const,
        message:
          target.status === "waitlist"
            ? "Hồ sơ đang trong danh sách chờ, chưa được duyệt vé."
            : target.status === "rejected"
            ? "Hồ sơ đã bị từ chối."
            : "Hồ sơ đang chờ Ban tổ chức phê duyệt.",
        registration: target,
      };
    }

    if (target.checkedIn) {
      return {
        result: "already" as const,
        message: "Đại biểu đã check-in trước đó.",
        registration: target,
      };
    }

    if (input.confirm === false) {
      return {
        result: "preview" as const,
        message: "Vé hợp lệ — sẵn sàng check-in.",
        registration: target,
      };
    }

    const now = new Date().toISOString();
    target.checkedIn = true;
    target.checkedInAt = now;
    target.checkedInBy = actor.email;
    target.updatedAt = now;

    store.auditLogs.unshift({
      id: "log-" + crypto.randomUUID(),
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "CHECKIN",
      targetType: "registration",
      targetId: target.registrationCode,
      summary: `Check-in thành công: ${target.fullName} (${target.registrationCode})`,
      createdAt: now,
    });
    return {
      result: "success" as const,
      message: "Check-in thành công!",
      registration: target,
    };
  });
}

// ============================================================================
// CMS Updates, Audit Logs, Backup & Restore
// ============================================================================

export async function updateSettings(
  patch: Partial<EventSettings>,
  actor: AdminUserSession
): Promise<EventSettings> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (sb) {
      const current = (await getSiteData()).settings;
      const merged = { ...current, ...patch, updatedAt: now };
      await sb.from("event_settings").upsert(mapSettingsToDb(merged));
      await appendAuditLog(actor, "UPDATE_SETTINGS", "settings", "default", "Cập nhật cấu hình sự kiện / CMS");
      return merged;
    }
  }
  return withLocalLock((store) => {
    store.settings = { ...store.settings, ...patch, updatedAt: now };
    store.auditLogs.unshift({
      id: "log-" + crypto.randomUUID(),
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "UPDATE_SETTINGS",
      targetType: "settings",
      targetId: "default",
      summary: "Cập nhật cấu hình sự kiện / CMS",
      createdAt: now,
    });
    return store.settings;
  });
}

export async function saveCmsCollection<
  K extends "sessions" | "speakers" | "partners" | "honors" | "faqs" | "media"
>(
  collection: K,
  items: FullStoreData[K],
  actor: AdminUserSession
): Promise<FullStoreData[K]> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (sb) {
      const tableMap = {
        sessions: "program_sessions",
        speakers: "speakers",
        partners: "partners",
        honors: "honor_items",
        faqs: "faq_items",
        media: "gallery_media",
      } as const;
      const tbl = tableMap[collection];
      const rows = (items as unknown[]).map((it) => mapCollectionItemToDb(collection, it));
      if (rows.length) {
        const { error: upsertErr } = await sb.from(tbl).upsert(rows, { onConflict: "id" });
        if (upsertErr) {
          throw new Error(`Không lưu được ${collection}: ${upsertErr.message}`);
        }
      }
      const keepIds = new Set(
        (items as Array<{ id: string }>).map((it) => it.id).filter(Boolean)
      );
      const { data: existingRows, error: fetchErr } = await sb.from(tbl).select("id");
      if (fetchErr) {
        throw new Error(`Không đọc được danh sách ${collection} hiện tại: ${fetchErr.message}`);
      }
      const staleIds = (existingRows || [])
        .map((r: { id: string }) => r.id)
        .filter((id: string) => !keepIds.has(id));
      if (staleIds.length) {
        const { error: delErr } = await sb.from(tbl).delete().in("id", staleIds);
        if (delErr) {
          throw new Error(`Không xóa được mục cũ trong ${collection}: ${delErr.message}`);
        }
      }
      await appendAuditLog(actor, `UPDATE_${collection.toUpperCase()}`, collection, "bulk", `Cập nhật ${items.length} mục ${collection}`);
      return items;
    }
  }
  return withLocalLock((store) => {
    store[collection] = items;
    store.auditLogs.unshift({
      id: "log-" + crypto.randomUUID(),
      actorEmail: actor.email,
      actorRole: actor.role,
      action: `UPDATE_${collection.toUpperCase()}`,
      targetType: collection,
      targetId: "bulk",
      summary: `Cập nhật ${items.length} mục ${collection}`,
      createdAt: now,
    });
    return store[collection];
  });
}

export async function listAuditLogs(): Promise<AuditLogEntry[]> {
  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (sb) {
      const { data } = await sb
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(150);
      return (data || []).map((l) => ({
        id: l.id,
        actorEmail: l.actor_email,
        actorRole: l.actor_role,
        action: l.action,
        targetType: l.target_type,
        targetId: l.target_id,
        summary: l.summary,
        createdAt: l.created_at,
      }));
    }
  }
  const store = await readLocalStore();
  return store.auditLogs.slice(0, 150);
}

async function appendAuditLog(
  actor: AdminUserSession,
  action: string,
  targetType: string,
  targetId: string,
  summary: string
) {
  const sb = createSupabaseAdmin();
  if (!sb) return;
  await sb.from("audit_logs").insert({
    actor_email: actor.email,
    actor_role: actor.role,
    action,
    target_type: targetType,
    target_id: targetId,
    summary,
  });
}

export async function exportFullBackup(): Promise<FullStoreData> {
  if (isSupabaseConfigured()) {
    const [site, regs, logs] = await Promise.all([
      getSiteData(),
      listRegistrationsInternal(),
      listAuditLogs(),
    ]);
    return {
      ...site,
      registrations: regs,
      auditLogs: logs,
      sequenceCounter: regs.length + 1,
    };
  }
  return readLocalStore();
}

export async function restoreFullBackup(
  payload: FullStoreData,
  actor: AdminUserSession
): Promise<void> {
  if (isSupabaseConfigured()) {
    throw new Error("Khôi phục toàn phần trực tiếp chỉ hỗ trợ ở Chế độ Demo cục bộ. Với Supabase, dùng pg_restore hoặc Supabase Dashboard.");
  }
  await withLocalLock((store) => {
    store.settings = payload.settings || store.settings;
    store.sessions = payload.sessions || store.sessions;
    store.speakers = payload.speakers || store.speakers;
    store.partners = payload.partners || store.partners;
    store.honors = payload.honors || store.honors;
    store.faqs = payload.faqs || store.faqs;
    store.media = payload.media || store.media;
    store.registrations = payload.registrations || store.registrations;
    store.sequenceCounter = Math.max(
      payload.sequenceCounter || 1,
      store.registrations.length + 1
    );
    store.auditLogs.unshift({
      id: "log-" + crypto.randomUUID(),
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "RESTORE_BACKUP",
      targetType: "system",
      targetId: "default",
      summary: `Khôi phục dữ liệu từ bản sao lưu (${store.registrations.length} hồ sơ).`,
      createdAt: new Date().toISOString(),
    });
  });
}

export async function bulkImportRegistrations(
  rows: Array<{
    fullName: string;
    academicTitle?: string;
    position?: string;
    organization: string;
    phone: string;
    email: string;
    category?: Registration["category"];
    badgeTier?: Registration["badgeTier"];
    status?: RegistrationStatus;
    attendance?: AttendanceKey[];
  }>,
  actor: AdminUserSession
): Promise<{ imported: number; skipped: number }> {
  let imported = 0;
  let skipped = 0;
  for (const row of rows) {
    if (!row.fullName || !row.email || !row.phone) {
      skipped++;
      continue;
    }
    const res = await createRegistration({
      fullName: row.fullName,
      academicTitle: row.academicTitle || "",
      position: row.position || "",
      organization: row.organization || "Đơn vị khách mời",
      phone: row.phone,
      email: row.email,
      province: "",
      country: "Việt Nam",
      industry: "",
      category: row.category || "guest",
      attendance: row.attendance?.length ? row.attendance : ["full_day"],
      invitationCode: "",
      networkingNeeds: "",
      specialSupport: "",
      note: "Nhập từ Excel",
      consentAccurate: true,
      consentPrivacy: true,
      consentNewsletter: false,
      utmSource: "excel-import",
      utmMedium: "admin",
      utmCampaign: "",
      websiteTrap: "",
    });
    if (res.ok) {
      imported++;
      if (row.badgeTier || row.status) {
        await updateRegistration(
          res.registration.id,
          {
            badgeTier: row.badgeTier || res.registration.badgeTier,
            status: row.status || res.registration.status,
          },
          actor
        );
      }
    } else {
      skipped++;
    }
  }
  return { imported, skipped };
}

// ============================================================================
// DB Row Mappers (snake_case <-> camelCase)
// ============================================================================

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapSettingsFromDb(r: any): EventSettings {
  return {
    id: r.id,
    eventTitleVi: r.event_title_vi,
    eventTitleEn: r.event_title_en,
    eventYear: r.event_year,
    themeVi: r.theme_vi,
    themeEn: r.theme_en,
    dualLabelVi: r.dual_label_vi,
    dualLabelEn: r.dual_label_en,
    sloganVi: r.slogan_vi,
    sloganEn: r.slogan_en,
    messageVi: r.message_vi,
    messageEn: r.message_en,
    closingMottoVi: r.closing_motto_vi,
    closingMottoEn: r.closing_motto_en,
    eventDate: r.event_date,
    startTime: r.start_time,
    endTime: r.end_time,
    cityVi: r.city_vi,
    cityEn: r.city_en,
    venueName: r.venue_name || "",
    venueAddress: r.venue_address || "",
    mapsEmbedUrl: r.maps_embed_url || "",
    mapsDirectionsUrl: r.maps_directions_url || "",
    parkingGuide: r.parking_guide || "",
    transitGuide: r.transit_guide || "",
    organizerName: r.organizer_name,
    hotline: r.hotline || "",
    email: r.email || "",
    zaloUrl: r.zalo_url || "",
    facebookUrl: r.facebook_url || "",
    websiteUrl: r.website_url || "",
    logoUrl: r.logo_url || "",
    heroImageUrl: r.hero_image_url || "/images/hero-dual-transformation.webp",
    introVideoUrl: r.intro_video_url || "",
    programPdfUrl: r.program_pdf_url || "",
    registrationOpen: Boolean(r.registration_open),
    autoApprove: Boolean(r.auto_approve),
    capacityFullDay: Number(r.capacity_full_day || 500),
    capacityMorning: Number(r.capacity_morning || 400),
    capacityAfternoon: Number(r.capacity_afternoon || 400),
    capacityGala: Number(r.capacity_gala || 250),
    retentionDays: Number(r.retention_days || 365),
    emailSubjectPending: r.email_subject_pending || "",
    emailSubjectApproved: r.email_subject_approved || "",
    emailFooterNote: r.email_footer_note || "",
    updatedAt: r.updated_at,
  };
}

function mapSettingsToDb(s: EventSettings) {
  return {
    id: "default",
    event_title_vi: s.eventTitleVi,
    event_title_en: s.eventTitleEn,
    event_year: s.eventYear,
    theme_vi: s.themeVi,
    theme_en: s.themeEn,
    dual_label_vi: s.dualLabelVi,
    dual_label_en: s.dualLabelEn,
    slogan_vi: s.sloganVi,
    slogan_en: s.sloganEn,
    message_vi: s.messageVi,
    message_en: s.messageEn,
    closing_motto_vi: s.closingMottoVi,
    closing_motto_en: s.closingMottoEn,
    event_date: s.eventDate,
    start_time: s.startTime,
    end_time: s.endTime,
    city_vi: s.cityVi,
    city_en: s.cityEn,
    venue_name: s.venueName,
    venue_address: s.venueAddress,
    maps_embed_url: s.mapsEmbedUrl,
    maps_directions_url: s.mapsDirectionsUrl,
    parking_guide: s.parkingGuide,
    transit_guide: s.transitGuide,
    organizer_name: s.organizerName,
    hotline: s.hotline,
    email: s.email,
    zalo_url: s.zaloUrl,
    facebook_url: s.facebookUrl,
    website_url: s.websiteUrl,
    logo_url: s.logoUrl,
    hero_image_url: s.heroImageUrl,
    intro_video_url: s.introVideoUrl,
    program_pdf_url: s.programPdfUrl,
    registration_open: s.registrationOpen,
    auto_approve: s.autoApprove,
    capacity_full_day: s.capacityFullDay,
    capacity_morning: s.capacityMorning,
    capacity_afternoon: s.capacityAfternoon,
    capacity_gala: s.capacityGala,
    retention_days: s.retentionDays,
    email_subject_pending: s.emailSubjectPending,
    email_subject_approved: s.emailSubjectApproved,
    email_footer_note: s.emailFooterNote,
    updated_at: s.updatedAt,
  };
}

function mapSessionFromDb(r: any): ProgramSession {
  return {
    id: r.id,
    blockCode: r.block_code,
    blockTitleVi: r.block_title_vi,
    blockTitleEn: r.block_title_en,
    blockTimeRange: r.block_time_range,
    sessionCode: r.session_code,
    typeLabelVi: r.type_label_vi,
    typeLabelEn: r.type_label_en,
    titleVi: r.title_vi,
    titleEn: r.title_en,
    descriptionVi: r.description_vi || "",
    descriptionEn: r.description_en || "",
    timeStart: r.time_start,
    timeEnd: r.time_end,
    period: r.period,
    pillar: r.pillar,
    isPanel: Boolean(r.is_panel),
    speakerNames: r.speaker_names || [],
    moderator: r.moderator || undefined,
    suggestedTopics: r.suggested_topics || undefined,
    imageUrl: r.image_url || undefined,
    isProposed: Boolean(r.is_proposed),
    capacity: Number(r.capacity || 400),
    sortOrder: Number(r.sort_order || 0),
  };
}

function mapSpeakerFromDb(r: any): Speaker {
  return {
    id: r.id,
    title: r.title || "",
    fullName: r.full_name,
    roleVi: r.role_vi || "",
    roleEn: r.role_en || "",
    organizationVi: r.organization_vi || "",
    organizationEn: r.organization_en || "",
    topicVi: r.topic_vi || "",
    topicEn: r.topic_en || "",
    bioVi: r.bio_vi || "",
    bioEn: r.bio_en || "",
    photoUrl: r.photo_url || "",
    sessionRefs: r.session_refs || [],
    isTentative: Boolean(r.is_tentative),
    isGroupPlaceholder: Boolean(r.is_group_placeholder),
    sortOrder: Number(r.sort_order || 0),
  };
}

function mapPartnerFromDb(r: any): Partner {
  return {
    id: r.id,
    name: r.name,
    tier: r.tier,
    logoUrl: r.logo_url || "",
    websiteUrl: r.website_url || "",
    scale: r.scale || "md",
    sortOrder: Number(r.sort_order || 0),
    visible: Boolean(r.visible),
  };
}

function mapHonorFromDb(r: any): HonorItem {
  return {
    id: r.id,
    code: r.code,
    titleVi: r.title_vi,
    titleEn: r.title_en,
    summaryVi: r.summary_vi || "",
    summaryEn: r.summary_en || "",
    detailVi: r.detail_vi || "",
    detailEn: r.detail_en || "",
    imageUrl: r.image_url || "",
    sortOrder: Number(r.sort_order || 0),
  };
}

function mapFaqFromDb(r: any): FaqItem {
  return {
    id: r.id,
    questionVi: r.question_vi,
    questionEn: r.question_en,
    answerVi: r.answer_vi,
    answerEn: r.answer_en,
    sortOrder: Number(r.sort_order || 0),
    visible: Boolean(r.visible),
  };
}

function mapMediaFromDb(r: any): GalleryMedia {
  return {
    id: r.id,
    titleVi: r.title_vi,
    titleEn: r.title_en,
    subtitleVi: r.subtitle_vi || "",
    subtitleEn: r.subtitle_en || "",
    imageUrl: r.image_url,
    category: r.category,
    sortOrder: Number(r.sort_order || 0),
  };
}

function mapRegistrationFromDb(r: any): Registration {
  return {
    id: r.id,
    registrationCode: r.registration_code,
    qrToken: r.qr_token,
    fullName: r.full_name,
    academicTitle: r.academic_title || "",
    position: r.position || "",
    organization: r.organization,
    phone: r.phone,
    email: r.email,
    province: r.province || "",
    country: r.country || "Việt Nam",
    industry: r.industry || "",
    category: r.category,
    attendance: r.attendance || [],
    invitationCode: r.invitation_code || "",
    networkingNeeds: r.networking_needs || "",
    specialSupport: r.special_support || "",
    note: r.note || "",
    consentAccurate: Boolean(r.consent_accurate),
    consentPrivacy: Boolean(r.consent_privacy),
    consentNewsletter: Boolean(r.consent_newsletter),
    status: r.status,
    badgeTier: r.badge_tier,
    internalNotes: r.internal_notes || "",
    checkedIn: Boolean(r.checked_in),
    checkedInAt: r.checked_in_at || null,
    checkedInBy: r.checked_in_by || null,
    utmSource: r.utm_source || "",
    utmMedium: r.utm_medium || "",
    utmCampaign: r.utm_campaign || "",
    emailSentPending: Boolean(r.email_sent_pending),
    emailSentApproved: Boolean(r.email_sent_approved),
    emailLastError: r.email_last_error || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapCollectionItemToDb(col: string, item: any) {
  switch (col) {
    case "sessions":
      return {
        id: item.id,
        block_code: item.blockCode,
        block_title_vi: item.blockTitleVi,
        block_title_en: item.blockTitleEn,
        block_time_range: item.blockTimeRange,
        session_code: item.sessionCode,
        type_label_vi: item.typeLabelVi,
        type_label_en: item.typeLabelEn,
        title_vi: item.titleVi,
        title_en: item.titleEn,
        description_vi: item.descriptionVi,
        description_en: item.descriptionEn,
        time_start: item.timeStart,
        time_end: item.timeEnd,
        period: item.period,
        pillar: item.pillar,
        is_panel: item.isPanel,
        speaker_names: item.speakerNames || [],
        moderator: item.moderator || null,
        suggested_topics: item.suggestedTopics || null,
        image_url: item.imageUrl || null,
        is_proposed: Boolean(item.isProposed),
        capacity: item.capacity || 400,
        sort_order: item.sortOrder || 0,
      };
    case "speakers":
      return {
        id: item.id,
        title: item.title,
        full_name: item.fullName,
        role_vi: item.roleVi,
        role_en: item.roleEn,
        organization_vi: item.organizationVi,
        organization_en: item.organizationEn,
        topic_vi: item.topicVi,
        topic_en: item.topicEn,
        bio_vi: item.bioVi,
        bio_en: item.bioEn,
        photo_url: item.photoUrl,
        session_refs: item.sessionRefs || [],
        is_tentative: Boolean(item.isTentative),
        is_group_placeholder: Boolean(item.isGroupPlaceholder),
        sort_order: item.sortOrder || 0,
      };
    case "partners":
      return {
        id: item.id,
        name: item.name,
        tier: item.tier,
        logo_url: item.logoUrl,
        website_url: item.websiteUrl,
        scale: item.scale,
        sort_order: item.sortOrder || 0,
        visible: Boolean(item.visible),
      };
    case "honors":
      return {
        id: item.id,
        code: item.code,
        title_vi: item.titleVi,
        title_en: item.titleEn,
        summary_vi: item.summaryVi,
        summary_en: item.summaryEn,
        detail_vi: item.detailVi,
        detail_en: item.detailEn,
        image_url: item.imageUrl,
        sort_order: item.sortOrder || 0,
      };
    case "faqs":
      return {
        id: item.id,
        question_vi: item.questionVi,
        question_en: item.questionEn,
        answer_vi: item.answerVi,
        answer_en: item.answerEn,
        sort_order: item.sortOrder || 0,
        visible: Boolean(item.visible),
      };
    default:
      return {
        id: item.id,
        title_vi: item.titleVi,
        title_en: item.titleEn,
        subtitle_vi: item.subtitleVi,
        subtitle_en: item.subtitleEn,
        image_url: item.imageUrl,
        category: item.category,
        sort_order: item.sortOrder || 0,
      };
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
