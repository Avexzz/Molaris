import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/ArcanePanel";
import { ReagentShelf } from "@/components/ReagentShelf";
import { useTranslation } from "@/lib/i18n";

export const Route = createFileRoute("/inventory")({
  head: () => ({
    meta: [
      { title: "Inventory — Molaris" },
      {
        name: "description",
        content:
          "The bottles that actually exist on your shelf: lot, assay, expiry and how much is left. The Prep Deck plans from these and draws them down when a record is sealed.",
      },
    ],
  }),
  component: InventoryPage,
});

function InventoryPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader
        title={t((d) => d.inventory.pageTitle)}
        description={t((d) => d.inventory.pageDescription)}
      />
      <ReagentShelf />
    </>
  );
}
