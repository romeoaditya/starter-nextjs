"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Send,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatTanggal } from "@/lib/spmb";

function isAcceptedExtension(fileName: string, allowedFormat: string): boolean {
  const parts = fileName.toLowerCase().split(".");
  if (parts.length < 2) return false;
  const ext = parts[parts.length - 1];
  const normalizedExt = ext === "jpeg" ? "jpg" : ext;
  const allowed = allowedFormat
    .split(/[,/\s]+/)
    .map((f) => f.trim().toLowerCase().replace(/^\./, ""))
    .filter(Boolean)
    .map((f) => (f === "jpeg" ? "jpg" : f));
  return allowed.includes(normalizedExt) || allowed.includes(ext);
}

function getFileDisplayName(filePath: string): string {
  const segments = filePath.split("/");
  return segments[segments.length - 1] || filePath;
}

export interface PersyaratanItem {
  id: number;
  kode: string;
  nama: string;
  wajib: boolean;
  format: string;
  ukuran_maks_mb: number;
  keterangan: string | null;
}

export interface UploadedBerkasItem {
  id: number;
  persyaratan_id: number;
  file_path: string;
  status_validasi: string;
  catatan: string | null;
  uploaded_at: string;
}

export interface PendaftaranBerkasData {
  id: number;
  no_pendaftaran: string;
  status_verifikasi: string;
  status_pembayaran: string;
  total_bayar: number;
  catatan_admin: string | null;
  detail_pendaftaran: {
    id: number;
    pilihan_ke: number;
    jurusan: {
      id: number;
      kode_jurusan: string;
      nama_jurusan: string;
    };
  }[];
  berkas_pendaftaran: UploadedBerkasItem[];
}

interface PendingLocalFile {
  file: File;
  previewUrl: string | null;
  isImage: boolean;
}

function isImagePath(pathOrName: string): boolean {
  const lower = pathOrName.toLowerCase();
  return (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp")
  );
}

export function UploadBerkasClient({
  initialPersyaratan,
  initialPendaftaran,
}: {
  initialPersyaratan: PersyaratanItem[];
  initialPendaftaran: PendaftaranBerkasData;
}) {
  const router = useRouter();
  const [persyaratanList, setPersyaratanList] =
    useState<PersyaratanItem[]>(initialPersyaratan);
  const [pendaftaran, setPendaftaran] =
    useState<PendaftaranBerkasData>(initialPendaftaran);

  const [pendingFiles, setPendingFiles] = useState<
    Record<number, PendingLocalFile>
  >({});
  const [fieldErrors, setFieldErrors] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState("");
  const [globalSuccess, setGlobalSuccess] = useState("");

  const fileInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  // Sinkronisasi daftar persyaratan dinamis dari backend API saat mount
  useEffect(() => {
    let active = true;
    async function refreshFromApi() {
      try {
        const res = await fetch("/api/berkas", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (Array.isArray(data.persyaratan)) {
          setPersyaratanList(data.persyaratan);
        }
        if (data.pendaftaran) {
          setPendaftaran(data.pendaftaran);
        }
      } catch {
        // Abaikan jika gagal sync awal; initial SSR tetap tampil
      }
    }
    refreshFromApi();
    return () => {
      active = false;
    };
  }, []);

  // Bersihkan object URL saat komponen unmount
  useEffect(() => {
    return () => {
      Object.values(pendingFiles).forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, [pendingFiles]);

  const uploadedMap = useMemo(() => {
    const map = new Map<number, UploadedBerkasItem>();
    for (const item of pendaftaran.berkas_pendaftaran) {
      map.set(item.persyaratan_id, item);
    }
    return map;
  }, [pendaftaran.berkas_pendaftaran]);

  const requiredItems = useMemo(
    () => persyaratanList.filter((item) => item.wajib),
    [persyaratanList]
  );

  // Semua persyaratan wajib harus memiliki file (baik sudah diunggah di server ataupun baru dipilih)
  const allRequiredReady = useMemo(() => {
    if (requiredItems.length === 0) return true;
    return requiredItems.every((reqItem) => {
      const hasPending = Boolean(pendingFiles[reqItem.id]);
      const existing = uploadedMap.get(reqItem.id);
      if (hasPending) return true;
      return Boolean(existing && existing.status_validasi !== "Ditolak");
    });
  }, [requiredItems, pendingFiles, uploadedMap]);

  const pendingCount = Object.keys(pendingFiles).length;
  const completedRequiredCount = requiredItems.filter(
    (item) => Boolean(pendingFiles[item.id]) || Boolean(uploadedMap.get(item.id))
  ).length;
  const validCount = requiredItems.filter(
    (item) => uploadedMap.get(item.id)?.status_validasi === "Valid"
  ).length;
  const progressPct =
    requiredItems.length > 0
      ? Math.round((completedRequiredCount / requiredItems.length) * 100)
      : 100;

  function validateClientFile(
    item: PersyaratanItem,
    file: File
  ): string | null {
    if (!isAcceptedExtension(file.name, item.format)) {
      return `Format tidak didukung untuk ${item.nama}. Gunakan ${item.format}.`;
    }
    const maxBytes = item.ukuran_maks_mb * 1024 * 1024;
    if (file.size <= 0 || file.size > maxBytes) {
      return `Ukuran file melebihi batas maksimal ${item.ukuran_maks_mb} MB.`;
    }
    return null;
  }

  function handleSelectFile(item: PersyaratanItem, file: File | undefined) {
    if (!file) return;
    setGlobalError("");
    setGlobalSuccess("");

    const validationError = validateClientFile(item, file);
    if (validationError) {
      setFieldErrors((prev) => ({ ...prev, [item.id]: validationError }));
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    const isImage = file.type.startsWith("image/");
    const previewUrl = isImage ? URL.createObjectURL(file) : null;

    setPendingFiles((prev) => {
      const previous = prev[item.id];
      if (previous?.previewUrl) {
        URL.revokeObjectURL(previous.previewUrl);
      }
      return {
        ...prev,
        [item.id]: { file, previewUrl, isImage },
      };
    });
  }

  function handleClearPending(persyaratanId: number) {
    setPendingFiles((prev) => {
      const current = prev[persyaratanId];
      if (current?.previewUrl) {
        URL.revokeObjectURL(current.previewUrl);
      }
      const next = { ...prev };
      delete next[persyaratanId];
      return next;
    });
    if (fileInputRefs.current[persyaratanId]) {
      fileInputRefs.current[persyaratanId]!.value = "";
    }
  }

  async function handleSubmitAll() {
    if (pendingCount === 0) {
      if (allRequiredReady) {
        setGlobalSuccess(
          "Semua berkas wajib sudah tersimpan dan sedang/telah diverifikasi admin."
        );
      }
      return;
    }

    setSubmitting(true);
    setGlobalError("");
    setGlobalSuccess("");

    try {
      const formData = new FormData();
      formData.append("pendaftaran_id", String(pendaftaran.id));
      for (const [persyaratanId, pending] of Object.entries(pendingFiles)) {
        formData.append(`file_${persyaratanId}`, pending.file);
      }

      const res = await fetch("/api/berkas", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setGlobalError(data?.error || "Gagal mengunggah berkas persyaratan.");
        setSubmitting(false);
        return;
      }

      // Bersihkan pending preview lokal & refresh dari server
      Object.values(pendingFiles).forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
      setPendingFiles({});
      setFieldErrors({});

      const syncRes = await fetch("/api/berkas", { cache: "no-store" });
      if (syncRes.ok) {
        const syncData = await syncRes.json();
        if (Array.isArray(syncData.persyaratan)) {
          setPersyaratanList(syncData.persyaratan);
        }
        if (syncData.pendaftaran) {
          setPendaftaran(syncData.pendaftaran);
        }
      }

      setGlobalSuccess(
        data?.message ||
          "Berkas berhasil dikirim ke server dan menunggu verifikasi admin."
      );
      router.refresh();
    } catch {
      setGlobalError("Terjadi kesalahan jaringan saat mengirim berkas.");
    } finally {
      setSubmitting(false);
    }
  }

  const allUploadedBeforeSubmit = requiredItems.every((item) => {
    const uploaded = uploadedMap.get(item.id);
    return Boolean(uploaded && uploaded.status_validasi !== "Ditolak");
  });

  return (
    <div className="space-y-6">
      {/* Header Pendaftaran & Status Verifikasi */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold tracking-wide text-cyan-700">
                {pendaftaran.no_pendaftaran}
              </span>
              <StatusBadge status={pendaftaran.status_verifikasi} />
            </div>
            <h2 className="mt-1.5 text-base font-bold text-[#1e293b]">
              Jurusan Dipilih:{" "}
              {pendaftaran.detail_pendaftaran
                .map((d) => `${d.pilihan_ke}. ${d.jurusan.nama_jurusan}`)
                .join(" · ")}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Unggah berkas sesuai daftar persyaratan di bawah. Tombol{" "}
              <span className="font-semibold text-slate-700">Kirim Berkas</span>{" "}
              aktif setelah semua berkas{" "}
              <span className="font-semibold text-rose-600">Wajib</span> terisi.
            </p>
          </div>

          <div className="min-w-52 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Kelengkapan Wajib</span>
              <span className="text-[#1e293b]">
                {completedRequiredCount}/{requiredItems.length}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-cyan-600 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {validCount}/{requiredItems.length} berkas wajib disetujui admin
            </p>
          </div>
        </div>

        {pendaftaran.status_verifikasi === "Terverifikasi" && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-3">
              <CheckCircle2
                className="h-5 w-5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold text-emerald-900">
                  Semua berkas wajib telah Terverifikasi
                </p>
                <p className="text-xs text-emerald-800">
                  Anda dapat melanjutkan ke halaman Checkout &amp; Pembayaran.
                </p>
              </div>
            </div>
            <Link
              href="/daftar/pembayaran"
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
            >
              Lanjut ke Pembayaran
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}

        {pendaftaran.status_verifikasi === "Ditolak" && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <div>
              <p className="font-bold">Ada Berkas yang Ditolak Admin</p>
              <p className="mt-0.5 text-xs text-rose-700">
                Silakan baca catatan penolakan pada item berkas di bawah, pilih
                file pengganti, lalu tekan tombol{" "}
                <span className="font-semibold">Kirim Berkas</span>.
              </p>
            </div>
          </div>
        )}
      </section>

      {globalError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{globalError}</span>
        </div>
      )}

      {globalSuccess && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{globalSuccess}</span>
        </div>
      )}

      {/* Daftar Persyaratan Dinamis */}
      <div className="grid gap-4 md:grid-cols-2">
        {persyaratanList.map((item) => {
          const uploaded = uploadedMap.get(item.id);
          const pending = pendingFiles[item.id];
          const fieldError = fieldErrors[item.id];
          const isValid = uploaded?.status_validasi === "Valid";
          const isRejected = uploaded?.status_validasi === "Ditolak";

          return (
            <div
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition ${
                isRejected
                  ? "border-rose-300"
                  : isValid
                    ? "border-emerald-200"
                    : pending
                      ? "border-cyan-400"
                      : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#1e293b]">
                        {item.nama}
                      </h3>
                      <StatusBadge status={item.wajib ? "Wajib" : "Opsional"} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Format:{" "}
                      <span className="font-semibold text-slate-700">
                        {item.format}
                      </span>{" "}
                      · Maks{" "}
                      <span className="font-semibold text-slate-700">
                        {item.ukuran_maks_mb} MB
                      </span>
                    </p>
                  </div>
                  {uploaded ? (
                    <StatusBadge status={uploaded.status_validasi} />
                  ) : pending ? (
                    <span className="inline-flex items-center rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800">
                      Siap Dikirim
                    </span>
                  ) : null}
                </div>

                {item.keterangan && (
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    {item.keterangan}
                  </p>
                )}

                {isRejected && uploaded?.catatan && (
                  <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <span className="font-semibold">Catatan Admin: </span>
                    {uploaded.catatan}
                  </div>
                )}

                {/* Preview File Lokal Sebelum Dikirim */}
                {pending && (
                  <div className="mt-3 rounded-xl border border-cyan-200 bg-cyan-50/70 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {pending.isImage && pending.previewUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- Preview blob lokal sebelum diunggah ke server
                          <img
                            src={pending.previewUrl}
                            alt={`Preview ${item.nama}`}
                            className="h-12 w-12 shrink-0 rounded-lg border border-cyan-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-cyan-200 bg-white text-cyan-700">
                            <FileText className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#1e293b]">
                            {pending.file.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {(pending.file.size / 1024 / 1024).toFixed(2)} MB ·
                            Belum dikirim
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleClearPending(item.id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-rose-600"
                        title="Batalkan pilihan file"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Info File yang Sudah Tersimpan di Server */}
                {!pending && uploaded && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isImagePath(uploaded.file_path) ? (
                        // eslint-disable-next-line @next/next/no-img-element -- Thumbnail dinamis file persyaratan tersimpan
                        <img
                          src={uploaded.file_path}
                          alt={getFileDisplayName(uploaded.file_path)}
                          className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
                          <FileText className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#1e293b]">
                          {getFileDisplayName(uploaded.file_path)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Diunggah {formatTanggal(uploaded.uploaded_at)}
                        </p>
                      </div>
                    </div>
                    <a
                      href={uploaded.file_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Lihat
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}

                {fieldError && (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {fieldError}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <input
                  ref={(el) => {
                    fileInputRefs.current[item.id] = el;
                  }}
                  type="file"
                  accept={item.format
                    .split(/[,/\s]+/)
                    .map((ext) => ext.trim().toLowerCase().replace(/^\./, ""))
                    .filter(Boolean)
                    .map((ext) => `.${ext}`)
                    .join(",")}
                  disabled={submitting || isValid}
                  onChange={(e) =>
                    handleSelectFile(item, e.target.files?.[0])
                  }
                  className="hidden"
                  id={`upload-input-${item.id}`}
                />
                <label
                  htmlFor={isValid || submitting ? undefined : `upload-input-${item.id}`}
                  className={`flex items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-2.5 text-xs font-semibold transition ${
                    isValid || submitting
                      ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                      : "cursor-pointer border-slate-300 bg-slate-50/70 text-[#1e293b] hover:border-cyan-500 hover:bg-cyan-50/50"
                  }`}
                >
                  {isValid ? (
                    <>
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-600"
                        aria-hidden="true"
                      />
                      Sudah Disetujui Admin
                    </>
                  ) : pending ? (
                    <>
                      <ImageIcon className="h-4 w-4 text-cyan-700" aria-hidden="true" />
                      Ganti File Pilihan
                    </>
                  ) : uploaded ? (
                    <>
                      <UploadCloud className="h-4 w-4 text-cyan-700" aria-hidden="true" />
                      Unggah Ulang File
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-4 w-4 text-cyan-700" aria-hidden="true" />
                      Pilih File ({item.format})
                    </>
                  )}
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Bar Kirim Berkas */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div className="text-xs text-slate-600">
          {pendingCount > 0 ? (
            <p>
              Terdapat{" "}
              <span className="font-bold text-[#1e293b]">
                {pendingCount} file baru
              </span>{" "}
              yang siap dikirim ke server.
            </p>
          ) : allUploadedBeforeSubmit ? (
            <p className="font-medium text-emerald-700">
              Seluruh berkas wajib telah terkirim ke server.
            </p>
          ) : (
            <p>
              Pilih seluruh berkas <span className="font-semibold">Wajib</span>{" "}
              terlebih dahulu untuk mengaktifkan tombol Kirim.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/daftar/pembayaran"
            className="inline-flex items-center gap-2 rounded-[12px] border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cek Checkout
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Button
            type="button"
            variant="primary"
            loading={submitting}
            disabled={!allRequiredReady || pendingCount === 0}
            onClick={handleSubmitAll}
            className="gap-2"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Kirim Berkas
          </Button>
        </div>
      </div>
    </div>
  );
}
