import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  CreditCard,
  FileCheck2,
  GraduationCap,
  ShieldCheck,
  X,
} from "lucide-react";
import { getCurrentApplicant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PrintButton } from "@/components/daftar/PrintButton";
import { formatRupiah, formatTanggal } from "@/lib/spmb";

export const dynamic = "force-dynamic";

const TIMELINE_STEPS = [
  { key: "jurusan", label: "Pilih Jurusan" },
  { key: "berkas", label: "Unggah Berkas" },
  { key: "verifikasi", label: "Verifikasi Admin" },
  { key: "pembayaran", label: "Pembayaran" },
  { key: "kartu", label: "Kartu Peserta" },
];

export default async function StatusPage() {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    redirect("/login");
  }

  const [pendaftaran, requiredCount] = await Promise.all([
    prisma.pendaftaran.findFirst({
      where: { user_id: ctx.user.id },
      include: {
        user: {
          select: {
            nama: true,
            email: true,
            asal_sekolah: true,
            no_hp: true,
          },
        },
        detail_pendaftaran: {
          orderBy: { pilihan_ke: "asc" },
          include: {
            jurusan: {
              select: {
                id: true,
                kode_jurusan: true,
                nama_jurusan: true,
              },
            },
          },
        },
        berkas_pendaftaran: {
          orderBy: { uploaded_at: "asc" },
          include: {
            persyaratan: {
              select: { id: true, nama: true, wajib: true },
            },
          },
        },
      },
      orderBy: { created_at: "desc" },
    }),
    prisma.persyaratan.count({
      where: { is_aktif: true, wajib: true },
    }),
  ]);

  if (!pendaftaran) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <GraduationCap
          className="mx-auto h-10 w-10 text-slate-400"
          aria-hidden="true"
        />
        <h2 className="mt-3 text-lg font-bold text-[#1e293b]">
          Belum Ada Pendaftaran SPMB
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Pilih maksimal 2 kompetensi keahlian (jurusan) terlebih dahulu untuk
          memulai pendaftaran dan mendapatkan nomor pendaftaran.
        </p>
        <div className="mt-6">
          <Link
            href="/daftar/jurusan"
            className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
          >
            Pilih Jurusan Sekarang
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  const isRejected = pendaftaran.status_verifikasi === "Ditolak";
  const isVerified = pendaftaran.status_verifikasi === "Terverifikasi";
  const isPaid = pendaftaran.status_pembayaran === "Sukses";
  const uploadedWajibCount = pendaftaran.berkas_pendaftaran.filter(
    (b) => b.persyaratan.wajib
  ).length;

  let activeStepIndex = 1;
  if (uploadedWajibCount >= requiredCount && requiredCount > 0) {
    activeStepIndex = 2;
  }
  if (isVerified) {
    activeStepIndex = 3;
  }
  if (isPaid) {
    activeStepIndex = 4;
  }

  return (
    <div className="space-y-6">
      {/* Timeline Progress */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="font-mono text-xs font-bold text-cyan-700">
              {pendaftaran.no_pendaftaran}
            </span>
            <h2 className="mt-0.5 text-lg font-bold text-[#1e293b]">
              Progres Pendaftaran &amp; Status Seleksi
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={pendaftaran.status_verifikasi} />
            <StatusBadge status={pendaftaran.status_pembayaran} />
          </div>
        </div>

        <ol className="mt-6 grid gap-3 sm:grid-cols-5">
          {TIMELINE_STEPS.map((step, idx) => {
            const done = isPaid ? true : idx < activeStepIndex;
            const current = !isPaid && idx === activeStepIndex;
            const stepRejected = isRejected && idx === 2;

            return (
              <li
                key={step.key}
                className={`rounded-xl border p-3.5 transition ${
                  stepRejected
                    ? "border-rose-200 bg-rose-50"
                    : done
                      ? "border-emerald-200 bg-emerald-50/70"
                      : current
                        ? "border-cyan-300 bg-cyan-50/70"
                        : "border-slate-200 bg-slate-50/50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      stepRejected
                        ? "bg-rose-600 text-white"
                        : done
                          ? "bg-emerald-600 text-white"
                          : current
                            ? "bg-cyan-600 text-white"
                            : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {stepRejected ? (
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : done ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span className="text-xs font-bold text-[#1e293b]">
                    {step.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>

        {!isPaid && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              {isRejected ? (
                <>
                  <AlertCircle
                    className="h-4 w-4 text-rose-600"
                    aria-hidden="true"
                  />
                  <span>
                    Ada berkas ditolak. Perbaiki berkas agar verifikasi dapat
                    disetujui.
                  </span>
                </>
              ) : isVerified ? (
                <>
                  <CreditCard
                    className="h-4 w-4 text-cyan-700"
                    aria-hidden="true"
                  />
                  <span>
                    Berkas sudah Terverifikasi. Lakukan pembayaran{" "}
                    <span className="font-bold text-[#1e293b]">
                      {formatRupiah(pendaftaran.total_bayar)}
                    </span>{" "}
                    untuk menerbitkan Kartu Peserta.
                  </span>
                </>
              ) : (
                <>
                  <Clock
                    className="h-4 w-4 text-amber-600"
                    aria-hidden="true"
                  />
                  <span>
                    {uploadedWajibCount < requiredCount
                      ? "Lengkapi unggah seluruh berkas wajib terlebih dahulu."
                      : "Berkas sedang menunggu verifikasi admin SPMB."}
                  </span>
                </>
              )}
            </div>

            {isVerified ? (
              <Link
                href="/daftar/pembayaran"
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                Bayar Sekarang
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/daftar/berkas"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Buka Halaman Berkas
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Kartu Peserta Resmi (Muncul setelah Pembayaran Sukses) */}
      {isPaid ? (
        <section className="overflow-hidden rounded-2xl border-2 border-[#1e293b] bg-white shadow-sm print:border print:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#1e293b] px-6 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
                  Kartu Peserta Resmi SPMB
                </p>
                <h3 className="text-lg font-extrabold">
                  SMK Tunas Media — Tahun Ajaran 2026/2027
                </h3>
              </div>
            </div>
            <PrintButton />
          </div>

          <div className="grid gap-6 p-6 md:grid-cols-12">
            <div className="space-y-4 md:col-span-7">
              <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-800">
                  Nomor Pendaftaran
                </p>
                <p className="mt-0.5 font-mono text-2xl font-extrabold text-[#1e293b]">
                  {pendaftaran.no_pendaftaran}
                </p>
              </div>

              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">Nama Lengkap</dt>
                  <dd className="font-bold text-[#1e293b]">
                    {pendaftaran.user.nama}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Email</dt>
                  <dd className="font-medium text-slate-700">
                    {pendaftaran.user.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Asal Sekolah (SMP)</dt>
                  <dd className="font-medium text-slate-700">
                    {pendaftaran.user.asal_sekolah || "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">No. HP / WhatsApp</dt>
                  <dd className="font-medium text-slate-700">
                    {pendaftaran.user.no_hp || "-"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-4 md:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Pilihan Jurusan
                </p>
                <ul className="mt-2.5 space-y-2 text-sm">
                  {pendaftaran.detail_pendaftaran.map((d) => (
                    <li key={d.id} className="flex items-center gap-2">
                      <span className="rounded bg-[#1e293b] px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-300">
                        {d.pilihan_ke}
                      </span>
                      <span className="font-semibold text-[#1e293b]">
                        {d.jurusan.nama_jurusan}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-800">Status Verifikasi</span>
                  <StatusBadge status={pendaftaran.status_verifikasi} />
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-emerald-800">Status Pembayaran</span>
                  <StatusBadge status={pendaftaran.status_pembayaran} />
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-emerald-200 pt-2 text-emerald-900">
                  <span>Total Dibayar</span>
                  <span className="font-bold">
                    {formatRupiah(pendaftaran.total_bayar)}
                  </span>
                </div>
                {pendaftaran.waktu_bayar && (
                  <p className="mt-1.5 text-[11px] text-emerald-700">
                    Dikonfirmasi pada {formatTanggal(pendaftaran.waktu_bayar)}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Rincian Berkas Terunggah */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs print:hidden">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#1e293b]">
          <FileCheck2 className="h-5 w-5 text-cyan-700" aria-hidden="true" />
          Rincian Berkas Persyaratan
        </h3>
        {pendaftaran.berkas_pendaftaran.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Belum ada berkas yang diunggah.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {pendaftaran.berkas_pendaftaran.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-[#1e293b]">
                    {b.persyaratan.nama}
                  </p>
                  <p className="text-xs text-slate-500">
                    {b.file_path.split("/").pop()} · Diunggah{" "}
                    {formatTanggal(b.uploaded_at)}
                  </p>
                  {b.catatan && (
                    <p className="mt-1 text-xs text-rose-600">
                      Catatan: {b.catatan}
                    </p>
                  )}
                </div>
                <StatusBadge status={b.status_validasi} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
