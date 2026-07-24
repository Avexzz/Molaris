import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type ToolStatus = "active" | "planned";

export function ToolRack({
  tools,
}: {
  tools: Array<{
    name: string;
    formula: string;
    icon: LucideIcon;
    status: ToolStatus;
    onClick?: () => void;
  }>;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      {tools.map((tool, i) => (
        <ToolSlot key={tool.name} {...tool} index={i} />
      ))}
    </div>
  );
}

function ToolSlot({
  name,
  formula,
  icon: Icon,
  status,
  onClick,
  index,
}: {
  name: string;
  formula: string;
  icon: LucideIcon;
  status: ToolStatus;
  onClick?: () => void;
  index: number;
}) {
  const isPlanned = status === "planned";
  const moduleId = `T-${String(index + 1).padStart(2, "0")}`;

  return (
    <button
      type="button"
      disabled={isPlanned}
      onClick={onClick}
      className={`group relative flex flex-col items-start gap-2 border p-3 text-left transition-colors duration-150 ${
        isPlanned
          ? "cursor-not-allowed border-border bg-panel opacity-60"
          : "border-copper/30 bg-panel hover:border-copper/60 hover:bg-panel-elevated"
      }`}
    >
      <div className="flex w-full items-center justify-between">
        <span className="font-mono text-[8px] tracking-[0.2em] text-copper/60">{moduleId}</span>
        {isPlanned && (
          <span className="font-mono text-[8px] tracking-[0.15em] uppercase text-highlight">
            PLANNED
          </span>
        )}
      </div>

      <div
        className={`flex h-9 w-9 items-center justify-center border ${
          isPlanned ? "border-border bg-panel-elevated" : "border-copper/30 bg-copper/8"
        }`}
      >
        <Icon className={`h-4 w-4 ${isPlanned ? "text-muted-foreground" : "text-copper"}`} />
      </div>

      <div className="w-full">
        <div className="text-xs font-medium text-foreground">{name}</div>
        <div className="mt-0.5 font-mono text-[10px] text-muted-foreground/70">{formula}</div>
      </div>

      <div
        className={`absolute bottom-0 left-0 h-0.5 transition-all duration-150 ${
          isPlanned
            ? "w-0 bg-muted-foreground/30 group-hover:w-1/3"
            : "w-0 bg-copper group-hover:w-full"
        }`}
      />
    </button>
  );
}
