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
  UserRound,
} from "lucide-react";
import { getCurrentPendaftar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  REQUIRED_BERKAS,
  formatRupiah,
  formatTanggal,
  isBiodataComplete,
  normalizeJenisBerkas,
} from "@/lib/spmb";

const JALUR_CARD_ACCENTS = [
  "bg-amber-50 text-amber-700",
  "bg-cyan-50 text-cyan-700",
  "bg-indigo-50 text-indigo-700",
];

export default async function DaftarDashboardPage() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    redirect("/login");
  }

  const [jalurAktif, pendaftaranList] = await Promise.all([
    prisma.jalurSeleksi.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
      take: 3,
    }),
    prisma.pendaftaran.findMany({
      where: { pendaftar_id: ctx.pendaftar.id },
      include: {
        jalur_seleksi: true,
        program_studi: true,
        berkas_pendaftar: {
          orderBy: { uploaded_at: "desc" },
        },
      },
      orderBy: { tanggal_daftar: "desc" },
    }),
  ]);

  const latest = pendaftaranList[0];
  const biodataReady = isBiodataComplete(ctx.pendaftar);
  const jalurReady = pendaftaranList.length > 0;
  const uploadedTypes = new Set(
    (latest?.berkas_pendaftar ?? []).map((b) =>
      normalizeJenisBerkas(b.jenis_berkas),
    ),
  );
  const uploadedCount = REQUIRED_BERKAS.filter((req) =>
    uploadedTypes.has(req.key),
  ).length;
  const berkasPercent = Math.round(
    (uploadedCount / REQUIRED_BERKAS.length) * 100,
  );

  const stageBars = [
    { label: "Biodata", pct: biodataReady ? 100 : 25, done: biodataReady },
    { label: "Jalur", pct: jalurReady ? 100 : 15, done: jalurReady },
    {
      label: "Berkas",
      pct: Math.max(15, berkasPercent),
      done: berkasPercent === 100,
    },
    {
      label: "Verifikasi",
      pct:
        latest?.status_pendaftaran === "terverifikasi" ||
        latest?.status_pendaftaran === "selesai_seleksi"
          ? 100
          : latest?.status_pendaftaran === "menunggu_verifikasi"
            ? 65
            : 15,
      done:
        latest?.status_pendaftaran === "terverifikasi" ||
        latest?.status_pendaftaran === "selesai_seleksi",
    },
    {
      label: "Seleksi",
      pct: latest?.status_pendaftaran === "selesai_seleksi" ? 100 : 15,
      done: latest?.status_pendaftaran === "selesai_seleksi",
    },
  ];

  const completedStepsCount = [
    biodataReady,
    jalurReady,
    berkasPercent === 100,
    latest?.status_pendaftaran === "selesai_seleksi",
  ].filter(Boolean).length;

  const quickActions = [
    {
      title: "Lengkapi Biodata",
      subtitle: biodataReady
        ? "Data sudah lengkap"
        : "NIK, NISN & asal sekolah",
      href: "/daftar/biodata",
      icon: UserRound,
      tone: "bg-amber-50 text-amber-700",
      locked: false,
    },
    {
      title: "Pilih Jalur & Prodi",
      subtitle: !biodataReady
        ? "Selesaikan biodata dahulu"
        : jalurReady
          ? `${pendaftaranList.length} pendaftaran aktif`
          : "Tentukan tujuan prodi",
      href: "/daftar/pilih-jalur",
      icon: Route,
      tone: "bg-cyan-50 text-cyan-700",
      locked: !biodataReady,
    },
    {
      title: "Unggah Berkas",
      subtitle: !jalurReady
        ? "Pilih jalur & prodi dahulu"
        : `${uploadedCount} dari ${REQUIRED_BERKAS.length} file terunggah`,
      href: "/daftar/berkas",
      icon: FileUp,
      tone: "bg-emerald-50 text-emerald-700",
      locked: !biodataReady || !jalurReady,
    },
    {
      title: "Pembayaran",
      subtitle:
        uploadedCount < REQUIRED_BERKAS.length || !jalurReady
          ? "Lengkapi 4 berkas dahulu"
          : latest
            ? formatRupiah(latest.jalur_seleksi.biaya_pendaftaran)
            : "Biaya pendaftaran",
      href: "/daftar/pembayaran",
      icon: CreditCard,
      tone: "bg-amber-50 text-amber-700",
      locked:
        !biodataReady || !jalurReady || uploadedCount < REQUIRED_BERKAS.length,
    },
    {
      title: "Status Seleksi",
      subtitle: !jalurReady
        ? "Pilih jalur & prodi dahulu"
        : latest
          ? latest.no_pendaftaran
          : "Pantau hasil verifikasi",
      href: "/daftar/status",
      icon: ClipboardCheck,
      tone: "bg-indigo-50 text-indigo-700",
      locked: !biodataReady || !jalurReady,
    },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left/Center Main Area (8 cols) */}
      <div className="space-y-5 lg:col-span-8">
        {/* Row 1: Jalur Seleksi Aktif (3 cards like "New Courses") */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1e293b]">
              Jalur Seleksi Aktif
            </h2>
            <Link
              href={biodataReady ? "/daftar/pilih-jalur" : "/daftar/biodata"}
              className="text-xs font-semibold text-cyan-700 underline hover:text-cyan-900"
            >
              {biodataReady
                ? jalurReady
                  ? "Lihat Pilihan"
                  : "Pilih Jalur"
                : "Isi Biodata Dahulu"}
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            {jalurAktif.map((jalur, idx) => (
              <Link
                key={jalur.id}
                href={biodataReady ? "/daftar/pilih-jalur" : "/daftar/biodata"}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-cyan-300"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      JALUR_CARD_ACCENTS[idx % JALUR_CARD_ACCENTS.length]
                    }`}
                  >
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-[#1e293b] group-hover:text-cyan-700">
                      {jalur.nama_jalur}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400">
                      {jalur.kode_jalur}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-[11px]">
                  <div>
                    <span className="block text-slate-400">Biaya</span>
                    <span className="font-bold text-[#1e293b]">
                      {formatRupiah(jalur.biaya_pendaftaran)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Tutup</span>
                    <span className="font-semibold text-slate-700">
                      {formatTanggal(jalur.tanggal_tutup)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Row 2: Progress Chart Card + Quick Steps List Card */}
        <div className="grid gap-5 md:grid-cols-2">
          {/* Left Card: Progres Tahapan (mirrors "Hours Activity") */}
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

          {/* Right Card: Langkah Pendaftaran (mirrors "Daily Schedule") */}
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
                      <Lock
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    </div>
                  );
                }

                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-cyan-300 hover:bg-cyan-50/30"
                  >
                    <div className="flex items-center gap-3 min-w-0">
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
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Row 3: Pendaftaran Anda (mirrors "Course You're Taking") */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#1e293b]">
              Pendaftaran Aktif Anda
            </h2>
            <Link
              href={
                !biodataReady
                  ? "/daftar/biodata"
                  : latest
                    ? "/daftar/status"
                    : "/daftar/pilih-jalur"
              }
              className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
            >
              {!biodataReady
                ? "Isi Biodata Dahulu"
                : latest
                  ? "Lihat Status"
                  : "Buat Pendaftaran"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {pendaftaranList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-6 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Belum ada pilihan jalur &amp; program studi
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Lengkapi biodata dan pilih jalur seleksi untuk mendapatkan nomor
                pendaftaran.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendaftaranList.map((p) => {
                const count = REQUIRED_BERKAS.filter((req) =>
                  p.berkas_pendaftar.some(
                    (b) => normalizeJenisBerkas(b.jenis_berkas) === req.key,
                  ),
                ).length;
                const pct = Math.round((count / REQUIRED_BERKAS.length) * 100);
                const radius = 16;
                const circumference = 2 * Math.PI * radius;
                const offset = circumference - (pct / 100) * circumference;

                return (
                  <Link
                    key={p.id}
                    href="/daftar/status"
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/50 px-4 py-3.5 transition hover:border-cyan-300 hover:bg-white"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1e293b] text-cyan-300">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1e293b]">
                          {p.program_studi.jenjang} {p.program_studi.nama_prodi}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          <span className="font-mono font-semibold text-cyan-700">
                            {p.no_pendaftaran}
                          </span>{" "}
                          &bull; {p.jalur_seleksi.nama_jalur}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <StatusBadge status={p.status_pendaftaran} />

                      <div className="flex items-center gap-2">
                        <svg
                          className="h-10 w-10 -rotate-90"
                          viewBox="0 0 40 40"
                          aria-hidden="true"
                        >
                          <circle
                            cx="20"
                            cy="20"
                            r={radius}
                            fill="none"
                            stroke="#e2e8f0"
                            strokeWidth="4"
                          />
                          <circle
                            cx="20"
                            cy="20"
                            r={radius}
                            fill="none"
                            stroke="#06b6d4"
                            strokeWidth="4"
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="text-xs font-bold text-[#1e293b]">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Right Rail Column (4 cols) */}
      <div className="space-y-5 lg:col-span-4">
        {/* Top Dark Card (mirrors "Go Premium") */}
        <section className="rounded-2xl bg-[#1e293b] p-5 text-white shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-2.5 py-1 text-[11px] font-bold text-cyan-300">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {latest ? latest.no_pendaftaran : "Pendaftar Baru"}
            </span>
          </div>

          <h2 className="mt-3 text-lg font-extrabold leading-snug text-white">
            {latest
              ? `${latest.program_studi.jenjang} ${latest.program_studi.nama_prodi}`
              : "Mulai Pendaftaran Anda"}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {latest
              ? `Status saat ini: ${latest.status_pendaftaran.replaceAll("_", " ")}. Lengkapi berkas untuk lanjut ke tahap verifikasi.`
              : "Lengkapi biodata lalu pilih jalur seleksi dan program studi pilihan Anda."}
          </p>

          <Link
            href={
              !biodataReady
                ? "/daftar/biodata"
                : !jalurReady
                  ? "/daftar/pilih-jalur"
                  : berkasPercent < 100
                    ? "/daftar/berkas"
                    : "/daftar/status"
            }
            className="btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold"
          >
            {!biodataReady
              ? "Isi Biodata Sekarang"
              : !jalurReady
                ? "Pilih Jalur & Prodi"
                : berkasPercent < 100
                  ? "Lengkapi Berkas"
                  : "Pantau Status"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>

        {/* Bottom List Card: Kelengkapan Berkas (mirrors "Assignments") */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1e293b]">
              Kelengkapan Berkas
            </h2>
            <Link
              href={
                !biodataReady
                  ? "/daftar/biodata"
                  : !jalurReady
                    ? "/daftar/pilih-jalur"
                    : "/daftar/berkas"
              }
              className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-50 text-cyan-700 transition hover:bg-cyan-100"
              aria-label="Kelola berkas"
            >
              <FileUp className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {REQUIRED_BERKAS.map((req) => {
              const uploaded = latest?.berkas_pendaftar.find(
                (b) => normalizeJenisBerkas(b.jenis_berkas) === req.key,
              );

              return (
                <Link
                  key={req.key}
                  href={
                    !biodataReady
                      ? "/daftar/biodata"
                      : !jalurReady
                        ? "/daftar/pilih-jalur"
                        : "/daftar/berkas"
                  }
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-cyan-300"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#1e293b]">
                      {req.label}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {uploaded
                        ? formatTanggal(uploaded.uploaded_at)
                        : "Belum diunggah"}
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
