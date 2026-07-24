import { Command, HardDrive, Info, Settings2 } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function WorkspaceMenu({ collapsed }: { collapsed: boolean }) {
  const navigate = useNavigate();

  const openCommands = () => {
    window.dispatchEvent(new Event("molaris:open-command-palette"));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={`group flex w-full items-center border border-border bg-panel-inner text-left transition-colors hover:border-copper/60 hover:bg-panel-elevated ${
            collapsed ? "justify-center p-1.5" : "gap-2.5 p-2"
          }`}
          aria-label="Open local workspace menu"
        >
          <MolarisSigil />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-[9px] tracking-[0.16em] text-foreground">
                  LOCAL ARCHIVE
                </span>
                <span className="block truncate text-[9px] text-muted-foreground">
                  device-only workspace
                </span>
              </span>
              <span className="font-mono text-[9px] text-copper transition-transform group-data-[state=open]:rotate-90">
                ›
              </span>
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-64">
        <DropdownMenuLabel>Workspace / Molaris 0.1.0</DropdownMenuLabel>
        <div className="mx-2 mb-1 flex items-center gap-2 border border-border bg-panel-inner px-2 py-2">
          <HardDrive className="h-3.5 w-3.5 text-positive" />
          <div>
            <div className="font-mono text-[9px] tracking-wider text-foreground">LOCAL MODE</div>
            <div className="text-[9px] text-muted-foreground">No account. No cloud sync.</div>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate({ to: "/settings" })}>
          <Settings2 className="h-3.5 w-3.5 text-copper" />
          Appearance
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={openCommands}>
          <Command className="h-3.5 w-3.5 text-cyan" />
          Command palette
          <kbd className="ml-auto font-mono text-[8px] text-muted-foreground/60">CTRL K</kbd>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate({ to: "/" })}>
          <Info className="h-3.5 w-3.5" />
          About this build
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MolarisSigil() {
  return (
    <span className="relative grid h-8 w-8 shrink-0 place-items-center border border-copper/50 bg-background">
      <span className="absolute inset-[5px] rotate-45 border border-copper/70" />
      <span className="h-1.5 w-1.5 bg-cyan shadow-[0_0_8px_rgba(84,214,230,0.35)]" />
    </span>
  );
}
