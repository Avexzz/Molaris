import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/ArcanePanel";
import { ExperimentDeck } from "@/components/ExperimentDeck";
import { useTranslation } from "@/lib/i18n";

export const Route = createFileRoute("/experiment")({
  head: () => ({
    meta: [
      { title: "Experiment Log — Molaris" },
      {
        name: "description",
        content:
          "Track one run from its objective to its seal: stages, an append-only event log, and the notes and sealed records it produced.",
      },
    ],
  }),
  component: ExperimentPage,
});

function ExperimentPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader
        title={t((d) => d.experiment.pageTitle)}
        description={t((d) => d.experiment.pageDescription)}
      />
      <ExperimentDeck />
    </>
  );
}
