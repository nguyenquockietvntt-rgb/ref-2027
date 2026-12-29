import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { findRegistrationByToken, getSiteData } from "@/lib/store";
import { TicketViewClient } from "@/components/TicketViewClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Vé điện tử QR Code",
  robots: { index: false, follow: false },
};

export default async function TicketPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [reg, { settings }] = await Promise.all([
    findRegistrationByToken(decodeURIComponent(token)),
    getSiteData(),
  ]);

  if (!reg) {
    notFound();
  }

  if (reg.status !== "approved") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F8FC] px-4">
        <div className="max-w-md rounded-[24px] border border-[#D9E5F1] bg-white p-8 text-center shadow-sm">
          <h1 className="font-display text-2xl font-bold text-[#002B63]">
            Vé chưa được kích hoạt
          </h1>
          <p className="mt-2 text-sm text-[#4B5E76]">
            Hồ sơ <strong>{reg.registrationCode}</strong> hiện đang ở trạng thái{" "}
            <strong>
              {reg.status === "waitlist"
                ? "Danh sách chờ"
                : reg.status === "rejected"
                ? "Từ chối"
                : "Chờ Ban tổ chức phê duyệt"}
            </strong>
            . Vé điện tử QR chỉ có hiệu lực sau khi được duyệt.
          </p>
          <Link
            href="/tra-cuu"
            className="mt-6 inline-flex h-11 items-center rounded-full bg-[#002B63] px-6 text-xs font-bold text-white uppercase"
          >
            Tra cứu lại sau
          </Link>
        </div>
      </div>
    );
  }

  // Generate QR containing ONLY opaque random token — NO personal info inside QR
  const qrDataUrl = await QRCode.toDataURL(reg.qrToken, {
    width: 360,
    margin: 2,
    color: { dark: "#002B63", light: "#FFFFFF" },
    errorCorrectionLevel: "M",
  });

  return (
    <TicketViewClient
      registration={reg}
      settings={settings}
      qrDataUrl={qrDataUrl}
    />
  );
}
