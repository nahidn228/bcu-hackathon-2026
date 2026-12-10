import type { TrafficLight } from "@/lib/medication/schedule";

const STATUS_STYLES: Record<
  TrafficLight,
  { bg: string; text: string; border: string; dot: string; label: string }
> = {
  green: {
    bg: "bg-[#DCFCE7]",
    text: "text-[#166534]",
    border: "border-[#86EFAC]",
    dot: "bg-[#16A34A]",
    label: "Normal",
  },
  amber: {
    bg: "bg-[#FEF3C7]",
    text: "text-[#92400E]",
    border: "border-[#FCD34D]",
    dot: "bg-[#D97706]",
    label: "Attention",
  },
  red: {
    bg: "bg-[#FEE2E2]",
    text: "text-[#991B1B]",
    border: "border-[#FCA5A5]",
    dot: "bg-[#DC2626]",
    label: "Urgent",
  },
};

export function StatusBadge({
  status,
  label,
}: {
  status: TrafficLight;
  label?: string;
}) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.bg} ${style.text} ${style.border}`}
    >
      <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
      <span>{label ?? style.label}</span>
    </span>
  );
}
