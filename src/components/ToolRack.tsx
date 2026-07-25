import type { LucideIcon } from "lucide-react";
import { StatusLamp } from "./StatusLamp";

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
      className={`group relative flex flex-col items-start gap-2 border p-3 text-left transition-all duration-150 ${
        isPlanned
          ? "cursor-not-allowed border-border/50 bg-panel opacity-50"
          : "panel-cartridge border-border bg-panel hover:-translate-y-0.5 hover:border-copper/40 hover:bg-panel-elevated hover:shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
      }`}
    >
      {/* Module ID + status */}
      <div className="flex w-full items-center justify-between">
        <span className="font-mono text-[7px] tracking-[0.2em] text-copper/50">{moduleId}</span>
        <StatusLamp color={isPlanned ? "off" : "cyan"} size={3} />
      </div>

      {/* Icon */}
      <div
        className={`flex h-8 w-8 items-center justify-center border ${
          isPlanned ? "border-border/50 bg-panel-elevated" : "border-copper/20 bg-copper/5"
        }`}
      >
        <Icon className={`h-4 w-4 ${isPlanned ? "text-muted-foreground/40" : "text-copper"}`} />
      </div>

      {/* Name + formula */}
      <div className="w-full">
        <div
          className={`text-[11px] font-medium ${isPlanned ? "text-muted-foreground/50" : "text-foreground"}`}
        >
          {name}
        </div>
        <div className="mt-0.5 font-mono text-[9px] text-muted-foreground/40">{formula}</div>
      </div>

      {/* Bottom accent */}
      <div
        className={`absolute bottom-0 left-0 h-0.5 transition-all duration-150 ${
          isPlanned
            ? "w-0 bg-muted-foreground/20 group-hover:w-1/3"
            : "w-0 bg-copper group-hover:w-full"
        }`}
      />
    </button>
  );
}
