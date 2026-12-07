"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileCheck2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatTanggal } from "@/lib/spmb";

export interface VerifikasiBerkasItem {
  id: number;
  persyaratan_nama: string;
  wajib: boolean;
  file_path: string;
  status_validasi: string;
  catatan: string | null;
  uploaded_at: string;
}

export interface VerifikasiPendaftarRow {
  pendaftaranId: number;
  no_pendaftaran: string;
  nama: string;
  email: string;
  asal_sekolah: string | null;
  jurusan_list: string[];
  status_verifikasi: string;
  latestUploadAt: string;
  berkas: VerifikasiBerkasItem[];
}

function isImagePath(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  return (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp")
  );
}

export function VerifikasiBerkasClient({
  rows,
}: {
  rows: VerifikasiPendaftarRow[];
}) {
  const router = useRouter();
  const [filterStatus, setFilterStatus] = useState<string>("semua");
  const [expandedIds, setExpandedIds] = useState<number[]>(() =>
    rows
      .filter((r) => r.berkas.some((b) => b.status_validasi === "Menunggu"))
      .slice(0, 2)
      .map((r) => r.pendaftaranId)
  );
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [rejectTarget, setRejectTarget] = useState<{
    id: number;
    label: string;
    pendaftarNama: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const filteredRows = rows.filter((row) => {
    if (filterStatus === "semua") return true;
    return row.berkas.some((b) => b.status_validasi === filterStatus);
  });

  function toggleRow(pendaftaranId: number) {
    setExpandedIds((prev) =>
      prev.includes(pendaftaranId)
        ? prev.filter((id) => id !== pendaftaranId)
        : [...prev, pendaftaranId]
    );
  }

  async function submitDecision(
    berkasId: number,
    statusValidasi: "Valid" | "Ditolak",
    catatan?: string
  ) {
    setLoadingId(berkasId);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/berkas/${berkasId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status_validasi: statusValidasi,
          catatan: catatan ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data?.error || "Gagal memperbarui status validasi berkas.",
        });
        setLoadingId(null);
        return;
      }

      setFeedback({
        type: "success",
        text: `${data?.message || "Validasi tersimpan."} Status pendaftaran: ${
          data?.status_verifikasi ?? "-"
        }`,
      });
      setRejectTarget(null);
      setRejectReason("");
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat memvalidasi berkas.",
      });
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "semua", label: "Semua Pendaftar" },
            { key: "Menunggu", label: "Menunggu Review" },
            { key: "Valid", label: "Sudah Valid" },
            { key: "Ditolak", label: "Ditolak" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterStatus(tab.key)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                filterStatus === tab.key
                  ? "border-[#1e293b] bg-[#1e293b] text-white shadow-2xs"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#1e293b]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-medium text-slate-500">
          Menampilkan {filteredRows.length} pendaftar
        </span>
      </div>

      {/* Tabel 1 Pendaftar 1 Baris (Expandable) */}
      {filteredRows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <FileCheck2
            className="mx-auto h-10 w-10 text-slate-400"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-base font-bold text-[#1e293b]">
            Tidak Ada Antrean Berkas
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Belum ada berkas yang cocok dengan filter status saat ini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRows.map((row) => {
            const expanded = expandedIds.includes(row.pendaftaranId);
            const waitingCount = row.berkas.filter(
              (b) => b.status_validasi === "Menunggu"
            ).length;
            const validCount = row.berkas.filter(
              (b) => b.status_validasi === "Valid"
            ).length;

            return (
              <div
                key={row.pendaftaranId}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => toggleRow(row.pendaftaranId)}
                  className="flex w-full flex-wrap items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3">
                    {expanded ? (
                      <ChevronDown
                        className="h-4 w-4 text-slate-500"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronRight
                        className="h-4 w-4 text-slate-500"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-cyan-700">
                          {row.no_pendaftaran}
                        </span>
                        <span className="text-sm font-bold text-[#1e293b]">
                          {row.nama}
                        </span>
                        {waitingCount > 0 && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            {waitingCount} menunggu
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {row.jurusan_list.join(" · ")} · {validCount}/
                        {row.berkas.length} berkas valid
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <StatusBadge status={row.status_verifikasi} />
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-slate-200 bg-slate-50/60 p-5">
                    <div className="grid gap-3 md:grid-cols-2">
                      {row.berkas.map((b) => {
                        const isWaiting = b.status_validasi === "Menunggu";

                        return (
                          <div
                            key={b.id}
                            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-bold text-[#1e293b]">
                                      {b.persyaratan_nama}
                                    </p>
                                    <StatusBadge
                                      status={b.wajib ? "Wajib" : "Opsional"}
                                    />
                                  </div>
                                  <p className="mt-0.5 text-xs text-slate-500">
                                    {b.file_path.split("/").pop()} ·{" "}
                                    {formatTanggal(b.uploaded_at)}
                                  </p>
                                </div>
                                <StatusBadge status={b.status_validasi} />
                              </div>

                              {/* Preview File */}
                              <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                                {isImagePath(b.file_path) ? (
                                  // eslint-disable-next-line @next/next/no-img-element -- Thumbnail dinamis dari file unggahan pendaftar
                                  <img
                                    src={b.file_path}
                                    alt={b.persyaratan_nama}
                                    className="h-14 w-14 rounded-md border border-slate-200 object-cover"
                                  />
                                ) : (
                                  <span className="text-xs font-medium text-slate-600">
                                    Dokumen PDF / Lampiran
                                  </span>
                                )}
                                <a
                                  href={b.file_path}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-50"
                                >
                                  Buka Preview
                                  <ExternalLink
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </a>
                              </div>

                              {b.catatan && (
                                <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                                  <span className="font-semibold">Catatan: </span>
                                  {b.catatan}
                                </p>
                              )}
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                              {isWaiting ? (
                                <>
                                  <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    disabled={loadingId === b.id}
                                    onClick={() => {
                                      setRejectTarget({
                                        id: b.id,
                                        label: b.persyaratan_nama,
                                        pendaftarNama: row.nama,
                                      });
                                      setRejectReason("");
                                    }}
                                    className="gap-1 border-rose-200 text-rose-700 hover:bg-rose-50"
                                  >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                    Tolak
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    loading={loadingId === b.id}
                                    disabled={loadingId === b.id}
                                    onClick={() => submitDecision(b.id, "Valid")}
                                    className="gap-1"
                                  >
                                    <Check
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    Setujui
                                  </Button>
                                </>
                              ) : b.status_validasi === "Valid" ? (
                                <span className="mr-auto inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                  <CheckCircle2
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                  Sudah disetujui
                                </span>
                              ) : (
                                <span className="mr-auto inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
                                  <AlertCircle
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                  Menunggu pendaftar unggah ulang
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tolak Berkas */}
      <ModalDialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Tolak Berkas Pendaftar"
        subtitle={`Berikan catatan perbaikan untuk ${
          rejectTarget?.label ?? ""
        } milik ${rejectTarget?.pendaftarNama ?? ""}.`}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
              Alasan / Catatan Penolakan
            </label>
            <textarea
              rows={3}
              required
              maxLength={300}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Tuliskan alasan penolakan berkas..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRejectTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={rejectReason.trim().length < 3}
              loading={loadingId === rejectTarget?.id}
              onClick={() => {
                if (!rejectTarget) return;
                submitDecision(rejectTarget.id, "Ditolak", rejectReason.trim());
              }}
            >
              Konfirmasi Tolak
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
