const TONES = {
  green: "bg-emerald-100 text-emerald-800",
  yellow: "bg-amber-100 text-amber-800",
  blue: "bg-sky-100 text-sky-800",
  purple: "bg-indigo-100 text-indigo-800",
  red: "bg-rose-100 text-rose-800",
  gray: "bg-muted text-muted-foreground",
};

export default function StatusBadge({ label, tone = "gray", className = "" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${TONES[tone] || TONES.gray} ${className}`}
    >
      {label}
    </span>
  );
}