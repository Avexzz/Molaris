import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/ArcanePanel";
import { PrepDeck } from "@/components/PrepDeck";
import { useTranslation } from "@/lib/i18n";

export const Route = createFileRoute("/prep")({
  head: () => ({
    meta: [
      { title: "Prep Deck — Molaris" },
      {
        name: "description",
        content:
          "Declare a target solution and get the procedure: mass or volume to measure, the glassware for it, the hazards, and the propagated uncertainty.",
      },
    ],
  }),
  component: PrepPage,
});

function PrepPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader
        title={t((d) => d.prep.pageTitle)}
        description={t((d) => d.prep.pageDescription)}
      />
      <PrepDeck />
    </>
  );
}
