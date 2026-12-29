import { getSiteData } from "@/lib/store";
import { getSystemMode } from "@/lib/env";
import { LandingPageClient } from "@/components/LandingPageClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getSiteData();
  const mode = getSystemMode();

  // Emit Schema.org Event JSON-LD only when enough confirmed venue data exists
  const jsonLd = data.settings.venueName
    ? {
        "@context": "https://schema.org",
        "@type": "Event",
        name: `${data.settings.eventTitleVi} — ${data.settings.themeVi}`,
        startDate: `${data.settings.eventDate}T${data.settings.startTime}:00+07:00`,
        endDate: `${data.settings.eventDate}T${data.settings.endTime}:00+07:00`,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        location: {
          "@type": "Place",
          name: data.settings.venueName,
          address: data.settings.venueAddress || data.settings.cityVi,
        },
        organizer: {
          "@type": "Organization",
          name: data.settings.organizerName,
        },
        description: data.settings.messageVi,
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <LandingPageClient data={data} mode={mode} />
    </>
  );
}
