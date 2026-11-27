"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Printer,
  QrCode,
  ReceiptText,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah, formatTanggal } from "@/lib/spmb";

export interface PembayaranRow {
  id: number;
  pendaftaran_id: number;
  kode_invoice: string;
  jumlah_bayar: number;
  metode_pembayaran: string;
  bukti_bayar_path: string | null;
  status_bayar: string;
  waktu_bayar: string | null;
  created_at: string;
}

export interface PendaftaranWithPayments {
  id: number;
  no_pendaftaran: string;
  status_pendaftaran: string;
  jalur_seleksi: {
    nama_jalur: string;
    biaya_pendaftaran: number;
  };
  program_studi: {
    jenjang: string;
    nama_prodi: string;
  };
  pembayaran: PembayaranRow[];
}

export interface ApplicantNotaInfo {
  nama_lengkap: string;
  email: string;
  no_hp: string;
}

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const QRIS_DURATION_MS = 5 * 60 * 1000;
const BANK_ACCOUNT_NUMBER = "1320004567890";

function isFinderCell(row: number, col: number, size: number): boolean | null {
  const zones = [
    [0, 0],
    [0, size - 7],
    [size - 7, 0],
  ];
  for (const [r0, c0] of zones) {
    if (row >= r0 && row < r0 + 7 && col >= c0 && col < c0 + 7) {
      const dr = row - r0;
      const dc = col - c0;
      if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
      if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
      return false;
    }
  }
  return null;
}

function QrisMatrix({ seedText }: { seedText: string }) {
  const size = 21;
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const grid: boolean[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const finder = isFinderCell(r, c, size);
        if (finder !== null) {
          grid.push(finder);
        } else if (
          (r === 7 && (c < 8 || c >= size - 8)) ||
          (c === 7 && (r < 8 || r >= size - 8)) ||
          (r === size - 8 && c < 8) ||
          (c === size - 8 && r < 8)
        ) {
          grid.push(false);
        } else {
          hash ^= r * 31 + c * 17;
          hash = Math.imul(hash, 16777619);
          grid.push((hash >>> 0) % 2 === 0);
        }
      }
    }
    return grid;
  }, [seedText]);

  return (
    <div
      className="mx-auto grid w-fit gap-[2px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      style={{ gridTemplateColumns: "repeat(21, minmax(0, 1fr))" }}
      aria-label={`Kode QRIS untuk ${seedText}`}
    >
      {cells.map((filled, idx) => (
        <span
          key={idx}
          className={`h-2 w-2 rounded-[1px] sm:h-2.5 sm:w-2.5 ${
            filled ? "bg-[#1e293b]" : "bg-white"
          }`}
        />
      ))}
    </div>
  );
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function NotaPembayaranCard({
  pendaftaran,
  payment,
  applicantInfo,
}: {
  pendaftaran: PendaftaranWithPayments;
  payment: PembayaranRow;
  applicantInfo: ApplicantNotaInfo;
}) {
  const methodLabel =
    payment.metode_pembayaran === "qris"
      ? "Simulasi QRIS"
      : payment.metode_pembayaran === "midtrans"
        ? "Midtrans"
        : "Transfer Manual";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-[#1e293b]">
      {/* Receipt Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-slate-300 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-oxford.svg"
              alt="Logo SPMB"
              className="h-full w-auto object-contain"
            />
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight text-[#1e293b]">
              Panitia SPMB 2026
            </p>
            <p className="text-xs text-slate-500">
              Bukti / Nota Pembayaran Biaya Pendaftaran
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            LUNAS
          </span>
          <p className="mt-1 font-mono text-xs font-bold text-slate-600">
            {payment.kode_invoice}
          </p>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid gap-4 border-b border-dashed border-slate-300 py-5 text-xs sm:grid-cols-2">
        <div className="space-y-2">
          <div>
            <span className="block text-slate-400">Nomor Pendaftaran</span>
            <span className="font-mono text-sm font-bold text-cyan-700">
              {pendaftaran.no_pendaftaran}
            </span>
          </div>
          <div>
            <span className="block text-slate-400">Nama Pendaftar</span>
            <span className="text-sm font-bold text-[#1e293b]">
              {applicantInfo.nama_lengkap}
            </span>
          </div>
          <div>
            <span className="block text-slate-400">Kontak Akun</span>
            <span className="font-medium text-slate-700">
              {applicantInfo.email} &bull; {applicantInfo.no_hp}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div>
            <span className="block text-slate-400">Program Studi &amp; Jalur</span>
            <span className="text-sm font-bold text-[#1e293b]">
              {pendaftaran.program_studi.jenjang}{" "}
              {pendaftaran.program_studi.nama_prodi}
            </span>
            <span className="block text-slate-500">
              {pendaftaran.jalur_seleksi.nama_jalur}
            </span>
          </div>
          <div>
            <span className="block text-slate-400">Metode Pembayaran</span>
            <span className="font-semibold text-[#1e293b]">{methodLabel}</span>
          </div>
          <div>
            <span className="block text-slate-400">Waktu Lunas</span>
            <span className="font-semibold text-[#1e293b]">
              {payment.waktu_bayar
                ? formatTanggal(payment.waktu_bayar)
                : formatTanggal(payment.created_at)}
            </span>
          </div>
        </div>
      </div>

      {/* Total Paid */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3.5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Biaya Pendaftaran
          </p>
          <p className="text-[11px] text-slate-400">
            Simpan nota ini sebagai bukti pembayaran resmi.
          </p>
        </div>
        <p className="font-mono text-xl font-extrabold text-[#1e293b]">
          {formatRupiah(payment.jumlah_bayar)}
        </p>
      </div>
    </div>
  );
}

export function PembayaranClient({
  pendaftaranList,
  applicantInfo,
  initialNowMs,
}: {
  pendaftaranList: PendaftaranWithPayments[];
  applicantInfo: ApplicantNotaInfo;
  initialNowMs: number;
}) {
  const router = useRouter();
  const [selectedPendaftaranId, setSelectedPendaftaranId] = useState<number>(
    pendaftaranList[0]?.id ?? 0
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [copiedRekening, setCopiedRekening] = useState(false);
  const [notaModalOpen, setNotaModalOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(initialNowMs);
  const [viewTabByPaymentId, setViewTabByPaymentId] = useState<
    Record<number, "manual" | "qris">
  >({});
  const [paymentOverrideById, setPaymentOverrideById] = useState<
    Record<number, PembayaranRow>
  >({});
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const expiredTriggeredRef = useRef<number | null>(null);

  const activePendaftaran =
    pendaftaranList.find((p) => p.id === selectedPendaftaranId) ??
    pendaftaranList[0];

  const rawLatestPayment = activePendaftaran?.pembayaran[0] ?? null;
  const latestPayment = rawLatestPayment
    ? (paymentOverrideById[rawLatestPayment.id] ?? rawLatestPayment)
    : null;

  const hasPendingQrisTimer =
    latestPayment?.status_bayar === "pending" &&
    latestPayment?.metode_pembayaran === "qris";

  const activeTab: "manual" | "qris" =
    latestPayment && viewTabByPaymentId[latestPayment.id]
      ? viewTabByPaymentId[latestPayment.id]
      : latestPayment?.metode_pembayaran === "qris"
        ? "qris"
        : "manual";

  const isQrisActive =
    latestPayment?.status_bayar === "pending" && activeTab === "qris";

  const remainingSeconds = useMemo(() => {
    if (!hasPendingQrisTimer || !latestPayment) return 0;
    const expiresAt =
      new Date(latestPayment.created_at).getTime() + QRIS_DURATION_MS;
    return Math.max(0, Math.ceil((expiresAt - nowMs) / 1000));
  }, [hasPendingQrisTimer, latestPayment, nowMs]);

  useEffect(() => {
    if (!hasPendingQrisTimer || !latestPayment) return;

    const immediate = setTimeout(() => {
      setNowMs(Date.now());
    }, 0);
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      clearTimeout(immediate);
      clearInterval(timer);
    };
  }, [hasPendingQrisTimer, latestPayment]);

  useEffect(() => {
    if (
      !hasPendingQrisTimer ||
      !latestPayment ||
      remainingSeconds > 0 ||
      expiredTriggeredRef.current === latestPayment.id
    ) {
      return;
    }

    expiredTriggeredRef.current = latestPayment.id;
    void (async () => {
      try {
        const res = await fetch("/api/pembayaran/simulasi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pembayaran_id: latestPayment.id,
            action: "expire_qris",
          }),
        });
        const data = await res.json();
        if (data?.pembayaran) {
          setPaymentOverrideById((prev) => ({
            ...prev,
            [latestPayment.id]: data.pembayaran,
          }));
        }
        setFeedback({
          type: "error",
          message:
            "Waktu pembayaran QRIS (5 menit) telah habis. Silakan buat tagihan baru.",
        });
        router.refresh();
      } catch {
        // Ignore transient network errors; server will also expire on reload
      }
    })();
  }, [hasPendingQrisTimer, latestPayment, remainingSeconds, router]);

  if (pendaftaranList.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs">
        <FileText className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-bold text-[#1e293b]">
          Belum Ada Pendaftaran Aktif
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Pilih jalur seleksi dan program studi terlebih dahulu untuk membuat
          tagihan pembayaran biaya pendaftaran.
        </p>
        <div className="mt-6">
          <Link
            href="/daftar/pilih-jalur"
            className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
          >
            Pilih Jalur &amp; Prodi
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  async function handleCopyRekening() {
    try {
      await navigator.clipboard.writeText(BANK_ACCOUNT_NUMBER);
      setCopiedRekening(true);
      setTimeout(() => setCopiedRekening(false), 1800);
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts
    }
  }

  async function handleCreateInvoice() {
    setFeedback(null);
    setIsCreating(true);
    try {
      const res = await fetch("/api/pembayaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendaftaran_id: activePendaftaran.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data?.error || "Gagal membuat tagihan pembayaran.",
        });
        return;
      }
      expiredTriggeredRef.current = null;
      setNowMs(Date.now());
      setFeedback({
        type: "success",
        message: "Tagihan pembayaran berhasil dibuat.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Terjadi gangguan jaringan saat membuat tagihan.",
      });
    } finally {
      setIsCreating(false);
    }
  }

  async function handleSimulasiAction(
    action: "activate_qris" | "switch_manual" | "confirm_qris"
  ) {
    if (!latestPayment) return;
    setFeedback(null);

    if (action === "switch_manual") {
      setViewTabByPaymentId((prev) => ({
        ...prev,
        [latestPayment.id]: "manual",
      }));
      return;
    }

    if (
      action === "activate_qris" &&
      latestPayment.metode_pembayaran === "qris"
    ) {
      setViewTabByPaymentId((prev) => ({
        ...prev,
        [latestPayment.id]: "qris",
      }));
      setNowMs(Date.now());
      return;
    }

    setIsSimulating(true);
    try {
      const res = await fetch("/api/pembayaran/simulasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pembayaran_id: latestPayment.id,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.pembayaran) {
          setPaymentOverrideById((prev) => ({
            ...prev,
            [latestPayment.id]: data.pembayaran,
          }));
        }
        setFeedback({
          type: "error",
          message: data?.error || "Gagal memproses simulasi pembayaran.",
        });
        router.refresh();
        return;
      }
      if (data?.pembayaran) {
        setPaymentOverrideById((prev) => ({
          ...prev,
          [latestPayment.id]: data.pembayaran,
        }));
      }
      if (action === "activate_qris") {
        expiredTriggeredRef.current = null;
        setViewTabByPaymentId((prev) => ({
          ...prev,
          [latestPayment.id]: "qris",
        }));
      }
      setNowMs(Date.now());
      if (action === "confirm_qris") {
        setFeedback({
          type: "success",
          message:
            data?.message ||
            "Pembayaran QRIS berhasil dikonfirmasi dan status menjadi Lunas.",
        });
      }
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Terjadi gangguan jaringan saat memproses simulasi.",
      });
    } finally {
      setIsSimulating(false);
    }
  }

  async function handleUploadBukti(file: File) {
    if (!latestPayment) return;
    setFeedback(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFeedback({
        type: "error",
        message: "Format bukti transfer harus JPG, PNG, atau PDF.",
      });
      return;
    }

    if (file.size > MAX_BYTES) {
      setFeedback({
        type: "error",
        message: "Ukuran file melebihi batas maksimum 2MB.",
      });
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("pembayaran_id", String(latestPayment.id));
      formData.append("file", file);

      const res = await fetch("/api/pembayaran/bukti", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data?.error || "Gagal mengunggah bukti transfer.",
        });
        return;
      }

      if (data?.pembayaran) {
        setPaymentOverrideById((prev) => ({
          ...prev,
          [latestPayment.id]: data.pembayaran,
        }));
      }
      setViewTabByPaymentId((prev) => ({
        ...prev,
        [latestPayment.id]: "manual",
      }));
      setFeedback({
        type: "success",
        message:
          data?.message ||
          "Bukti transfer berhasil diunggah dan menunggu konfirmasi admin.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Terjadi gangguan jaringan saat mengunggah bukti transfer.",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const lunasPaymentForNota =
    latestPayment?.status_bayar === "lunas"
      ? latestPayment
      : activePendaftaran.pembayaran.find((p) => p.status_bayar === "lunas") ??
        null;

  return (
    <>
      <div className="space-y-6 print:hidden">
        {/* Clean Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Nomor Pendaftaran Aktif
            </p>
            {pendaftaranList.length > 1 ? (
              <select
                value={activePendaftaran.id}
                onChange={(e) => {
                  setFeedback(null);
                  setSelectedPendaftaranId(Number(e.target.value));
                }}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#1e293b] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              >
                {pendaftaranList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.no_pendaftaran} — {p.program_studi.jenjang}{" "}
                    {p.program_studi.nama_prodi} ({p.jalur_seleksi.nama_jalur})
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-base font-bold text-[#1e293b]">
                <span className="font-mono text-cyan-700">
                  {activePendaftaran.no_pendaftaran}
                </span>{" "}
                &mdash; {activePendaftaran.program_studi.jenjang}{" "}
                {activePendaftaran.program_studi.nama_prodi} (
                {activePendaftaran.jalur_seleksi.nama_jalur})
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">
              Status Pendaftaran:
            </span>
            <StatusBadge status={activePendaftaran.status_pendaftaran} />
          </div>
        </div>

        {!latestPayment ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs">
            <ReceiptText className="mx-auto h-10 w-10 text-cyan-600" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-[#1e293b]">
              Tagihan Pembayaran Belum Dibuat
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Biaya pendaftaran sebesar{" "}
              <strong className="text-[#1e293b]">
                {formatRupiah(activePendaftaran.jalur_seleksi.biaya_pendaftaran)}
              </strong>{" "}
              untuk {activePendaftaran.jalur_seleksi.nama_jalur}.
            </p>
            <div className="mt-6">
              <Button
                type="button"
                loading={isCreating}
                onClick={handleCreateInvoice}
              >
                Buat Tagihan Pembayaran
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Prominent Invoice Card (5 cols) */}
            {(() => {
              const showQrisCard =
                latestPayment.status_bayar === "pending"
                  ? isQrisActive
                  : latestPayment.metode_pembayaran === "qris";
              return (
            <section className="flex flex-col justify-between rounded-2xl bg-[#1e293b] p-6 text-white shadow-sm lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-bold text-cyan-300">
                    {showQrisCard ? (
                      <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {showQrisCard
                      ? "Simulasi QRIS"
                      : "Transfer Manual"}
                  </span>
                  <StatusBadge status={latestPayment.status_bayar} />
                </div>

                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Kode Invoice
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-extrabold tracking-tight text-white">
                    {latestPayment.kode_invoice}
                  </p>
                </div>

                <div className="mt-6 rounded-2xl border border-slate-700/80 bg-slate-800/60 p-4">
                  <p className="text-xs text-slate-400">Total Tagihan</p>
                  <p className="mt-1 text-3xl font-extrabold tracking-tight text-cyan-300">
                    {formatRupiah(latestPayment.jumlah_bayar)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Dibuat pada {formatTanggal(latestPayment.created_at)}
                  </p>
                </div>
              </div>

              {/* Payment Method Detail Box */}
              {showQrisCard ? (
                <div className="mt-6 rounded-2xl border border-slate-700/80 bg-slate-900/50 p-4 text-xs">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <QrCode className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                    <span>Simulasi E-Payment QRIS</span>
                  </div>
                  <p className="mt-2 leading-relaxed text-slate-300">
                    Selesaikan pembayaran QRIS dalam waktu{" "}
                    <strong className="text-cyan-300">5 menit</strong>. Status
                    pembayaran otomatis berubah menjadi{" "}
                    <strong className="text-emerald-300">Lunas</strong> setelah
                    konfirmasi berhasil.
                  </p>
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-slate-700/80 bg-slate-900/50 p-4 text-xs">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Building2 className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                    <span>Rekening Tujuan Transfer</span>
                  </div>
                  <dl className="mt-3 space-y-1.5 text-slate-300">
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-400">Bank</dt>
                      <dd className="font-semibold text-white">Bank Mandiri</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-400">No. Rekening</dt>
                      <dd className="flex items-center gap-2 font-mono font-bold text-cyan-300">
                        <span>{BANK_ACCOUNT_NUMBER}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopyRekening()}
                          aria-label="Salin nomor rekening"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-700 bg-slate-800 text-slate-300 transition hover:border-cyan-400 hover:text-cyan-300 cursor-pointer"
                        >
                          {copiedRekening ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-400">Atas Nama</dt>
                      <dd className="font-semibold text-white">
                        Panitia SPMB 2026
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </section>
              );
            })()}

            {/* Right: Method Tabs + Action Area (7 cols) */}
            <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#1e293b]">
                      {latestPayment.status_bayar === "lunas"
                        ? "Pembayaran Selesai"
                        : isQrisActive
                          ? "Simulasi Pembayaran QRIS"
                          : "Unggah Bukti Transfer"}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {latestPayment.status_bayar === "lunas"
                        ? "Tagihan Anda sudah lunas dan siap dicetak sebagai nota resmi."
                        : isQrisActive
                          ? "Pindai kode QR di bawah ini atau klik tombol simulasi sebelum waktu 5 menit berakhir."
                          : `Cantumkan kode invoice ${latestPayment.kode_invoice} pada berita transfer, lalu unggah bukti pembayaran Anda.`}
                    </p>
                  </div>
                  <StatusBadge status={latestPayment.status_bayar} />
                </div>

                {/* Method Switcher (when pending and no manual receipt uploaded yet) */}
                {latestPayment.status_bayar === "pending" && (
                  <div className="mt-4 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      disabled={isSimulating}
                      onClick={() => void handleSimulasiAction("switch_manual")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        !isQrisActive
                          ? "bg-[#1e293b] text-white shadow-2xs"
                          : "text-slate-600 hover:text-[#1e293b]"
                      }`}
                    >
                      <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                      Transfer Manual
                    </button>
                    <button
                      type="button"
                      disabled={isSimulating || Boolean(latestPayment.bukti_bayar_path)}
                      title={
                        latestPayment.bukti_bayar_path
                          ? "Bukti transfer manual sudah diunggah"
                          : "Bayar instan dengan simulasi QRIS 5 menit"
                      }
                      onClick={() => void handleSimulasiAction("activate_qris")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                        latestPayment.bukti_bayar_path
                          ? "cursor-not-allowed text-slate-400"
                          : isQrisActive
                            ? "cursor-pointer bg-[#1e293b] text-white shadow-2xs"
                            : "cursor-pointer text-slate-600 hover:text-[#1e293b]"
                      }`}
                    >
                      <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                      Simulasi QRIS (5 Menit)
                    </button>
                  </div>
                )}

                {latestPayment.status_bayar === "lunas" ? (
                  <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                    <CheckCircle2
                      className="mx-auto h-10 w-10 text-emerald-600"
                      aria-hidden="true"
                    />
                    <h3 className="mt-3 text-base font-bold text-emerald-900">
                      Pembayaran Telah Dikonfirmasi Lunas
                    </h3>
                    <p className="mt-1 text-xs text-emerald-700">
                      {latestPayment.waktu_bayar
                        ? `Dikonfirmasi pada ${formatTanggal(latestPayment.waktu_bayar)}.`
                        : "Pembayaran telah diverifikasi."}{" "}
                      Silakan cetak nota pembayaran sebagai bukti resmi.
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setNotaModalOpen(true)}
                      >
                        <Printer className="h-4 w-4" aria-hidden="true" />
                        Lihat &amp; Cetak Nota
                      </Button>

                      {latestPayment.bukti_bayar_path && (
                        <a
                          href={latestPayment.bukti_bayar_path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100/60"
                        >
                          Lihat bukti transfer
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                ) : isQrisActive ? (
                  <div className="mt-5 space-y-4">
                    {/* Countdown Banner */}
                    <div
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                        remainingSeconds <= 60
                          ? "border-rose-200 bg-rose-50 text-rose-800"
                          : "border-cyan-200 bg-cyan-50/70 text-[#1e293b]"
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <Clock className="h-4 w-4" aria-hidden="true" />
                        <span>Batas Waktu Pembayaran QRIS</span>
                      </div>
                      <span
                        className={`rounded-lg px-3 py-1 font-mono text-sm font-extrabold ${
                          remainingSeconds <= 60
                            ? "bg-rose-600 text-white"
                            : "bg-[#1e293b] text-cyan-300"
                        }`}
                      >
                        {formatCountdown(remainingSeconds)}
                      </span>
                    </div>

                    {/* QRIS Card */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 text-center">
                      <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                        QRIS SPMB 2026 &bull; {latestPayment.kode_invoice}
                      </p>
                      <div className="mt-3">
                        <QrisMatrix
                          seedText={`${latestPayment.kode_invoice}:${latestPayment.jumlah_bayar}`}
                        />
                      </div>
                      <p className="mt-3 text-sm font-extrabold text-[#1e293b]">
                        Nominal: {formatRupiah(latestPayment.jumlah_bayar)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Klik tombol di bawah untuk menyimulasikan pembayaran QRIS
                        berhasil.
                      </p>

                      <div className="mt-4 flex justify-center">
                        <Button
                          type="button"
                          size="md"
                          loading={isSimulating}
                          disabled={remainingSeconds <= 0}
                          onClick={() => void handleSimulasiAction("confirm_qris")}
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Simulasi Konfirmasi Bayar
                        </Button>
                      </div>
                    </div>

                    {feedback && (
                      <div
                        className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs ${
                          feedback.type === "error"
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {feedback.type === "error" ? (
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>{feedback.message}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {latestPayment.status_bayar === "gagal" && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            Pembayaran sebelumnya ditandai gagal / kedaluwarsa.
                            Anda dapat membuat tagihan baru atau mengunggah ulang
                            bukti transfer.
                          </span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          loading={isCreating}
                          onClick={handleCreateInvoice}
                        >
                          Buat Tagihan Baru
                        </Button>
                      </div>
                    )}

                    {/* Dashed Dropzone */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) void handleUploadBukti(file);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-10 text-center transition ${
                        dragActive
                          ? "border-cyan-500 bg-cyan-50/70"
                          : "border-slate-300 bg-slate-50/70 hover:border-cyan-400 hover:bg-cyan-50/30"
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleUploadBukti(file);
                        }}
                      />
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-cyan-600 shadow-2xs">
                        <UploadCloud className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-700">
                        {latestPayment.bukti_bayar_path
                          ? "Klik atau seret file untuk mengganti bukti transfer"
                          : "Klik atau seret bukti transfer ke area ini"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Format JPG, PNG, atau PDF &bull; Maksimum 2MB
                      </p>
                    </div>

                    {feedback && (
                      <div
                        className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-xs ${
                          feedback.type === "error"
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {feedback.type === "error" ? (
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>{feedback.message}</span>
                      </div>
                    )}

                    {latestPayment.bukti_bayar_path && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-800">
                        <span>
                          Bukti transfer sudah diterima. Status tetap{" "}
                          <strong>Menunggu Konfirmasi</strong> sampai diperiksa
                          admin.
                        </span>
                        <a
                          href={latestPayment.bukti_bayar_path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-cyan-700 hover:underline"
                        >
                          Lihat bukti
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <Link
                  href="/daftar/status"
                  className="text-xs font-semibold text-cyan-700 hover:underline"
                >
                  Pantau Status Pendaftaran &rarr;
                </Link>

                {latestPayment.status_bayar === "lunas" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => window.print()}
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    Cetak Nota
                  </Button>
                ) : !isQrisActive ? (
                  <Button
                    type="button"
                    size="sm"
                    loading={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {latestPayment.bukti_bayar_path
                      ? "Unggah Ulang Bukti"
                      : "Pilih & Unggah Bukti"}
                  </Button>
                ) : null}
              </div>
            </section>
          </div>
        )}

        {/* Riwayat Tagihan */}
        {activePendaftaran.pembayaran.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="mb-4 text-base font-bold text-[#1e293b]">
              Riwayat Pembayaran
            </h2>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {activePendaftaran.pembayaran.map((pay) => (
                <div
                  key={pay.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 text-sm"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-[#1e293b]">
                      {pay.kode_invoice}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatRupiah(pay.jumlah_bayar)} &bull; Metode{" "}
                      <span className="uppercase">{pay.metode_pembayaran}</span>{" "}
                      &bull; Dibuat {formatTanggal(pay.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {pay.status_bayar === "lunas" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setNotaModalOpen(true)}
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        Nota
                      </Button>
                    )}
                    {pay.bukti_bayar_path && (
                      <a
                        href={pay.bukti_bayar_path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
                      >
                        Bukti
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    <StatusBadge status={pay.status_bayar} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Preview Modal Nota */}
        {lunasPaymentForNota && (
          <ModalDialog
            open={notaModalOpen}
            onClose={() => setNotaModalOpen(false)}
            title="Nota Pembayaran Resmi"
            subtitle="Anda dapat langsung mencetak atau menyimpannya sebagai PDF."
          >
            <div className="space-y-4">
              <NotaPembayaranCard
                pendaftaran={activePendaftaran}
                payment={lunasPaymentForNota}
                applicantInfo={applicantInfo}
              />
              <div className="flex justify-end gap-2.5">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setNotaModalOpen(false)}
                >
                  Tutup
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => window.print()}
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print / Simpan PDF
                </Button>
              </div>
            </div>
          </ModalDialog>
        )}
      </div>

      {/* Dedicated Print-Only Receipt View */}
      {lunasPaymentForNota && (
        <div className="hidden print:block print:p-6">
          <NotaPembayaranCard
            pendaftaran={activePendaftaran}
            payment={lunasPaymentForNota}
            applicantInfo={applicantInfo}
          />
        </div>
      )}
    </>
  );
}
