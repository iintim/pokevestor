import { formatPct } from "@/lib/format";

export function PctChange({
  value,
  label,
}: {
  value: number | null | undefined;
  label?: string;
}) {
  const missing = value == null || Number.isNaN(value);
  const tone = missing
    ? "pct-change pct-change--blank"
    : value > 0
      ? "pct-change pct-change--up"
      : value < 0
        ? "pct-change pct-change--down"
        : "pct-change";
  return (
    <span className={tone}>
      {label ? <span className="pct-change__label">{label}</span> : null}
      {missing ? "-" : formatPct(value)}
    </span>
  );
}
