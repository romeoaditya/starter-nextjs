import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PublicJurusanGrid } from "@/components/public/PublicJurusanGrid";

export const dynamic = "force-dynamic";

export default async function PublicHomePage() {
  const jurusanList = await prisma.jurusan.findMany({
    where: { is_aktif: true },
    orderBy: { id: "asc" },
  });

  return (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <section className="mx-auto flex max-w-4xl flex-col items-center py-10 text-center">
        <span className="mb-4 inline-flex items-center rounded-full border border-cyan-200 bg-cyan-50 px-3.5 py-1 text-xs font-semibold text-cyan-700">
          SPMB SMK Tunas Media — Tahun Ajaran 2026/2027
        </span>
        <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-slate-800 sm:text-5xl sm:leading-[1.15]">
          Daftar Resmi Tanpa Perlu Datang ke Sekolah
        </h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
          Pelajari profil kompetensi keahlian SMK Tunas Media, pilih maksimal 2
          jurusan, unggah berkas persyaratan, selesaikan pembayaran, dan cetak
          kartu peserta.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href="/login"
            className="btn-primary inline-flex items-center justify-center px-6 py-3 text-sm font-semibold"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center justify-center rounded-[12px] border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Buat Akun Baru
          </Link>
        </div>
      </section>

      <section id="jurusan" className="mt-10 border-t border-slate-200 pt-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-[#1e293b]">
              Kompetensi Keahlian (Jurusan)
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Pilih jurusan untuk melihat detail, video profil, ringkasan, dan rekomendasi terkait.
            </p>
          </div>
          <Link
            href="/daftar/jurusan"
            className="text-xs font-semibold text-cyan-700 hover:underline"
          >
            Buka Portal Pendaftaran &rarr;
          </Link>
        </div>

        <PublicJurusanGrid initialJurusan={jurusanList} />
      </section>
    </main>
  );
}
