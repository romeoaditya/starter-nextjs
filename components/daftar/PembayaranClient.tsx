"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  ReceiptText,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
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

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];

export function PembayaranClient({
  pendaftaranList,
}: {
  pendaftaranList: PendaftaranWithPayments[];
}) {
  const router = useRouter();
  const [selectedPendaftaranId, setSelectedPendaftaranId] = useState<number>(
    pendaftaranList[0]?.id ?? 0
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [copiedRekening, setCopiedRekening] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const activePendaftaran =
    pendaftaranList.find((p) => p.id === selectedPendaftaranId) ??
    pendaftaranList[0];

  const latestPayment = activePendaftaran.pembayaran[0] ?? null;

  const BANK_ACCOUNT_NUMBER = "1320004567890";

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

  return (
    <div className="space-y-6">
      {/* Clean Header Strip (no extra outer card) */}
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
          <section className="flex flex-col justify-between rounded-2xl bg-[#1e293b] p-6 text-white shadow-sm lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-bold text-cyan-300">
                  <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                  Transfer Manual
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

            {/* Bank Info */}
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
          </section>

          {/* Right: Dashed Upload Bukti Transfer Card (7 cols) */}
          <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-7">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#1e293b]">
                    Unggah Bukti Transfer
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Cantumkan kode invoice{" "}
                    <span className="font-mono font-semibold text-slate-700">
                      {latestPayment.kode_invoice}
                    </span>{" "}
                    pada berita transfer, lalu unggah bukti pembayaran Anda.
                  </p>
                </div>
                <StatusBadge status={latestPayment.status_bayar} />
              </div>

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
                    Pendaftaran Anda kini diproses ke tahap verifikasi admin.
                  </p>
                  {latestPayment.bukti_bayar_path && (
                    <a
                      href={latestPayment.bukti_bayar_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
                    >
                      Lihat bukti transfer
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ) : (
                <>
                  {latestPayment.status_bayar === "gagal" && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Pembayaran sebelumnya ditandai gagal. Anda dapat
                          mengunggah ulang bukti atau membuat tagihan baru.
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

              {latestPayment.status_bayar !== "lunas" && (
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
              )}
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
                    <span className="capitalize">{pay.metode_pembayaran}</span>{" "}
                    &bull; Dibuat {formatTanggal(pay.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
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
    </div>
  );
}
