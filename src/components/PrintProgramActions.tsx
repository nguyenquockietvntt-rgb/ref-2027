"use client";

import { Printer, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/primitives";

export function PrintProgramActions() {
  return (
    <div className="mb-6 flex items-center justify-between gap-4 no-print">
      <Link
        href="/#chuong-trinh"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004A98] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Quay lại chương trình
      </Link>
      <Button size="sm" onClick={() => window.print()}>
        <Printer className="h-4 w-4" />
        In / Lưu thành PDF (A4)
      </Button>
    </div>
  );
}
