type BadgeTone = "green" | "amber" | "red" | "slate";

const STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  // status_pendaftaran
  draft: { label: "Draft", tone: "slate" },
  menunggu_pembayaran: { label: "Menunggu Pembayaran", tone: "amber" },
  menunggu_verifikasi: { label: "Menunggu Verifikasi", tone: "amber" },
  terverifikasi: { label: "Terverifikasi", tone: "green" },
  ditolak: { label: "Ditolak", tone: "red" },
  selesai_seleksi: { label: "Selesai Seleksi", tone: "green" },

  // status_kelulusan
  belum_diumumkan: { label: "Belum Diumumkan", tone: "slate" },
  lulus: { label: "Lulus", tone: "green" },
  tidak_lulus: { label: "Tidak Lulus", tone: "red" },

  // status_validasi (berkas)
  menunggu: { label: "Menunggu Validasi", tone: "amber" },
  valid: { label: "Valid", tone: "green" },

  // status_bayar
  pending: { label: "Menunggu Konfirmasi", tone: "amber" },
  lunas: { label: "Lunas", tone: "green" },
  gagal: { label: "Gagal", tone: "red" },
  kedaluwarsa: { label: "Kedaluwarsa", tone: "slate" },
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
  const meta = STATUS_META[status] ?? {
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
