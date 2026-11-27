import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  CreditCard,
  FileCheck2,
  GraduationCap,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AdminCalendarWidget } from "@/components/admin/AdminCalendarWidget";
import {
  REQUIRED_BERKAS,
  formatRupiah,
  formatTanggal,
  normalizeJenisBerkas,
} from "@/lib/spmb";

const JALUR_ICON_TONES = [
  "bg-amber-50 text-amber-700",
  "bg-cyan-50 text-cyan-700",
  "bg-indigo-50 text-indigo-700",
];

const SHORT_DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export default async function AdminDashboardPage() {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const sevenDaysAgo = new Date(startOfToday);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [
    jalurAktif,
    totalKuotaProdi,
    statusGroups,
    jalurVerifCounts,
    recent7DaysRows,
    pendingBerkasList,
    pendingPaymentList,
    latestPendaftaran,
    latestPembayaran,
  ] = await Promise.all([
    prisma.jalurSeleksi.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
      take: 3,
    }),
    prisma.programStudi.aggregate({
      where: { is_aktif: true },
      _sum: { kuota: true },
    }),
    prisma.pendaftaran.groupBy({
      by: ["status_pendaftaran"],
      _count: { id: true },
    }),
    prisma.pendaftaran.groupBy({
      by: ["jalur_id"],
      where: {
        status_pendaftaran: { in: ["terverifikasi", "selesai_seleksi"] },
      },
      _count: { id: true },
    }),
    prisma.pendaftaran.findMany({
      where: { tanggal_daftar: { gte: sevenDaysAgo } },
      select: { tanggal_daftar: true },
    }),
    prisma.berkasPendaftar.findMany({
      where: { status_validasi: "menunggu" },
      include: {
        pendaftaran: {
          select: {
            id: true,
            no_pendaftaran: true,
            pendaftar: { select: { nama_lengkap: true } },
          },
        },
      },
      orderBy: { uploaded_at: "desc" },
      take: 4,
    }),
    prisma.pembayaran.findMany({
      where: {
        status_bayar: "pending",
        bukti_bayar_path: { not: null },
      },
      include: {
        pendaftaran: {
          select: {
            id: true,
            no_pendaftaran: true,
            pendaftar: { select: { nama_lengkap: true } },
          },
        },
      },
      orderBy: { created_at: "desc" },
      take: 4,
    }),
    prisma.pendaftaran.findMany({
      include: {
        pendaftar: {
          select: {
            nama_lengkap: true,
            user: { select: { email: true } },
          },
        },
        jalur_seleksi: { select: { nama_jalur: true } },
        program_studi: { select: { jenjang: true, nama_prodi: true } },
        berkas_pendaftar: true,
      },
      orderBy: { tanggal_daftar: "desc" },
      take: 4,
    }),
    prisma.pembayaran.findMany({
      include: {
        pendaftaran: {
          select: { id: true, no_pendaftaran: true },
        },
      },
      orderBy: { created_at: "desc" },
      take: 4,
    }),
  ]);

  const totalKuota = totalKuotaProdi._sum.kuota ?? 0;
  const verifMap = new Map(
    jalurVerifCounts.map((row) => [row.jalur_id, row._count.id]),
  );

  const statusCountMap = new Map(
    statusGroups.map((row) => [row.status_pendaftaran, row._count.id]),
  );
  const totalPendaftar = statusGroups.reduce((sum, r) => sum + r._count.id, 0);

  // Build 7-day chart buckets from tanggal_daftar
  const dayBuckets: { label: string; count: number; isToday: boolean }[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - offset);
    const nextD = new Date(d);
    nextD.setDate(nextD.getDate() + 1);

    const count = recent7DaysRows.filter((row) => {
      const t = row.tanggal_daftar.getTime();
      return t >= d.getTime() && t < nextD.getTime();
    }).length;

    dayBuckets.push({
      label: SHORT_DAYS[d.getDay()],
      count,
      isToday: offset === 0,
    });
  }

  const maxDayCount = Math.max(1, ...dayBuckets.map((b) => b.count));
  const todayCount = dayBuckets[dayBuckets.length - 1]?.count ?? 0;
  const weekCount = recent7DaysRows.length;

  // Combine verification queue items
  const verificationQueue = [
    ...pendingBerkasList.map((b) => ({
      key: `berkas-${b.id}`,
      href: `/admin/pendaftaran/${b.pendaftaran.id}`,
      title:
        b.pendaftaran.pendaftar.nama_lengkap || b.pendaftaran.no_pendaftaran,
      subtitle: `Berkas: ${b.jenis_berkas.replaceAll("_", " ")} (${b.pendaftaran.no_pendaftaran})`,
      type: "berkas" as const,
    })),
    ...pendingPaymentList.map((pay) => ({
      key: `pay-${pay.id}`,
      href: `/admin/pendaftaran/${pay.pendaftaran.id}`,
      title: pay.pendaftaran.pendaftar.nama_lengkap || pay.kode_invoice,
      subtitle: `Pembayaran: ${pay.kode_invoice} (${formatRupiah(pay.jumlah_bayar)})`,
      type: "pembayaran" as const,
    })),
  ].slice(0, 5);

  const statusSummaryChips = [
    { key: "draft", label: "Draft" },
    { key: "menunggu_pembayaran", label: "Menunggu Bayar" },
    { key: "menunggu_verifikasi", label: "Verifikasi" },
    { key: "terverifikasi", label: "Terverifikasi" },
    { key: "selesai_seleksi", label: "Selesai" },
    { key: "ditolak", label: "Ditolak" },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left/Center Main Column (8 cols) */}
      <div className="space-y-5 lg:col-span-8">
        {/* Row 1: 3 Card Jalur Seleksi Aktif */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1e293b]">
              Jalur Seleksi Aktif
            </h2>
            <Link
              href="/admin/master"
              className="text-xs font-semibold text-cyan-700 underline hover:text-cyan-900"
            >
              Kelola Master
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            {jalurAktif.map((jalur, idx) => {
              const used = verifMap.get(jalur.id) ?? 0;
              const sisaKuota = Math.max(0, totalKuota - used);

              return (
                <Link
                  key={jalur.id}
                  href={`/admin/pendaftaran?jalur=${jalur.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-cyan-300"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        JALUR_ICON_TONES[idx % JALUR_ICON_TONES.length]
                      }`}
                    >
                      <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-[#1e293b] group-hover:text-cyan-700">
                        {jalur.nama_jalur}
                      </h3>
                      <p className="text-[11px] font-medium text-slate-400">
                        Sisa kuota: {sisaKuota} kursi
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
              );
            })}
          </div>
        </section>

        {/* Row 2: Weekly Bar Chart + Antrian Verifikasi */}
        <div className="grid gap-5 md:grid-cols-2">
          {/* Chart: Pendaftar Masuk per Hari */}
          <section className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1e293b]">
                  Pendaftar Masuk per Hari
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  <span className="font-bold text-cyan-700">
                    {weekCount} pendaftar
                  </span>{" "}
                  dalam 7 hari terakhir
                </p>
              </div>
              <span className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                Mingguan
              </span>
            </div>

            <div className="mt-6 flex h-44 items-end justify-between gap-2.5 px-1">
              {dayBuckets.map((bucket, idx) => {
                const heightPct =
                  bucket.count === 0
                    ? 10
                    : Math.max(
                        20,
                        Math.round((bucket.count / maxDayCount) * 100),
                      );

                return (
                  <div
                    key={idx}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <span className="text-[10px] font-bold text-slate-400">
                      {bucket.count}
                    </span>
                    <div className="flex h-28 w-full items-end justify-center">
                      <div
                        className={`w-3.5 rounded-full transition-all ${
                          bucket.isToday
                            ? "bg-gradient-to-t from-[#0891b2] to-[#22d3ee]"
                            : bucket.count > 0
                              ? "bg-[#1e293b]"
                              : "bg-slate-200"
                        }`}
                        style={{ height: `${heightPct}%` }}
                        title={`${bucket.label}: ${bucket.count} pendaftar`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                      {bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* List: Antrian Verifikasi */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1e293b]">
                Antrian Verifikasi
              </h2>
              <Link
                href="/admin/verifikasi"
                className="text-xs font-semibold text-cyan-700 underline hover:text-cyan-900"
              >
                Semua
              </Link>
            </div>

            {verificationQueue.length === 0 ? (
              <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">
                Tidak ada berkas atau pembayaran yang menunggu verifikasi.
              </div>
            ) : (
              <div className="space-y-2.5">
                {verificationQueue.map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-cyan-300 hover:bg-cyan-50/30"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          item.type === "berkas"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-cyan-50 text-cyan-700"
                        }`}
                      >
                        {item.type === "berkas" ? (
                          <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1e293b]">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Row 3: List Pendaftaran Terbaru */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#1e293b]">
              Pendaftaran Terbaru
            </h2>
            <Link
              href="/admin/pendaftaran"
              className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
            >
              Semua Pendaftaran
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {latestPendaftaran.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center text-sm text-slate-500">
              Belum ada pendaftar yang masuk.
            </div>
          ) : (
            <div className="space-y-3">
              {latestPendaftaran.map((p) => {
                const uploadedCount = REQUIRED_BERKAS.filter((req) =>
                  p.berkas_pendaftar.some(
                    (b) => normalizeJenisBerkas(b.jenis_berkas) === req.key,
                  ),
                ).length;
                const pct = Math.round(
                  (uploadedCount / REQUIRED_BERKAS.length) * 100,
                );
                const radius = 16;
                const circumference = 2 * Math.PI * radius;
                const offset = circumference - (pct / 100) * circumference;

                return (
                  <Link
                    key={p.id}
                    href={`/admin/pendaftaran/${p.id}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/50 px-4 py-3.5 transition hover:border-cyan-300 hover:bg-white"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1e293b] text-cyan-300">
                        <Users className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1e293b]">
                          {p.pendaftar.nama_lengkap || p.pendaftar.user.email}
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
        {/* Top Dark Summary Card */}
        <section className="rounded-2xl bg-[#1e293b] p-5 text-white shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-cyan-500/20 px-3 py-1 text-[11px] font-bold text-cyan-300">
              Ringkasan Pendaftar
            </span>
            <span className="text-xs font-semibold text-slate-300">
              Total: {totalPendaftar}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-700/80 bg-slate-800/70 p-3">
              <span className="block text-[11px] text-slate-400">Hari Ini</span>
              <span className="mt-0.5 block text-2xl font-extrabold text-cyan-300">
                {todayCount}
              </span>
            </div>
            <div className="rounded-xl border border-slate-700/80 bg-slate-800/70 p-3">
              <span className="block text-[11px] text-slate-400">
                7 Hari Terakhir
              </span>
              <span className="mt-0.5 block text-2xl font-extrabold text-white">
                {weekCount}
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
            {statusSummaryChips.map((chip) => (
              <div
                key={chip.key}
                className="rounded-lg bg-slate-800/60 px-2.5 py-1.5 text-center"
              >
                <span className="block text-[10px] text-slate-400">
                  {chip.label}
                </span>
                <span className="font-bold text-white">
                  {statusCountMap.get(chip.key) ?? 0}
                </span>
              </div>
            ))}
          </div>

          <Link
            href="/admin/pendaftaran"
            className="btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold"
          >
            Kelola Pendaftaran
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>

        {/* Calendar Widget */}
        <AdminCalendarWidget
          periods={jalurAktif.map((j) => ({
            nama_jalur: j.nama_jalur,
            tanggal_buka: j.tanggal_buka,
            tanggal_tutup: j.tanggal_tutup,
          }))}
        />

        {/* Pembayaran Terbaru */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1e293b]">
              Pembayaran Terbaru
            </h2>
            <Link
              href="/admin/pembayaran"
              className="text-xs font-semibold text-cyan-700 underline hover:text-cyan-900"
            >
              Semua
            </Link>
          </div>

          {latestPembayaran.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500">
              Belum ada transaksi pembayaran.
            </div>
          ) : (
            <div className="space-y-2.5">
              {latestPembayaran.map((pay) => (
                <Link
                  key={pay.id}
                  href={`/admin/pendaftaran/${pay.pendaftaran.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-cyan-300"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-bold text-[#1e293b]">
                      {pay.kode_invoice}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatTanggal(pay.waktu_bayar ?? pay.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={pay.status_bayar} />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
