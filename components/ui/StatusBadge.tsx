type BadgeTone = "green" | "amber" | "red" | "slate";

const STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  // Verifikasi & Berkas (Rubrik + kompatibilitas lowercase)
  menunggu: { label: "Menunggu", tone: "amber" },
  valid: { label: "Valid", tone: "green" },
  terverifikasi: { label: "Terverifikasi", tone: "green" },
  ditolak: { label: "Ditolak", tone: "red" },

  // Pembayaran
  pending: { label: "Pending", tone: "amber" },
  sukses: { label: "Sukses", tone: "green" },
  gagal: { label: "Gagal", tone: "red" },

  // Umum / Master
  aktif: { label: "Aktif", tone: "green" },
  nonaktif: { label: "Nonaktif", tone: "slate" },
  wajib: { label: "Wajib", tone: "amber" },
  opsional: { label: "Opsional", tone: "slate" },
};

const TONE_CLASSES: Record<BadgeTone, string> = {
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
  red: "border-rose-200 bg-rose-50 text-rose-700",
  slate: "border-slate-200 bg-slate-100 text-slate-600",
};

interface StatusBadgeProps {
  status: string;
  labelOverride?: string;
  className?: string;
}

export function StatusBadge({
  status,
  labelOverride,
  className = "",
}: StatusBadgeProps) {
  const normalized = status.trim().toLowerCase();
  const meta = STATUS_META[normalized] ?? {
    label: status.replaceAll("_", " "),
    tone: "slate" as BadgeTone,
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${TONE_CLASSES[meta.tone]} ${className}`}
    >
      {labelOverride ?? meta.label}
    </span>
  );
}
