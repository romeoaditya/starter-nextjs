"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  REQUIRED_BERKAS,
  formatTanggal,
  normalizeJenisBerkas,
  type RequiredBerkasItem,
} from "@/lib/spmb";

interface BerkasRow {
  id: number;
  pendaftaran_id: number;
  jenis_berkas: string;
  file_path: string;
  status_validasi: string;
  keterangan_tolak: string | null;
  uploaded_at: string;
}

interface PendaftaranOption {
  id: number;
  no_pendaftaran: string;
  status_pendaftaran: string;
  jalur_seleksi: {
    nama_jalur: string;
  };
  program_studi: {
    jenjang: string;
    nama_prodi: string;
  };
  berkas_pendaftar: BerkasRow[];
}

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];

export function UploadBerkasClient({
  pendaftaranList,
}: {
  pendaftaranList: PendaftaranOption[];
}) {
  const router = useRouter();
  const [selectedPendaftaranId, setSelectedPendaftaranId] = useState<number>(
    pendaftaranList[0]?.id ?? 0
  );
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [dragActiveKey, setDragActiveKey] = useState<string | null>(null);
  const [feedbackByKey, setFeedbackByKey] = useState<
    Record<string, { type: "error" | "success"; message: string }>
  >({});

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  if (pendaftaranList.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <FileText className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-bold text-[#1e293b]">
          Belum Ada Pendaftaran Aktif
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Pilih jalur seleksi dan program studi terlebih dahulu untuk membuat
          nomor pendaftaran sebelum mengunggah berkas.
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

  function getLatestBerkas(key: RequiredBerkasItem["key"]): BerkasRow | undefined {
    return activePendaftaran.berkas_pendaftar.find(
      (b) => normalizeJenisBerkas(b.jenis_berkas) === key
    );
  }

  async function handleFileUpload(item: RequiredBerkasItem, file: File) {
    setFeedbackByKey((prev) => {
      const next = { ...prev };
      delete next[item.key];
      return next;
    });

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFeedbackByKey((prev) => ({
        ...prev,
        [item.key]: {
          type: "error",
          message: "Format file hanya diperbolehkan JPG, PNG, atau PDF.",
        },
      }));
      return;
    }

    if (file.size > MAX_BYTES) {
      setFeedbackByKey((prev) => ({
        ...prev,
        [item.key]: {
          type: "error",
          message: "Ukuran file melebihi batas maksimum 2MB.",
        },
      }));
      return;
    }

    setUploadingKey(item.key);
    try {
      const formData = new FormData();
      formData.append("pendaftaran_id", String(activePendaftaran.id));
      formData.append("jenis_berkas", item.key);
      formData.append("file", file);

      const res = await fetch("/api/berkas", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedbackByKey((prev) => ({
          ...prev,
          [item.key]: {
            type: "error",
            message: data?.error || "Gagal mengunggah berkas.",
          },
        }));
        return;
      }

      setFeedbackByKey((prev) => ({
        ...prev,
        [item.key]: {
          type: "success",
          message: "Berkas berhasil diunggah dan menunggu validasi.",
        },
      }));
      router.refresh();
    } catch {
      setFeedbackByKey((prev) => ({
        ...prev,
        [item.key]: {
          type: "error",
          message: "Terjadi gangguan jaringan saat mengunggah berkas.",
        },
      }));
    } finally {
      setUploadingKey(null);
      const inputEl = fileInputRefs.current[item.key];
      if (inputEl) inputEl.value = "";
    }
  }

  const uploadedCount = REQUIRED_BERKAS.filter((item) =>
    Boolean(getLatestBerkas(item.key))
  ).length;
  const allBerkasUploaded = uploadedCount >= REQUIRED_BERKAS.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Nomor Pendaftaran Aktif
          </p>
          {pendaftaranList.length > 1 ? (
            <select
              value={activePendaftaran.id}
              onChange={(e) => setSelectedPendaftaranId(Number(e.target.value))}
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
              {activePendaftaran.program_studi.nama_prodi}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
            Kelengkapan: {uploadedCount} / {REQUIRED_BERKAS.length} Berkas
          </span>
          <StatusBadge status={activePendaftaran.status_pendaftaran} />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {REQUIRED_BERKAS.map((item) => {
          const latest = getLatestBerkas(item.key);
          const feedback = feedbackByKey[item.key];
          const isUploading = uploadingKey === item.key;
          const isDragging = dragActiveKey === item.key;

          return (
            <div
              key={item.key}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#1e293b]">
                      {item.label}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.description}
                    </p>
                  </div>
                  {latest ? (
                    <StatusBadge status={latest.status_validasi} />
                  ) : (
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                      Belum Diunggah
                    </span>
                  )}
                </div>

                {latest?.status_validasi === "ditolak" &&
                  latest.keterangan_tolak && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">Alasan Penolakan:</p>
                        <p className="mt-0.5">{latest.keterangan_tolak}</p>
                      </div>
                    </div>
                  )}

                {/* Dashed Dropzone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActiveKey(item.key);
                  }}
                  onDragLeave={() => setDragActiveKey(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActiveKey(null);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleFileUpload(item, file);
                  }}
                  onClick={() => fileInputRefs.current[item.key]?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRefs.current[item.key]?.click();
                    }
                  }}
                  className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition ${
                    isDragging
                      ? "border-cyan-500 bg-cyan-50/70"
                      : "border-slate-300 bg-slate-50/70 hover:border-cyan-400 hover:bg-cyan-50/30"
                  }`}
                >
                  <input
                    ref={(el) => {
                      fileInputRefs.current[item.key] = el;
                    }}
                    type="file"
                    accept={item.accept}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFileUpload(item, file);
                    }}
                  />
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-cyan-600 shadow-2xs">
                    <UploadCloud className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    {latest ? "Klik atau seret file untuk unggah ulang" : "Klik atau seret file ke area ini"}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Maks. 2MB &bull; {item.key === "foto" ? "JPG / PNG" : "JPG / PNG / PDF"}
                  </p>
                </div>

                {feedback && (
                  <div
                    className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                      feedback.type === "error"
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {feedback.type === "error" ? (
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{feedback.message}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                {latest ? (
                  <div className="text-xs text-slate-500">
                    <a
                      href={latest.file_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-cyan-700 hover:underline"
                    >
                      Lihat file terakhir
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <span className="mt-0.5 block text-[11px] text-slate-400">
                      Diunggah {formatTanggal(latest.uploaded_at)}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">
                    Wajib dilengkapi
                  </span>
                )}

                <Button
                  type="button"
                  size="sm"
                  loading={isUploading}
                  onClick={() => fileInputRefs.current[item.key]?.click()}
                >
                  {latest ? "Ganti File" : "Pilih & Unggah"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <Link
          href="/daftar/status"
          className="inline-flex items-center gap-2 rounded-[12px] border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Lihat Status Pendaftaran
        </Link>
        {allBerkasUploaded ? (
          <Link
            href="/daftar/pembayaran"
            className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
          >
            Lanjut ke Pembayaran
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <Button
            type="button"
            disabled
            title={`Unggah seluruh ${REQUIRED_BERKAS.length} berkas wajib terlebih dahulu`}
          >
            Lengkapi {REQUIRED_BERKAS.length} Berkas untuk Pembayaran
          </Button>
        )}
      </div>
    </div>
  );
}
