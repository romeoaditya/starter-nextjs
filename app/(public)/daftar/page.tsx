import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileText,
  FileUp,
  GraduationCap,
  Lock,
  Route,
} from "lucide-react";
import { getCurrentApplicant } from "@/lib/auth";
import { getApplicantFlowState } from "@/lib/daftar-guard";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah, formatTanggal, ringkasDeskripsiJS } from "@/lib/spmb";

const JURUSAN_ACCENTS = [
  "bg-amber-50 text-amber-700",
  "bg-cyan-50 text-cyan-700",
  "bg-indigo-50 text-indigo-700",
];

export default async function DaftarDashboardPage() {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    redirect("/login");
  }

  const [flow, jurusanAktif, persyaratanList, pendaftaran] = await Promise.all([
    getApplicantFlowState(ctx.user.id),
    prisma.jurusan.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
      take: 3,
    }),
    prisma.persyaratan.findMany({
      where: { is_aktif: true },
      orderBy: [{ wajib: "desc" }, { id: "asc" }],
    }),
    prisma.pendaftaran.findFirst({
      where: { user_id: ctx.user.id },
      include: {
        detail_pendaftaran: {
          include: { jurusan: true },
          orderBy: { pilihan_ke: "asc" },
        },
        berkas_pendaftaran: true,
      },
      orderBy: { created_at: "desc" },
    }),
  ]);

  const berkasPercent =
    flow.requiredCount > 0
      ? Math.round((flow.uploadedRequiredCount / flow.requiredCount) * 100)
      : 0;

  const stageBars = [
    { label: "Jurusan", pct: flow.hasPendaftaran ? 100 : 15, done: flow.hasPendaftaran },
    {
      label: "Berkas",
      pct: Math.max(15, berkasPercent),
      done: flow.allRequiredUploaded,
    },
    {
      label: "Verifikasi",
      pct:
        flow.statusVerifikasi === "Terverifikasi"
          ? 100
          : flow.hasPendaftaran
            ? 50
            : 15,
      done: flow.statusVerifikasi === "Terverifikasi",
    },
    {
      label: "Bayar",
      pct: flow.statusPembayaran === "Sukses" ? 100 : 15,
      done: flow.statusPembayaran === "Sukses",
    },
  ];

  const completedStepsCount = [
    flow.hasPendaftaran,
    flow.allRequiredUploaded,
    flow.statusVerifikasi === "Terverifikasi",
    flow.statusPembayaran === "Sukses",
  ].filter(Boolean).length;

  const quickActions = [
    {
      title: "Pilih Jurusan SMK",
      subtitle: flow.hasPendaftaran
        ? `${flow.jurusanCount} jurusan dipilih`
        : "Maksimal 2 jurusan pilihan",
      href: "/daftar/jurusan",
      icon: Route,
      tone: "bg-cyan-50 text-cyan-700",
      locked: false,
    },
    {
      title: "Unggah Berkas Persyaratan",
      subtitle: !flow.hasPendaftaran
        ? "Pilih jurusan dahulu"
        : `${flow.uploadedRequiredCount} dari ${flow.requiredCount} berkas wajib`,
      href: "/daftar/berkas",
      icon: FileUp,
      tone: "bg-emerald-50 text-emerald-700",
      locked: !flow.hasPendaftaran,
    },
    {
      title: "Checkout & Pembayaran",
      subtitle: !flow.hasPendaftaran
        ? "Pilih jurusan dahulu"
        : flow.statusVerifikasi !== "Terverifikasi"
          ? `Status verifikasi: ${flow.statusVerifikasi}`
          : formatRupiah(flow.totalBayar),
      href: "/daftar/pembayaran",
      icon: CreditCard,
      tone: "bg-amber-50 text-amber-700",
      locked: !flow.hasPendaftaran,
    },
    {
      title: "Kartu Peserta & Status",
      subtitle: flow.noPendaftaran ?? "Pilih jurusan dahulu",
      href: "/daftar/status",
      icon: ClipboardCheck,
      tone: "bg-indigo-50 text-indigo-700",
      locked: !flow.hasPendaftaran,
    },
  ];

  const berkasMap = new Map(
    (pendaftaran?.berkas_pendaftaran ?? []).map((b) => [b.persyaratan_id, b])
  );

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left/Center Main Area (8 cols) */}
      <div className="space-y-5 lg:col-span-8">
        {/* Row 1: 3 Jurusan Populer */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1e293b]">
              Kompetensi Keahlian (Jurusan SMK)
            </h2>
            <Link
              href="/daftar/jurusan"
              className="text-xs font-semibold text-cyan-700 underline hover:text-cyan-900"
            >
              Lihat Semua Jurusan
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            {jurusanAktif.map((jurusan, idx) => (
              <Link
                key={jurusan.id}
                href={`/daftar/jurusan/${jurusan.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-cyan-300"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        JURUSAN_ACCENTS[idx % JURUSAN_ACCENTS.length]
                      }`}
                    >
                      <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-[#1e293b] group-hover:text-cyan-700">
                        {jurusan.nama_jurusan}
                      </h3>
                      <p className="text-[11px] font-medium text-slate-400">
                        {jurusan.kode_jurusan}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                    {ringkasDeskripsiJS(jurusan.deskripsi, 75)}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
                  <span className="text-slate-400">Kuota</span>
                  <span className="font-bold text-[#1e293b]">
                    {jurusan.kuota} siswa
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Row 2: Progress Chart Card + Alur Pendaftaran */}
        <div className="grid gap-5 md:grid-cols-2">
          <section className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1e293b]">
                  Progres Pendaftaran
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  <span className="font-bold text-cyan-700">
                    {completedStepsCount}/4
                  </span>{" "}
                  tahapan utama selesai
                </p>
              </div>
              <span className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                2026/2027
              </span>
            </div>

            <div className="mt-6 flex h-40 items-end justify-between gap-3 px-2">
              {stageBars.map((bar) => (
                <div
                  key={bar.label}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <div className="flex h-32 w-full items-end justify-center">
                    <div
                      className={`w-3.5 rounded-full transition-all ${
                        bar.done
                          ? "bg-gradient-to-t from-[#0891b2] to-[#22d3ee]"
                          : bar.pct > 20
                            ? "bg-cyan-400/70"
                            : "bg-[#1e293b]/85"
                      }`}
                      style={{ height: `${bar.pct}%` }}
                      title={`${bar.label}: ${bar.pct}%`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <h2 className="mb-3 text-base font-bold text-[#1e293b]">
              Alur Pendaftaran
            </h2>
            <div className="space-y-2.5">
              {quickActions.map((action) => {
                const Icon = action.icon;
                if (action.locked) {
                  return (
                    <div
                      key={action.href}
                      aria-disabled="true"
                      className="flex cursor-not-allowed items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-3.5 py-2.5 opacity-60"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-500">
                            {action.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">
                            {action.subtitle}
                          </p>
                        </div>
                      </div>
                      <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    </div>
                  );
                }

                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-cyan-300 hover:bg-cyan-50/30"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${action.tone}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1e293b]">
                          {action.title}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {action.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Row 3: Pendaftaran Aktif Anda */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#1e293b]">
              Pendaftaran Aktif Anda
            </h2>
            <Link
              href={pendaftaran ? "/daftar/status" : "/daftar/jurusan"}
              className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
            >
              {pendaftaran ? "Lihat Kartu & Status" : "Pilih Jurusan"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {!pendaftaran ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-6 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Belum ada pilihan jurusan
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Jelajahi profil jurusan SMK dan pilih maksimal 2 jurusan untuk
                memulai pendaftaran.
              </p>
            </div>
          ) : (
            <Link
              href="/daftar/status"
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/50 px-4 py-3.5 transition hover:border-cyan-300 hover:bg-white"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1e293b] text-cyan-300">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#1e293b]">
                    {pendaftaran.detail_pendaftaran
                      .map((d) => d.jurusan.nama_jurusan)
                      .join(" / ")}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    <span className="font-mono font-semibold text-cyan-700">
                      {pendaftaran.no_pendaftaran}
                    </span>{" "}
                    &bull; Total: {formatRupiah(pendaftaran.total_bayar)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={pendaftaran.status_verifikasi} />
                <StatusBadge status={pendaftaran.status_pembayaran} />
              </div>
            </Link>
          )}
        </section>
      </div>

      {/* Right Rail Column (4 cols) */}
      <div className="space-y-5 lg:col-span-4">
        <section className="rounded-2xl bg-[#1e293b] p-5 text-white shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-2.5 py-1 text-[11px] font-bold text-cyan-300">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {pendaftaran ? pendaftaran.no_pendaftaran : "Calon Siswa Baru"}
            </span>
          </div>

          <h2 className="mt-3 text-lg font-extrabold leading-snug text-white">
            {pendaftaran
              ? pendaftaran.detail_pendaftaran[0]?.jurusan.nama_jurusan ??
                "Pendaftaran Aktif"
              : "Mulai Pendaftaran SMK"}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {pendaftaran
              ? `Verifikasi: ${pendaftaran.status_verifikasi} • Pembayaran: ${pendaftaran.status_pembayaran}.`
              : "Tonton video profil jurusan dan pilih maksimal 2 jurusan keahlian."}
          </p>

          <Link
            href={flow.nextStepHref}
            className="btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold"
          >
            {flow.nextStepLabel}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1e293b]">
              Persyaratan Berkas
            </h2>
            <Link
              href={flow.hasPendaftaran ? "/daftar/berkas" : "/daftar/jurusan"}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-50 text-cyan-700 transition hover:bg-cyan-100"
              aria-label="Kelola berkas"
            >
              <FileUp className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {persyaratanList.map((req) => {
              const uploaded = berkasMap.get(req.id);
              return (
                <Link
                  key={req.id}
                  href={flow.hasPendaftaran ? "/daftar/berkas" : "/daftar/jurusan"}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-cyan-300"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#1e293b]">
                      {req.nama}{" "}
                      {!req.wajib && (
                        <span className="font-normal text-slate-400">
                          (Opsional)
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {uploaded
                        ? formatTanggal(uploaded.uploaded_at)
                        : `${req.format.toUpperCase()} • Maks ${req.ukuran_maks_mb}MB`}
                    </p>
                  </div>
                  {uploaded ? (
                    <StatusBadge status={uploaded.status_validasi} />
                  ) : (
                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                      Kosong
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
