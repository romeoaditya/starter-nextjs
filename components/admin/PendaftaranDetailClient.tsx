"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Save,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah, formatTanggal } from "@/lib/spmb";

export interface DetailPendaftaranData {
  id: number;
  no_pendaftaran: string;
  status_verifikasi: string;
  status_pembayaran: string;
  total_bayar: number;
  metode_bayar: string | null;
  waktu_bayar: string | null;
  catatan_admin: string | null;
  tanggal_daftar: string;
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
      kode_jurusan: string;
      nama_jurusan: string;
      kuota: number;
    };
  }[];
  berkas_pendaftaran: {
    id: number;
    persyaratan_nama: string;
    wajib: boolean;
    file_path: string;
    status_validasi: string;
    catatan: string | null;
    uploaded_at: string;
  }[];
}

export function PendaftaranDetailClient({
  data,
}: {
  data: DetailPendaftaranData;
}) {
  const router = useRouter();
  const [catatanAdmin, setCatatanAdmin] = useState(data.catatan_admin ?? "");
  const [savingNote, setSavingNote] = useState(false);
  const [loadingBerkasId, setLoadingBerkasId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [rejectTarget, setRejectTarget] = useState<{
    id: number;
    label: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  async function handleSaveNote(e: FormEvent) {
    e.preventDefault();
    setSavingNote(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/pendaftaran/${data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catatan_admin: catatanAdmin }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error || "Gagal menyimpan catatan admin.",
        });
      } else {
        setFeedback({
          type: "success",
          text: json?.message || "Catatan admin berhasil diperbarui.",
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "error", text: "Kesalahan jaringan." });
    } finally {
      setSavingNote(false);
    }
  }

  async function submitBerkasDecision(
    berkasId: number,
    statusValidasi: "Valid" | "Ditolak",
    catatan?: string
  ) {
    setLoadingBerkasId(berkasId);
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
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error || "Gagal memperbarui status berkas.",
        });
      } else {
        setFeedback({
          type: "success",
          text: `${json?.message || "Berkas diperbarui."} Status pendaftaran: ${
            json?.status_verifikasi ?? "-"
          }`,
        });
        setRejectTarget(null);
        setRejectReason("");
        router.refresh();
      }
    } catch {
      setFeedback({ type: "error", text: "Kesalahan jaringan." });
    } finally {
      setLoadingBerkasId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/pendaftaran"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#1e293b]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Data Pendaftaran
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={data.status_verifikasi} />
          <StatusBadge status={data.status_pembayaran} />
        </div>
      </div>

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

      {/* Ringkasan Identitas & Jurusan */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#1e293b]">
            <UserRound className="h-5 w-5 text-cyan-700" aria-hidden="true" />
            Profil Calon Murid
          </h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">No. Pendaftaran</dt>
              <dd className="font-mono font-bold text-cyan-700">
                {data.no_pendaftaran}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Nama</dt>
              <dd className="font-semibold text-[#1e293b]">{data.user.nama}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-700">{data.user.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Asal Sekolah</dt>
              <dd className="font-medium text-slate-700">
                {data.user.asal_sekolah || "-"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">No. HP / WA</dt>
              <dd className="font-medium text-slate-700">
                {data.user.no_hp || "-"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Tanggal Daftar</dt>
              <dd className="font-medium text-slate-700">
                {formatTanggal(data.tanggal_daftar)}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#1e293b]">
            <GraduationCap
              className="h-5 w-5 text-cyan-700"
              aria-hidden="true"
            />
            Jurusan &amp; Tagihan Pendaftaran
          </h2>
          <div className="mt-4 space-y-2">
            {data.detail_pendaftaran.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm"
              >
                <div>
                  <span className="mr-2 rounded bg-[#1e293b] px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-300">
                    Pilihan {d.pilihan_ke}
                  </span>
                  <span className="font-semibold text-[#1e293b]">
                    {d.jurusan.nama_jurusan}
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  Kuota {d.jurusan.kuota}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl bg-[#1e293b] p-4 text-white">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Status Pembayaran ({data.metode_bayar || "Belum dipilih"})</span>
              <StatusBadge status={data.status_pembayaran} />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xs text-slate-300">Total Biaya</span>
              <span className="text-lg font-extrabold text-cyan-300">
                {formatRupiah(data.total_bayar)}
              </span>
            </div>
            {data.waktu_bayar && (
              <p className="mt-1 text-[11px] text-slate-300">
                Lunas pada {formatTanggal(data.waktu_bayar)}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Daftar Berkas & Validasi */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#1e293b]">
          <FileCheck2 className="h-5 w-5 text-cyan-700" aria-hidden="true" />
          Berkas Persyaratan Diunggah ({data.berkas_pendaftaran.length})
        </h2>

        {data.berkas_pendaftaran.length === 0 ? (
          <p className="mt-4 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
            Calon murid belum mengunggah berkas persyaratan.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {data.berkas_pendaftaran.map((b) => {
              const isWaiting = b.status_validasi === "Menunggu";
              return (
                <div
                  key={b.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-[#1e293b]">
                            {b.persyaratan_nama}
                          </h3>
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

                    {b.catatan && (
                      <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        <span className="font-semibold">Catatan: </span>
                        {b.catatan}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <a
                      href={b.file_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-50"
                    >
                      Lihat File
                      <ExternalLink
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </a>
                    <div className="flex items-center gap-2">
                      {isWaiting ? (
                        <>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={loadingBerkasId === b.id}
                            onClick={() => {
                              setRejectTarget({
                                id: b.id,
                                label: b.persyaratan_nama,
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
                            loading={loadingBerkasId === b.id}
                            disabled={loadingBerkasId === b.id}
                            onClick={() => submitBerkasDecision(b.id, "Valid")}
                            className="gap-1"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Setujui
                          </Button>
                        </>
                      ) : b.status_validasi === "Valid" ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                          Sudah disetujui
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
                          <AlertCircle className="h-4 w-4" aria-hidden="true" />
                          Menunggu unggah ulang
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Catatan Admin */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#1e293b]">
          Catatan Panitia Admin
        </h2>
        <form onSubmit={handleSaveNote} className="mt-3 space-y-3">
          <textarea
            rows={3}
            maxLength={500}
            value={catatanAdmin}
            onChange={(e) => setCatatanAdmin(e.target.value)}
            placeholder="Tambahkan catatan internal atau pesan untuk pendaftar..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cyan-500 focus:outline-none"
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              loading={savingNote}
              className="gap-2"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Simpan Catatan
            </Button>
          </div>
        </form>
      </section>

      <ModalDialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Tolak Berkas Persyaratan"
        subtitle={`Tuliskan alasan penolakan untuk ${rejectTarget?.label ?? ""}.`}
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            maxLength={300}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Tuliskan alasan penolakan berkas..."
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
          />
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
              loading={loadingBerkasId === rejectTarget?.id}
              onClick={() => {
                if (!rejectTarget) return;
                submitBerkasDecision(
                  rejectTarget.id,
                  "Ditolak",
                  rejectReason.trim()
                );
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
