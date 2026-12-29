import { EventSettings, ProgramSession } from "./types";

function toIcsTimestamp(dateIso: string, hhmm: string): string {
  // Vietnam time UTC+7 -> convert to UTC
  const [y, m, d] = dateIso.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  const utcMs = Date.UTC(y, (m || 1) - 1, d || 1, (hh || 0) - 7, mm || 0, 0);
  const dt = new Date(utcMs);
  return (
    dt.getUTCFullYear() +
    String(dt.getUTCMonth() + 1).padStart(2, "0") +
    String(dt.getUTCDate()).padStart(2, "0") +
    "T" +
    String(dt.getUTCHours()).padStart(2, "0") +
    String(dt.getUTCMinutes()).padStart(2, "0") +
    "00Z"
  );
}

export function buildGoogleCalendarUrl(
  settings: EventSettings,
  session?: ProgramSession
): string {
  const start = session
    ? toIcsTimestamp(settings.eventDate, session.timeStart)
    : toIcsTimestamp(settings.eventDate, settings.startTime);
  const end = session
    ? toIcsTimestamp(settings.eventDate, session.timeEnd)
    : toIcsTimestamp(settings.eventDate, settings.endTime);
  const title = session
    ? `${session.sessionCode} — ${session.titleVi} | REF 2027`
    : `${settings.eventTitleVi} — ${settings.themeVi}`;
  const details = session
    ? `${session.descriptionVi}\nDiễn đàn Kinh tế Kỷ lục 2027`
    : `${settings.messageVi}\nThời gian: ${settings.startTime} – ${settings.endTime}`;
  const location = settings.venueName
    ? `${settings.venueName}${settings.venueAddress ? ", " + settings.venueAddress : ""}`
    : settings.cityVi;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${start}/${end}`,
    details,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildOutlookCalendarUrl(
  settings: EventSettings,
  session?: ProgramSession
): string {
  const startTime = session ? session.timeStart : settings.startTime;
  const endTime = session ? session.timeEnd : settings.endTime;
  const title = session
    ? `${session.sessionCode} — ${session.titleVi} | REF 2027`
    : settings.eventTitleVi;
  const body = session ? session.descriptionVi : settings.messageVi;
  const location = settings.venueName || settings.cityVi;

  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: title,
    body,
    location,
    startdt: `${settings.eventDate}T${startTime}:00+07:00`,
    enddt: `${settings.eventDate}T${endTime}:00+07:00`,
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export function downloadIcsFile(
  settings: EventSettings,
  session?: ProgramSession
): void {
  const start = session
    ? toIcsTimestamp(settings.eventDate, session.timeStart)
    : toIcsTimestamp(settings.eventDate, settings.startTime);
  const end = session
    ? toIcsTimestamp(settings.eventDate, session.timeEnd)
    : toIcsTimestamp(settings.eventDate, settings.endTime);
  const title = session
    ? `${session.sessionCode}: ${session.titleVi}`
    : `${settings.eventTitleVi} - ${settings.themeVi}`;
  const desc = (session ? session.descriptionVi : settings.messageVi).replace(
    /\n/g,
    "\\n"
  );
  const loc = settings.venueName
    ? `${settings.venueName}${settings.venueAddress ? ", " + settings.venueAddress : ""}`
    : settings.cityVi;

  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Record Economic Forum 2027//VI",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${session ? session.id : "ref-2027-main"}@recordeconomicforum.vn`,
    `DTSTAMP:${toIcsTimestamp("2026-12-28", "08:00")}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${desc}`,
    `LOCATION:${loc}`,
    "STATUS:TENTATIVE",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = session ? `REF2027-${session.id}.ics` : "REF2027-lich-su-kien.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
