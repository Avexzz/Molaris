type LampColor = "green" | "cyan" | "copper" | "danger" | "off";

const COLOR_MAP: Record<LampColor, { bg: string; shadow: string }> = {
  green: {
    bg: "bg-positive",
    shadow: "shadow-[0_0_6px_var(--color-positive)]",
  },
  cyan: {
    bg: "bg-cyan",
    shadow: "shadow-[0_0_6px_var(--color-cyan)]",
  },
  copper: {
    bg: "bg-copper",
    shadow: "shadow-[0_0_6px_var(--color-copper)]",
  },
  danger: {
    bg: "bg-danger",
    shadow: "shadow-[0_0_6px_var(--color-danger)]",
  },
  off: {
    bg: "bg-border",
    shadow: "",
  },
};

export function StatusLamp({
  color = "green",
  size = 4,
  pulse = false,
}: {
  color?: LampColor;
  size?: number;
  pulse?: boolean;
}) {
  const c = COLOR_MAP[color];
  return (
    <span
      className={`inline-block rounded-full ${c.bg} ${c.shadow} ${pulse ? "lamp-pulse" : ""}`}
      style={{ width: size, height: size }}
    />
  );
}
