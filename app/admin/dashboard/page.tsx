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
import { formatRupiah, formatTanggal } from "@/lib/spmb";

export const dynamic = "force-dynamic";

const JURUSAN_ICON_TONES = [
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
    now.getDate()
  );
  const sevenDaysAgo = new Date(startOfToday);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [
    jurusanAktif,
    totalKuotaJurusan,
    verifikasiGroups,
    pembayaranGroups,
    recent7DaysRows,
    pendingBerkasList,
    latestPendaftaran,
    latestPaid,
  ] = await Promise.all([
    prisma.jurusan.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
      take: 3,
      include: {
        _count: {
          select: { detail_pendaftaran: true },
        },
      },
    }),
    prisma.jurusan.aggregate({
      where: { is_aktif: true },
      _sum: { kuota: true },
    }),
    prisma.pendaftaran.groupBy({
      by: ["status_verifikasi"],
      _count: { id: true },
    }),
    prisma.pendaftaran.groupBy({
      by: ["status_pembayaran"],
      _count: { id: true },
    }),
    prisma.pendaftaran.findMany({
      where: { created_at: { gte: sevenDaysAgo } },
      select: { created_at: true },
    }),
    prisma.berkasPendaftaran.findMany({
      where: { status_validasi: "Menunggu" },
      include: {
        persyaratan: { select: { nama: true } },
        pendaftaran: {
          select: {
            id: true,
            no_pendaftaran: true,
            user: { select: { nama: true } },
          },
        },
      },
      orderBy: { uploaded_at: "desc" },
      take: 5,
    }),
    prisma.pendaftaran.findMany({
      include: {
        user: { select: { nama: true, email: true } },
        detail_pendaftaran: {
          orderBy: { pilihan_ke: "asc" },
          include: {
            jurusan: { select: { kode_jurusan: true } },
          },
        },
      },
      orderBy: { created_at: "desc" },
      take: 5,
    }),
    prisma.pendaftaran.findMany({
      where: { status_pembayaran: "Sukses" },
      include: {
        user: { select: { nama: true } },
      },
      orderBy: { waktu_bayar: "desc" },
      take: 4,
    }),
  ]);

  const totalPendaftar = verifikasiGroups.reduce(
    (sum, g) => sum + g._count.id,
    0
  );
  const terverifikasiCount =
    verifikasiGroups.find((g) => g.status_verifikasi === "Terverifikasi")
      ?._count.id ?? 0;
  const menungguVerifCount =
    verifikasiGroups.find((g) => g.status_verifikasi === "Menunggu")?._count
      .id ?? 0;
  const ditolakCount =
    verifikasiGroups.find((g) => g.status_verifikasi === "Ditolak")?._count
      .id ?? 0;
  const lunasCount =
    pembayaranGroups.find((g) => g.status_pembayaran === "Sukses")?._count.id ??
    0;

  const totalKuota = totalKuotaJurusan._sum.kuota ?? 0;

  // Hitung distribusi pendaftar 7 hari terakhir
  const dayBuckets: { label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const count = recent7DaysRows.filter((row) => {
      const t = row.created_at;
      return `${t.getFullYear()}-${t.getMonth()}-${t.getDate()}` === key;
    }).length;
    dayBuckets.push({ label: SHORT_DAYS[d.getDay()], count });
  }
  const maxDayCount = Math.max(1, ...dayBuckets.map((b) => b.count));

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      {/* Kolom Kiri Utama */}
      <div className="space-y-6 xl:col-span-8">
        {/* Top 3 Kartu Jurusan Aktif */}
        <section className="grid gap-4 sm:grid-cols-3">
          {jurusanAktif.map((j, idx) => {
            const tone = JURUSAN_ICON_TONES[idx % JURUSAN_ICON_TONES.length];
            return (
              <div
                key={j.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl font-mono text-xs font-extrabold ${tone}`}
                    >
                      {j.kode_jurusan}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      Kuota {j.kuota}
                    </span>
                  </div>
                  <h2 className="mt-3 text-sm font-bold text-[#1e293b]">
                    {j.nama_jurusan}
                  </h2>
                </div>
                <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">Pemilih</span>
                  <span className="text-base font-extrabold text-cyan-700">
                    {j._count.detail_pendaftaran} siswa
                  </span>
                </div>
              </div>
            );
          })}
        </section>

        {/* Ringkasan KPI Banner */}
        <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:grid-cols-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1e293b] text-cyan-300">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Pendaftar</p>
              <p className="text-xl font-extrabold text-[#1e293b]">
                {totalPendaftar}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs text-slate-500">Menunggu Verifikasi</p>
            <p className="text-xl font-extrabold text-amber-600">
              {menungguVerifCount}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Terverifikasi</p>
            <p className="text-xl font-extrabold text-emerald-600">
              {terverifikasiCount}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Lunas / Sukses</p>
            <p className="text-xl font-extrabold text-cyan-700">
              {lunasCount}
              <span className="ml-1.5 text-xs font-medium text-slate-400">
                / {totalKuota} kuota
              </span>
            </p>
          </div>
        </section>

        {/* Grafik Pendaftar 7 Hari Terakhir */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1e293b]">
                Aktivitas Pendaftaran 7 Hari Terakhir
              </h3>
              <p className="text-xs text-slate-500">
                Ditolak berkas saat ini: {ditolakCount} pendaftar
              </p>
            </div>
            <Link
              href="/admin/pendaftaran"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
            >
              Lihat Semua
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-7 items-end gap-3 h-36">
            {dayBuckets.map((bucket, idx) => {
              const heightPct = Math.max(
                8,
                Math.round((bucket.count / maxDayCount) * 100)
              );
              return (
                <div
                  key={`${bucket.label}-${idx}`}
                  className="flex h-full flex-col items-center justify-end gap-2"
                >
                  <span className="text-[11px] font-bold text-[#1e293b]">
                    {bucket.count}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      className="w-full max-w-10 rounded-t-xl bg-cyan-500/90 transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tabel Pendaftaran Terbaru */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#1e293b]">
              <GraduationCap
                className="h-5 w-5 text-cyan-700"
                aria-hidden="true"
              />
              Pendaftaran Terbaru
            </h3>
            <Link
              href="/admin/pendaftaran"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
            >
              Kelola Data
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {latestPendaftaran.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Belum ada pendaftaran masuk.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {latestPendaftaran.map((p) => (
                <Link
                  key={p.id}
                  href={`/admin/pendaftaran/${p.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm hover:bg-slate-50/70 rounded-xl px-2 transition"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-700">
                        {p.no_pendaftaran}
                      </span>
                      <span className="font-semibold text-[#1e293b]">
                        {p.user.nama}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {p.detail_pendaftaran
                        .map((d) => d.jurusan.kode_jurusan)
                        .join(", ")}{" "}
                      · {formatTanggal(p.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={p.status_verifikasi} />
                    <StatusBadge status={p.status_pembayaran} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Kolom Kanan Sidebar */}
      <div className="space-y-6 xl:col-span-4">
        <AdminCalendarWidget />

        {/* Antrean Verifikasi Berkas */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#1e293b]">
              <FileCheck2
                className="h-4 w-4 text-amber-600"
                aria-hidden="true"
              />
              Antrean Verifikasi Berkas
            </h3>
            <Link
              href="/admin/verifikasi"
              className="text-xs font-semibold text-cyan-700 hover:underline"
            >
              Semua
            </Link>
          </div>

          {pendingBerkasList.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Tidak ada berkas berstatus Menunggu.
            </p>
          ) : (
            <div className="space-y-2.5">
              {pendingBerkasList.map((b) => (
                <Link
                  key={b.id}
                  href={`/admin/pendaftaran/${b.pendaftaran.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs hover:border-cyan-400 hover:bg-cyan-50/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#1e293b]">
                      {b.pendaftaran.user.nama}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {b.persyaratan.nama}
                    </p>
                  </div>
                  <StatusBadge status={b.status_validasi} />
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Pembayaran Sukses Terbaru */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#1e293b]">
              <CreditCard
                className="h-4 w-4 text-emerald-600"
                aria-hidden="true"
              />
              Pembayaran Lunas Terbaru
            </h3>
          </div>

          {latestPaid.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Belum ada transaksi pembayaran sukses.
            </p>
          ) : (
            <div className="space-y-2.5">
              {latestPaid.map((item) => (
                <Link
                  key={item.id}
                  href={`/admin/pendaftaran/${item.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs hover:border-cyan-400"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#1e293b]">
                      {item.user.nama}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {item.no_pendaftaran}
                    </p>
                  </div>
                  <span className="font-bold text-emerald-700">
                    {formatRupiah(item.total_bayar)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
