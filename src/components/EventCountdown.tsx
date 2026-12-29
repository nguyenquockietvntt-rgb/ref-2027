"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/types";

export function EventCountdown({
  eventDate,
  startTime = "08:00",
  locale = "vi",
}: {
  eventDate: string;
  startTime?: string;
  locale?: Locale;
}) {
  const [parts, setParts] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    started: boolean;
  } | null>(null);

  useEffect(() => {
    const targetIso = `${eventDate}T${startTime}:00+07:00`;
    const targetMs = new Date(targetIso).getTime();

    const update = () => {
      const diff = targetMs - Date.now();
      if (Number.isNaN(targetMs) || diff <= 0) {
        setParts({ days: 0, hours: 0, minutes: 0, seconds: 0, started: true });
        return;
      }
      const days = Math.floor(diff / 86_400_000);
      const hours = Math.floor((diff % 86_400_000) / 3_600_000);
      const minutes = Math.floor((diff % 3_600_000) / 60_000);
      const seconds = Math.floor((diff % 60_000) / 1000);
      setParts({ days, hours, minutes, seconds, started: false });
    };

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [eventDate, startTime]);

  if (parts?.started) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-[#00865E]/25 bg-[#00865E]/8 px-4 py-1.5 text-xs font-semibold text-[#006B4B]">
        <span className="h-2 w-2 rounded-full bg-[#00865E]" />
        {locale === "vi" ? "Sự kiện đã chính thức diễn ra" : "Event is live"}
      </div>
    );
  }

  const items = [
    { val: parts ? String(parts.days).padStart(2, "0") : "--", label: locale === "vi" ? "Ngày" : "Days" },
    { val: parts ? String(parts.hours).padStart(2, "0") : "--", label: locale === "vi" ? "Giờ" : "Hrs" },
    { val: parts ? String(parts.minutes).padStart(2, "0") : "--", label: locale === "vi" ? "Phút" : "Min" },
    { val: parts ? String(parts.seconds).padStart(2, "0") : "--", label: locale === "vi" ? "Giây" : "Sec" },
  ];

  return (
    <div
      className="flex flex-wrap items-center gap-2.5"
      aria-label={locale === "vi" ? "Đếm ngược tới ngày khai mạc" : "Countdown to opening day"}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex min-w-[60px] flex-col items-center rounded-xl border border-[#D9E5F1] bg-white px-2.5 py-2 shadow-xs"
        >
          <span className="tabular-nums text-lg font-extrabold leading-none text-[#002B63]">
            {item.val}
          </span>
          <span className="mt-1 text-[10px] font-semibold tracking-wider text-[#4B5E76] uppercase">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}
