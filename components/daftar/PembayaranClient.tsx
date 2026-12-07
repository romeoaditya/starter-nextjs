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
  CreditCard,
  FileCheck2,
  Printer,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  BIAYA_PER_JURUSAN,
  PAYMENT_TIMEOUT_MS,
  formatRupiah,
  formatTanggal,
} from "@/lib/spmb";

export interface CheckoutPendaftaranData {
  id: number;
  no_pendaftaran: string;
  status_verifikasi: string;
  status_pembayaran: string;
  total_bayar: number;
  metode_bayar: string | null;
  payment_started_at: string | null;
  waktu_bayar: string | null;
  catatan_admin: string | null;
  user: {
    nama: string;
    email: string;
    asal_sekolah: string | null;
    no_hp: string | null;
  };
  detail_pendaftaran: {
    id: number;
    pilihan_ke: number;
    jurusan: {
      id: number;
      kode_jurusan: string;
      nama_jurusan: string;
    };
  }[];
  berkas_pendaftaran: {
    id: number;
    status_validasi: string;
    catatan: string | null;
    persyaratan: {
      id: number;
      nama: string;
      wajib: boolean;
    };
  }[];
}

const BANK_VA_PREFIX = "88012026";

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

    const list: boolean[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const finder = isFinderCell(r, c, size);
        if (finder !== null) {
          list.push(finder);
        } else {
          hash ^= (r * 31 + c * 17) & 0xff;
          hash = Math.imul(hash, 16777619);
          list.push((hash & 1) === 1);
        }
      }
    }
    return list;
  }, [seedText]);

  return (
    <div
      className="mx-auto grid w-44 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs"
      style={{ gridTemplateColumns: "repeat(21, minmax(0, 1fr))" }}
      aria-label="Simulasi QRIS Pembayaran SPMB"
    >
      {cells.map((filled, idx) => (
        <span
          key={idx}
          className={`aspect-square ${filled ? "bg-[#1e293b]" : "bg-white"}`}
        />
      ))}
    </div>
  );
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function PembayaranClient({
  initialPendaftaran,
  requiredCount,
  initialNowMs,
}: {
  initialPendaftaran: CheckoutPendaftaranData;
  requiredCount: number;
  initialNowMs: number;
}) {
  const router = useRouter();
  const [pendaftaran, setPendaftaran] =
    useState<CheckoutPendaftaranData>(initialPendaftaran);
  const [selectedMethod, setSelectedMethod] = useState<"qris" | "va">(
    initialPendaftaran.metode_bayar === "va" ? "va" : "qris"
  );
  const [nowMs, setNowMs] = useState(initialNowMs);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [copiedVa, setCopiedVa] = useState(false);
  const expiredSentRef = useRef(false);

  const isVerified = pendaftaran.status_verifikasi === "Terverifikasi";
  const isPaid = pendaftaran.status_pembayaran === "Sukses";
  const isFailed = pendaftaran.status_pembayaran === "Gagal";
  const isSessionActive =
    pendaftaran.status_pembayaran === "Pending" &&
    Boolean(pendaftaran.payment_started_at);

  const deadlineMs = useMemo(() => {
    if (!pendaftaran.payment_started_at) return 0;
    return (
      new Date(pendaftaran.payment_started_at).getTime() + PAYMENT_TIMEOUT_MS
    );
  }, [pendaftaran.payment_started_at]);

  const remainingMs = isSessionActive ? Math.max(0, deadlineMs - nowMs) : 0;

  useEffect(() => {
    if (!isSessionActive) return;
    expiredSentRef.current = false;
    const timer = setInterval(() => {
      setNowMs((prev) => prev + 1000);
    }, 1000);
    return () => clearInterval(timer);
  }, [isSessionActive, pendaftaran.payment_started_at]);

  // Otomatis tandai Gagal di server begitu waktu 10 menit habis
  useEffect(() => {
    if (!isSessionActive || remainingMs > 0 || expiredSentRef.current) return;
    expiredSentRef.current = true;

    async function expireOnServer() {
      try {
        const res = await fetch("/api/pembayaran", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pendaftaran_id: pendaftaran.id,
            action: "expire",
          }),
        });
        const data = await res.json();
        if (res.ok && data.pendaftaran) {
          setPendaftaran((prev) => ({
            ...prev,
            status_pembayaran: data.pendaftaran.status_pembayaran,
          }));
          setErrorMsg(
            data.message ||
              "Batas waktu 10 menit telah habis. Status pembayaran menjadi Gagal."
          );
          router.refresh();
        }
      } catch {
        // biarkan user klik coba bayar ulang
      }
    }

    expireOnServer();
  }, [isSessionActive, remainingMs, pendaftaran.id, router]);

  async function callPaymentAction(action: "start" | "confirm" | "expire") {
    setLoadingAction(action);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch("/api/pembayaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pendaftaran_id: pendaftaran.id,
          action,
          metode_bayar: selectedMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Gagal memproses pembayaran.");
        setLoadingAction(null);
        return;
      }

      if (data.pendaftaran) {
        setPendaftaran((prev) => ({
          ...prev,
          status_pembayaran: data.pendaftaran.status_pembayaran,
          metode_bayar: data.pendaftaran.metode_bayar,
          payment_started_at: data.pendaftaran.payment_started_at,
          waktu_bayar: data.pendaftaran.waktu_bayar,
        }));
      }

      if (data.serverNowMs) {
        setNowMs(data.serverNowMs);
      }

      if (action === "confirm") {
        setSuccessMsg(
          data.message || "Pembayaran berhasil dikonfirmasi. Kartu Peserta siap dicetak."
        );
      } else if (action === "start") {
        setSuccessMsg(
          "Sesi E-Payment dimulai. Selesaikan konfirmasi dalam 10 menit."
        );
      } else {
        setErrorMsg(data.message || "Waktu pembayaran habis (Gagal).");
      }

      router.refresh();
    } catch {
      setErrorMsg("Kesalahan jaringan saat menghubungi layanan pembayaran.");
    } finally {
      setLoadingAction(null);
    }
  }

  const vaNumber = `${BANK_VA_PREFIX}${String(pendaftaran.id).padStart(4, "0")}`;
  const jurusanCount = pendaftaran.detail_pendaftaran.length;

  return (
    <div className="space-y-6">
      {/* Status Verifikasi Guard Banner */}
      {!isVerified && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold text-amber-900">
                Pembayaran Terkunci Sebelum Berkas Terverifikasi
              </p>
              <p className="mt-0.5 text-xs text-amber-800">
                Status verifikasi berkas Anda saat ini adalah{" "}
                <span className="font-bold">{pendaftaran.status_verifikasi}</span>.
                Tombol Bayar akan aktif otomatis setelah seluruh berkas wajib
                disetujui admin.
              </p>
            </div>
          </div>
          <Link
            href="/daftar/berkas"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            Cek Berkas Saya
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Ringkasan Checkout */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <span className="font-mono text-xs font-bold text-cyan-700">
                {pendaftaran.no_pendaftaran}
              </span>
              <h2 className="mt-0.5 text-lg font-bold text-[#1e293b]">
                Ringkasan Checkout Pendaftaran
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={pendaftaran.status_verifikasi} />
              <StatusBadge status={pendaftaran.status_pembayaran} />
            </div>
          </div>

          {/* Data Pendaftar & Jurusan */}
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Nama Calon Murid</dt>
              <dd className="font-semibold text-[#1e293b]">
                {pendaftaran.user.nama}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Asal Sekolah</dt>
              <dd className="font-medium text-slate-700">
                {pendaftaran.user.asal_sekolah || "-"}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Kompetensi Keahlian Dipilih ({jurusanCount} Jurusan)
            </h3>
            <div className="mt-2.5 space-y-2">
              {pendaftaran.detail_pendaftaran.map((detail) => (
                <div
                  key={detail.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                >
                  <div>
                    <span className="mr-2 rounded bg-[#1e293b] px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-300">
                      Pilihan {detail.pilihan_ke}
                    </span>
                    <span className="font-semibold text-[#1e293b]">
                      {detail.jurusan.nama_jurusan}
                    </span>
                  </div>
                  <span className="font-semibold text-slate-700">
                    {formatRupiah(BIAYA_PER_JURUSAN)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Ringkasan Berkas */}
          <div className="mt-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                Status Berkas ({pendaftaran.berkas_pendaftaran.length} diunggah /{" "}
                {requiredCount} wajib)
              </h3>
              <Link
                href="/daftar/berkas"
                className="text-xs font-semibold text-cyan-700 hover:underline"
              >
                Kelola Berkas
              </Link>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {pendaftaran.berkas_pendaftaran.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-slate-700">
                    {b.persyaratan.nama}
                  </span>
                  <StatusBadge status={b.status_validasi} />
                </div>
              ))}
            </div>
          </div>

          {/* Total Biaya */}
          <div className="mt-6 rounded-2xl bg-[#1e293b] p-5 text-white">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>
                Biaya Pendaftaran ({jurusanCount} jurusan ×{" "}
                {formatRupiah(BIAYA_PER_JURUSAN)})
              </span>
              <span>Administrasi Rp 0</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t border-white/10 pt-3">
              <span className="text-sm font-semibold">Total Pembayaran</span>
              <span className="text-2xl font-extrabold text-cyan-300">
                {formatRupiah(pendaftaran.total_bayar)}
              </span>
            </div>
          </div>
        </section>

        {/* Panel Simulasi E-Payment */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          {isPaid ? (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#1e293b]">
                  Pembayaran Berhasil (Sukses)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Lunas pada{" "}
                  {pendaftaran.waktu_bayar
                    ? formatTanggal(pendaftaran.waktu_bayar)
                    : "-"}{" "}
                  via{" "}
                  <span className="font-semibold uppercase">
                    {pendaftaran.metode_bayar || "QRIS"}
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left text-xs text-emerald-900">
                <p className="font-bold">Kartu Peserta Sudah Terbit</p>
                <p className="mt-1 text-emerald-800">
                  Silakan buka halaman Status &amp; Kartu Peserta untuk melihat
                  atau mencetak kartu peserta SPMB Anda.
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <Link
                  href="/daftar/status"
                  className="btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Lihat &amp; Cetak Kartu Peserta
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-[#1e293b]">
                  <CreditCard
                    className="h-5 w-5 text-cyan-700"
                    aria-hidden="true"
                  />
                  Simulasi E-Payment
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Pilih metode pembayaran lalu selesaikan konfirmasi dalam{" "}
                  <span className="font-semibold text-slate-700">10 menit</span>.
                </p>
              </div>

              {/* Pilih Metode */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!isVerified || isSessionActive}
                  onClick={() => setSelectedMethod("qris")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    selectedMethod === "qris"
                      ? "border-cyan-500 bg-cyan-50 text-cyan-900"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  } disabled:opacity-60`}
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  QRIS Instan
                </button>
                <button
                  type="button"
                  disabled={!isVerified || isSessionActive}
                  onClick={() => setSelectedMethod("va")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    selectedMethod === "va"
                      ? "border-cyan-500 bg-cyan-50 text-cyan-900"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  } disabled:opacity-60`}
                >
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                  Virtual Account
                </button>
              </div>

              {/* Jika Sesi Pembayaran Aktif -> Countdown + QRIS/VA + Konfirmasi */}
              {isSessionActive ? (
                <div className="space-y-4 rounded-2xl border border-cyan-200 bg-cyan-50/50 p-4">
                  <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 border border-cyan-200">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <Clock className="h-4 w-4 text-cyan-700" aria-hidden="true" />
                      Batas Waktu Pembayaran
                    </span>
                    <span
                      className={`font-mono text-base font-extrabold ${
                        remainingMs < 60_000
                          ? "text-rose-600"
                          : "text-[#1e293b]"
                      }`}
                    >
                      {formatCountdown(remainingMs)}
                    </span>
                  </div>

                  {selectedMethod === "qris" ? (
                    <div className="space-y-2 text-center">
                      <QrisMatrix
                        seedText={`${pendaftaran.no_pendaftaran}-${pendaftaran.total_bayar}`}
                      />
                      <p className="text-[11px] text-slate-500">
                        Scan QRIS SPMB SMK Tunas Media sebesar{" "}
                        <span className="font-bold text-[#1e293b]">
                          {formatRupiah(pendaftaran.total_bayar)}
                        </span>
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs text-slate-500">
                        Nomor Virtual Account Bank Mandiri / BRI
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-lg font-extrabold tracking-wider text-[#1e293b]">
                          {vaNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(vaNumber);
                            setCopiedVa(true);
                            setTimeout(() => setCopiedVa(false), 1800);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {copiedVa ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Disalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Salin
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      loading={loadingAction === "confirm"}
                      onClick={() => callPaymentAction("confirm")}
                      className="w-full gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Konfirmasi Pembayaran (Sukses)
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {isFailed && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                      Sesi pembayaran sebelumnya melewati batas 10 menit (
                      <span className="font-bold">Gagal</span>). Anda dapat
                      memulai sesi pembayaran baru.
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="primary"
                    disabled={!isVerified}
                    loading={loadingAction === "start"}
                    onClick={() => callPaymentAction("start")}
                    className="w-full gap-2"
                  >
                    {isFailed ? (
                      <>
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                        Coba Bayar Ulang ({formatRupiah(pendaftaran.total_bayar)})
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4 w-4" aria-hidden="true" />
                        Bayar Sekarang ({formatRupiah(pendaftaran.total_bayar)})
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
