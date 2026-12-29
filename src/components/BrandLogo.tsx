"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({
  logoUrl,
  dark = false,
  compact = false,
  className,
}: {
  logoUrl?: string;
  dark?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 shrink-0", className)}>
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt="Diễn đàn Kinh tế Kỷ lục 2027"
          width={40}
          height={40}
          className="h-9 w-9 object-contain"
        />
      ) : (
        <svg
          className="h-9 w-9 shrink-0"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="28"
            stroke={dark ? "#FFFFFF" : "#002B63"}
            strokeOpacity={dark ? 0.28 : 0.16}
            strokeWidth="2"
          />
          <path
            d="M32 6C42 10 49 20 49 32C49 37 47 42 44 46"
            stroke={dark ? "#00C8F0" : "#0077CE"}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M58 32C54 42 44 49 32 49C27 49 22 47 18 44"
            stroke={dark ? "#E7CB8F" : "#002B63"}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M32 58C22 54 15 44 15 32C15 27 17 22 20 18"
            stroke={dark ? "#63C947" : "#00865E"}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M6 32C10 22 20 15 32 15C37 15 42 17 46 20"
            stroke={dark ? "#FFFFFF" : "#004A98"}
            strokeOpacity="0.88"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="32" cy="32" r="7.5" fill={dark ? "#FFFFFF" : "#002B63"} />
          <circle cx="32" cy="32" r="3.2" fill={dark ? "#002B63" : "#00C8F0"} />
        </svg>
      )}
      {!compact && (
        <>
          <span
            className={cn(
              "hidden h-7 w-px sm:block",
              dark ? "bg-white/25" : "bg-[#002B63]/15"
            )}
          />
          <span className="flex flex-col leading-tight">
            <span
              className={cn(
                "text-[10.5px] sm:text-[11px] font-extrabold tracking-[0.06em] sm:tracking-[0.08em] uppercase whitespace-nowrap",
                dark ? "text-white" : "text-[#002B63]"
              )}
            >
              <span className="sm:hidden">REF 2027</span>
              <span className="hidden sm:inline">Record Economic Forum</span>
            </span>
            <span
              className={cn(
                "hidden sm:block text-[10.5px] font-medium mt-0.5 whitespace-nowrap",
                dark ? "text-blue-100/85" : "text-[#4B5E76]"
              )}
            >
              Diễn đàn Kinh tế Kỷ lục 2027
            </span>
          </span>
        </>
      )}
    </span>
  );
}
