import { useState, type CSSProperties } from "react";
import { ArrowUpRight, Layers3 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

const ACCENTS = ["cyan", "copper", "cyan", "cyan", "green"] as const;

export function ModuleStack() {
  const { t } = useTranslation();
  const modules = t((d) => d.moduleStack.modules);
  const [front, setFront] = useState(0);
  const ordered = modules.map((_, offset) => ({
    module: modules[(front + offset) % modules.length],
    accent: ACCENTS[(front + offset) % modules.length],
  }));

  return (
    <section>
      <div className="mb-3 flex items-end justify-between">
        <div>
          <div className="font-mono text-2xs tracking-[0.18em] text-copper">
            {t((d) => d.moduleStack.phase)}
          </div>
          <h2 className="mt-1 text-sm font-semibold text-foreground">
            {t((d) => d.moduleStack.heading)}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setFront((value) => (value + 1) % modules.length)}
          className="inline-flex items-center gap-1.5 border border-border px-2 py-1 font-mono text-2xs tracking-wider text-muted-foreground transition-colors hover:border-cyan/60 hover:text-cyan"
        >
          <Layers3 className="h-3 w-3" />
          {t((d) => d.moduleStack.rotate)}
        </button>
      </div>

      <div className="module-stack" aria-live="polite">
        {ordered.map(({ module, accent }, index) => (
          <article
            key={module.code}
            className="module-stack-card"
            data-front={index === 0}
            style={
              {
                transform: `translate(${index * 11}px, ${index * 9}px) scale(${1 - index * 0.035})`,
                zIndex: modules.length - index,
                opacity: 1 - index * 0.16,
              } as CSSProperties
            }
            aria-hidden={index !== 0}
          >
            <div className={`module-stack-accent module-stack-accent-${accent}`} />
            <div className="flex items-start justify-between">
              <span className="font-mono text-2xs tracking-[0.18em] text-muted-foreground">
                {module.code}
              </span>
              <span className="border border-positive/30 px-1.5 py-0.5 font-mono text-2xs tracking-[0.16em] text-positive">
                {module.status}
              </span>
            </div>
            {/* flex-1 instead of a fixed mt-8: the card is 218px tall no matter
                what, so a hardcoded top margin left ~40px of dead space above
                the title and shoved the footer off its own rule. Let the body
                absorb the slack and the footer sits where it belongs. */}
            <div className="mt-4 flex-1">
              <div className="font-mono text-2xs uppercase tracking-[0.18em] text-copper">
                {module.title}
              </div>
              <h3 className="mt-1 text-base font-semibold text-foreground">{module.instrument}</h3>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
                {module.note}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-2">
              <span className="font-mono text-2xs tracking-widest text-muted-foreground-dim">
                {t((d) => d.moduleStack.engineRegistered)}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground-dim" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
