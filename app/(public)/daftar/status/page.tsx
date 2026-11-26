import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  Clock,
  ExternalLink,
  FileText,
  X,
} from "lucide-react";
import { getCurrentPendaftar } from "@/lib/auth";
import { getApplicantFlowState } from "@/lib/daftar-guard";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  REQUIRED_BERKAS,
  formatRupiah,
  formatTanggal,
  normalizeJenisBerkas,
} from "@/lib/spmb";

const TIMELINE_STEPS = [
  { key: "draft", label: "Draft" },
  { key: "menunggu_pembayaran", label: "Menunggu Pembayaran" },
  { key: "menunggu_verifikasi", label: "Menunggu Verifikasi" },
  { key: "terverifikasi", label: "Terverifikasi" },
  { key: "selesai_seleksi", label: "Selesai Seleksi" },
];

function getStepIndex(status: string): number {
  if (status === "ditolak") return 2; // rejected during verification step
  const idx = TIMELINE_STEPS.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

export default async function StatusPage() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    redirect("/login");
  }

  const flow = await getApplicantFlowState(ctx.pendaftar);
  if (!flow.biodataReady) {
    redirect("/daftar/biodata");
  }
  if (!flow.hasPendaftaran) {
    redirect("/daftar/pilih-jalur");
  }

  const pendaftaranList = await prisma.pendaftaran.findMany({
    where: { pendaftar_id: ctx.pendaftar.id },
    include: {
      jalur_seleksi: true,
      program_studi: true,
      berkas_pendaftar: {
        orderBy: { uploaded_at: "desc" },
      },
      nilai_seleksi: true,
    },
    orderBy: { tanggal_daftar: "desc" },
  });

  return (
    <div className="space-y-6">

      {pendaftaranList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <FileText className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[#1e293b]">
            Belum Ada Riwayat Pendaftaran
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Silakan isi biodata dan pilih jalur seleksi serta program studi
            untuk memulai pendaftaran.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/daftar/biodata"
              className="inline-flex items-center gap-2 rounded-[12px] border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Isi Biodata
            </Link>
            <Link
              href="/daftar/pilih-jalur"
              className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
            >
              Pilih Jalur &amp; Prodi
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {pendaftaranList.map((p) => {
            const currentIdx = getStepIndex(p.status_pendaftaran);
            const isRejected = p.status_pendaftaran === "ditolak";

            return (
              <section
                key={p.id}
                className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7"
              >
                {/* Header Info */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#1e293b]">
                        {p.no_pendaftaran}
                      </span>
                      <span className="text-xs text-slate-400">
                        Tanggal daftar: {formatTanggal(p.tanggal_daftar)}
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-xl font-bold text-[#1e293b]">
                      {p.program_studi.jenjang} {p.program_studi.nama_prodi}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {p.jalur_seleksi.nama_jalur} ({p.jalur_seleksi.tahun_akademik})
                      &bull; Biaya{" "}
                      <span className="font-semibold text-slate-700">
                        {formatRupiah(p.jalur_seleksi.biaya_pendaftaran)}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={p.status_pendaftaran} />
                    <StatusBadge status={p.status_kelulusan} />
                    {p.status_pendaftaran === "menunggu_pembayaran" && (
                      <Link
                        href="/daftar/pembayaran"
                        className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
                      >
                        Bayar Sekarang
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Step-Indicator / Timeline */}
                <div>
                  <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Alur Tahapan Pendaftaran
                  </h3>
                  <ol className="flex flex-wrap items-center gap-y-3 py-1">
                    {TIMELINE_STEPS.map((step, index) => {
                      const isStepRejected = isRejected && index === 3;
                      const isDone =
                        !isRejected &&
                        (index < currentIdx ||
                          (p.status_pendaftaran === "selesai_seleksi" &&
                            index === 4));
                      const isCurrent =
                        !isRejected &&
                        index === currentIdx &&
                        p.status_pendaftaran !== "selesai_seleksi";

                      return (
                        <li
                          key={step.key}
                          className={`flex items-center ${
                            index < TIMELINE_STEPS.length - 1
                              ? "flex-1 min-w-[140px]"
                              : ""
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                                isStepRejected
                                  ? "bg-rose-600 text-white"
                                  : isCurrent
                                  ? "bg-[#06b6d4] text-white"
                                  : isDone
                                  ? "bg-emerald-500 text-white"
                                  : "bg-slate-200 text-slate-500"
                              }`}
                            >
                              {isStepRejected ? (
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : isDone ? (
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : isCurrent ? (
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                index + 1
                              )}
                            </span>
                            <span
                              className={`whitespace-nowrap text-xs font-semibold sm:text-sm ${
                                isStepRejected
                                  ? "text-rose-700"
                                  : isCurrent
                                  ? "text-[#0891b2]"
                                  : isDone
                                  ? "text-[#1e293b]"
                                  : "text-slate-400"
                              }`}
                            >
                              {isStepRejected ? "Ditolak" : step.label}
                            </span>
                          </div>

                          {index < TIMELINE_STEPS.length - 1 && (
                            <div
                              className={`mx-3 hidden h-px flex-1 sm:block ${
                                isDone ? "bg-emerald-300" : "bg-slate-200"
                              }`}
                              aria-hidden="true"
                            />
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {/* Catatan Verifikator (if rejected or present) */}
                {(isRejected || p.catatan_verifikator) && (
                  <div
                    className={`flex items-start gap-3 rounded-2xl border px-5 py-4 text-sm ${
                      isRejected
                        ? "border-rose-200 bg-rose-50 text-rose-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-bold">Catatan Verifikator</p>
                      <p className="mt-1 text-xs leading-relaxed">
                        {p.catatan_verifikator ||
                          "Pendaftaran Anda ditolak. Periksa kembali berkas yang perlu diperbaiki."}
                      </p>
                    </div>
                  </div>
                )}

                {/* Daftar Berkas */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#1e293b]">
                      Status Berkas Persyaratan
                    </h3>
                    <Link
                      href="/daftar/berkas"
                      className="text-xs font-semibold text-cyan-700 hover:underline"
                    >
                      Unggah / Perbarui Berkas
                    </Link>
                  </div>

                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {REQUIRED_BERKAS.map((req) => {
                      const uploaded = p.berkas_pendaftar.find(
                        (b) => normalizeJenisBerkas(b.jenis_berkas) === req.key
                      );

                      return (
                        <div
                          key={req.key}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800">
                              {req.label}
                            </p>
                            {uploaded ? (
                              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                                <span>
                                  Diunggah {formatTanggal(uploaded.uploaded_at)}
                                </span>
                                <a
                                  href={uploaded.file_path}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-cyan-700 hover:underline"
                                >
                                  Lihat file
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              </div>
                            ) : (
                              <p className="mt-0.5 text-xs text-slate-400">
                                Belum ada file diunggah
                              </p>
                            )}
                            {uploaded?.status_validasi === "ditolak" &&
                              uploaded.keterangan_tolak && (
                                <p className="mt-1 text-xs font-medium text-rose-600">
                                  Alasan ditolak: {uploaded.keterangan_tolak}
                                </p>
                              )}
                          </div>

                          {uploaded ? (
                            <StatusBadge status={uploaded.status_validasi} />
                          ) : (
                            <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                              Belum Diunggah
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Hasil Seleksi & Kelulusan (disiapkan untuk Tahap 5) */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1e293b] text-cyan-300">
                        <Award className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#1e293b]">
                          Hasil Seleksi &amp; Kelulusan
                        </h3>
                        <p className="text-xs text-slate-500">
                          {p.status_kelulusan !== "belum_diumumkan"
                            ? "Hasil resmi seleksi telah diumumkan."
                            : "Nilai akhir dan kelulusan akan tampil setelah proses seleksi selesai."}
                        </p>
                      </div>
                    </div>

                    <StatusBadge status={p.status_kelulusan} />
                  </div>

                  {p.status_kelulusan !== "belum_diumumkan" &&
                    p.nilai_seleksi && (
                      <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                          <span className="text-xs font-medium text-slate-500">
                            Nilai Akhir Seleksi
                          </span>
                          <p className="mt-1 text-2xl font-extrabold text-[#1e293b]">
                            {p.nilai_seleksi.nilai_akhir !== null
                              ? p.nilai_seleksi.nilai_akhir.toFixed(2)
                              : "-"}
                          </p>
                        </div>
                        {p.nilai_seleksi.catatan_penguji && (
                          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                            <span className="text-xs font-medium text-slate-500">
                              Catatan Penguji
                            </span>
                            <p className="mt-1 text-sm text-slate-700">
                              {p.nilai_seleksi.catatan_penguji}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
