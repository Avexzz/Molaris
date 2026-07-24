import { Outlet, createRootRoute, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useTranslation } from "@/lib/i18n";

function NotFoundComponent() {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="text-center">
        <div className="font-mono text-[10px] tracking-[0.3em] text-copper">
          {t((d) => d.app.notFoundCode)}
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-foreground">
          {t((d) => d.app.notFoundTitle)}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t((d) => d.app.notFoundBody)} <kbd className="font-mono text-cyan">Ctrl+K</kbd>.
        </p>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-md text-center">
        <div className="font-mono text-[10px] tracking-[0.3em] text-danger">
          {t((d) => d.app.errorCode)}
        </div>
        <h1 className="mt-2 text-xl font-semibold text-foreground">{t((d) => d.app.errorTitle)}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-4 border border-border bg-panel-elevated px-3 py-1.5 text-xs text-foreground transition-colors duration-150 hover:border-copper hover:text-copper"
        >
          {t((d) => d.app.retry)}
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Molaris — Arcane Lab OS" },
      {
        name: "description",
        content:
          "Molaris is an offline desktop assistant for chemistry calculations, equations and lab notes.",
      },
    ],
  }),
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});
