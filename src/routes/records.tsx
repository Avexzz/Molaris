import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/ArcanePanel";
import { RecordsLedger } from "@/components/RecordsLedger";
import { useTranslation } from "@/lib/i18n";

export const Route = createFileRoute("/records")({
  head: () => ({
    meta: [
      { title: "Sealed Records — Molaris" },
      {
        name: "description",
        content:
          "Immutable preparation records, each frozen with a SHA-256 digest of its own payload. Re-hash later and either the digest matches or the record was edited.",
      },
    ],
  }),
  component: RecordsPage,
});

function RecordsPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader
        title={t((d) => d.records.pageTitle)}
        description={t((d) => d.records.pageDescription)}
      />
      <RecordsLedger />
    </>
  );
}
