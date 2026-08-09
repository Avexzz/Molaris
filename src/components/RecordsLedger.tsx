import { useState } from "react";
import { Check, Copy, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { ArcanePanel } from "@/components/ArcanePanel";
import { PixelStepIcon } from "@/components/pixel/PixelGlassware";
import {
  type BenchRecord,
  fromJson,
  isImportError,
  listRecords,
  removeRecord,
  storeRecord,
  toJson,
  toMarkdown,
  useRecords,
  verifyRecord,
} from "@/lib/bench-record";
import { formatWithUncertainty } from "@/lib/chemistry/uncertainty";
import { useTranslation } from "@/lib/i18n";

/* ------------------------------------------------------------------ helpers */

const INPUT =
  "density-control w-full border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none";

const PRIMARY =
  "density-control border border-copper/40 bg-copper/10 px-4 text-xs text-copper hover:bg-copper/20 disabled:cursor-not-allowed disabled:opacity-40";

const GHOST =
  "density-control border border-border px-3 text-xs text-muted-foreground hover:border-cyan/40 hover:text-cyan disabled:opacity-40";

/** The digest is 64 hex characters; the head is enough to read at a glance. */
function shortHash(hash: string): string {
  return `${hash.slice(0, 8)}…${hash.slice(-4)}`;
}

function timestamp(epoch: number): string {
  return new Date(epoch).toISOString().replace("T", " ").slice(0, 19);
}

/** Verification is async, so each card tracks its own state. */
type SealState = "unknown" | "checking" | "intact" | "broken";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/* --------------------------------------------------------------------- card */

function RecordCard({ record }: { record: BenchRecord }) {
  const { t } = useTranslation();
  const [seal, setSeal] = useState<SealState>("unknown");
  const [copied, setCopied] = useState<"md" | "json" | null>(null);
  const p = record.payload;

  async function handleVerify() {
    setSeal("checking");
    const ok = await verifyRecord(record);
    setSeal(ok ? "intact" : "broken");
  }

  async function handleCopy(format: "md" | "json") {
    const text = format === "md" ? toMarkdown(record) : toJson(record);
    if (await copyText(text)) {
      setCopied(format);
      window.setTimeout(() => setCopied(null), 1600);
    }
  }

  function handleDelete() {
    if (window.confirm(t((d) => d.records.deleteConfirm(p.title)))) removeRecord(record.id);
  }

  return (
    <li className="space-y-3 border border-border bg-panel-inner/40 p-3">
      <div className="flex items-start gap-3">
        <PixelStepIcon
          action={p.result.steps[0]?.action ?? "dissolve"}
          size={20}
          className="mt-0.5 shrink-0 text-muted-foreground/60"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-foreground">{p.title}</p>
          <p className="font-mono text-[10px] text-muted-foreground/60 tabular-nums">
            {timestamp(p.sealedAt)} · v{p.appVersion} · {t((d) => d.records.schema)}{" "}
            {p.schemaVersion}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          aria-label={t((d) => d.common.delete)}
          className="grid h-6 w-6 shrink-0 place-items-center border border-border text-muted-foreground transition-colors hover:border-danger hover:text-danger"
        >
          <Trash2 size={11} aria-hidden="true" />
        </button>
      </div>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[10px]">
        <div className="flex gap-1.5">
          <dt className="text-muted-foreground/60">{t((d) => d.records.route)}</dt>
          <dd className="text-cyan">{t((x) => x.prep.recipe.routes[p.result.route])}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-muted-foreground/60">{t((d) => d.records.achieved)}</dt>
          <dd className="text-foreground/80 tabular-nums">
            {formatWithUncertainty(
              p.result.uncertainty.value,
              p.result.uncertainty.combinedAbsolute,
              "mol/L",
            )}
          </dd>
        </div>
        {p.consumed && (
          <div className="col-span-2 flex gap-1.5">
            <dt className="text-muted-foreground/60">{t((d) => d.records.consumed)}</dt>
            <dd className="truncate text-foreground/80 tabular-nums">
              {p.consumed.amount} {p.consumed.unit} · {p.consumed.name} · {p.consumed.lot}
            </dd>
          </div>
        )}
        <div className="col-span-2 flex gap-1.5">
          <dt className="text-muted-foreground/60">{t((d) => d.records.seal)}</dt>
          <dd className="truncate text-copper" title={record.hash}>
            {shortHash(record.hash)}
          </dd>
        </div>
      </dl>

      {p.notes.trim() && (
        <p className="border-l border-border/60 pl-2 text-[11px] leading-relaxed text-muted-foreground">
          {p.notes}
        </p>
      )}

      {seal === "broken" && (
        <div className="flex gap-2 border border-danger/40 bg-danger/8 px-3 py-2 text-danger">
          <ShieldAlert size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-mono text-[10px] tracking-wider uppercase">
              {t((d) => d.records.broken)}
            </p>
            <p className="text-xs leading-relaxed text-foreground/80">
              {t((d) => d.records.brokenBody)}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {seal === "intact" ? (
          <span className="flex items-center gap-1.5 border border-cyan/40 bg-cyan/5 px-2 py-1 font-mono text-[10px] tracking-wider text-cyan uppercase">
            <ShieldCheck size={11} aria-hidden="true" />
            {t((d) => d.records.intact)}
          </span>
        ) : (
          <button
            type="button"
            className={GHOST}
            onClick={handleVerify}
            disabled={seal === "checking"}
          >
            {seal === "checking" ? t((d) => d.records.verifying) : t((d) => d.records.verify)}
          </button>
        )}
        <button type="button" className={GHOST} onClick={() => handleCopy("md")}>
          {copied === "md" ? t((d) => d.records.copied) : t((d) => d.records.exportMarkdown)}
        </button>
        <button type="button" className={GHOST} onClick={() => handleCopy("json")}>
          {copied === "json" ? t((d) => d.records.copied) : t((d) => d.records.exportJson)}
        </button>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------- import */

/**
 * Paste back an exported record. The digest is not recomputed on import — the
 * card's verify button is what says whether the payload still matches it.
 */
function ImportBox() {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  function handleImport() {
    const parsed = fromJson(text);
    if (isImportError(parsed)) {
      setDone(null);
      setError(t((d) => d.records.errors[parsed.code]));
      return;
    }
    const already = listRecords().some((r) => r.hash === parsed.hash);
    storeRecord(parsed);
    setError(null);
    setText("");
    setDone(already ? t((d) => d.records.duplicate) : t((d) => d.records.imported));
  }

  return (
    <div className="space-y-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t((d) => d.records.importPlaceholder)}
        rows={3}
        className={`${INPUT} resize-y py-2 text-xs`}
      />
      <div className="flex items-center gap-2">
        <button type="button" className={PRIMARY} onClick={handleImport} disabled={!text.trim()}>
          {t((d) => d.records.importConfirm)}
        </button>
        {done && (
          <span className="flex items-center gap-1 font-mono text-[10px] text-cyan">
            <Check size={11} aria-hidden="true" />
            {done}
          </span>
        )}
        {error && <span className="font-mono text-[10px] text-danger">{error}</span>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- ledger */

/**
 * The sealed history. Records are immutable here — the only writes are filing
 * an import and discarding a record entirely.
 */
export function RecordsLedger() {
  const { t } = useTranslation();
  const [{ list }] = useRecords();
  const [importing, setImporting] = useState(false);

  return (
    <ArcanePanel
      title={t((d) => d.records.pageTitle)}
      hint={t((d) => d.records.countLabel(list.length))}
      variant="ledger"
      serial="RC-001"
      actions={
        <button type="button" className={GHOST} onClick={() => setImporting((v) => !v)}>
          {importing ? t((d) => d.common.close) : t((d) => d.records.importRecord)}
        </button>
      }
    >
      <div className="space-y-3">
        {importing && <ImportBox />}

        {list.length === 0 ? (
          <div className="grid min-h-[160px] place-items-center border border-dashed border-border bg-panel-inner/50 text-center">
            <div className="space-y-1 px-6">
              <p className="font-mono text-xs text-muted-foreground">{t((d) => d.records.empty)}</p>
              <p className="text-[11px] text-muted-foreground/60">
                {t((d) => d.records.emptyHint)}
              </p>
            </div>
          </div>
        ) : (
          <ul className="space-y-2">
            {list.map((record) => (
              <RecordCard key={record.id} record={record} />
            ))}
          </ul>
        )}
      </div>
    </ArcanePanel>
  );
}
