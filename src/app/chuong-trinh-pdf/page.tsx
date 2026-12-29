import { getSiteData } from "@/lib/store";
import { PrintProgramActions } from "@/components/PrintProgramActions";
import { BrandLogo } from "@/components/BrandLogo";
import { formatVietnamDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Chương trình Diễn đàn (Bản in PDF)",
};

export default async function PrintableProgramPage() {
  const { settings, sessions } = await getSiteData();

  return (
    <div className="min-h-screen bg-[#F3F8FC] px-4 py-10 print:bg-white print:p-0">
      <div className="mx-auto max-w-[820px]">
        <PrintProgramActions />

        <div className="rounded-2xl border border-[#D9E5F1] bg-white p-8 shadow-sm print:border-none print:shadow-none print:p-4">
          <div className="flex items-center justify-between border-b-2 border-[#002B63] pb-5">
            <BrandLogo logoUrl={settings.logoUrl} />
            <div className="text-right text-xs text-[#4B5E76]">
              <p className="font-bold text-[#002B63]">{formatVietnamDate(settings.eventDate)}</p>
              <p className="tabular-nums">{settings.startTime} – {settings.endTime}</p>
              <p>{settings.venueName || settings.cityVi}</p>
            </div>
          </div>

          <div className="my-6 text-center">
            <h1 className="font-display text-2xl font-extrabold text-[#002B63] uppercase">
              {settings.eventTitleVi}
            </h1>
            <p className="mt-1 text-base font-bold text-[#004A98] uppercase">
              {settings.themeVi}
            </p>
            <p className="mt-2 text-xs text-[#4B5E76]">{settings.messageVi}</p>
          </div>

          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#002B63] text-white">
                <th className="w-28 px-3 py-2.5">Thời gian</th>
                <th className="w-24 px-3 py-2.5">Phiên</th>
                <th className="px-3 py-2.5">Nội dung &amp; Diễn giả</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E5F1]">
              {sessions.map((s) => (
                <tr key={s.id} className="print-break-inside-avoid">
                  <td className="px-3 py-2.5 font-bold tabular-nums text-[#004A98] align-top">
                    {s.timeStart} – {s.timeEnd}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-[#002B63] align-top">
                    {s.sessionCode}
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <p className="font-bold text-[#002B63]">{s.titleVi}</p>
                    <p className="mt-0.5 text-[#4B5E76]">{s.descriptionVi}</p>
                    {s.speakerNames.length > 0 && (
                      <p className="mt-0.5 font-semibold text-[#00865E]">
                        {s.speakerNames.join(" · ")}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="mt-6 border-t border-[#D9E5F1] pt-4 text-center text-[11px] font-bold tracking-wider text-[#002B63] uppercase">
            {settings.closingMottoVi}
          </p>
        </div>
      </div>
    </div>
  );
}
