import Link from "next/link";
import { ArrowRight, Award } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PASSING_GRADE_NILAI } from "@/lib/nilai";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function AdminNilaiPage() {
  const list = await prisma.pendaftaran.findMany({
    where: {
      status_pendaftaran: {
        in: ["terverifikasi", "selesai_seleksi"],
      },
    },
    include: {
      pendaftar: {
        select: {
          nama_lengkap: true,
          user: { select: { email: true } },
        },
      },
      jalur_seleksi: { select: { nama_jalur: true } },
      program_studi: { select: { jenjang: true, nama_prodi: true } },
      nilai_seleksi: true,
    },
    orderBy: { tanggal_daftar: "desc" },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-200 bg-cyan-50/70 px-5 py-3.5 text-sm text-[#1e293b]">
        <div className="flex items-center gap-2.5">
          <Award className="h-4 w-4 text-cyan-700" aria-hidden="true" />
          <span className="font-medium">
            Kelulusan ditentukan otomatis saat 3 komponen nilai lengkap:
            Nilai Akhir{" "}
            <strong className="font-bold text-emerald-700">
              &ge; {PASSING_GRADE_NILAI} = Lulus
            </strong>
            , di bawah {PASSING_GRADE_NILAI} ={" "}
            <strong className="font-bold text-rose-700">Tidak Lulus</strong>.
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Pendaftar</th>
              <th className="px-5 py-3.5">Jalur &amp; Prodi</th>
              <th className="px-5 py-3.5 text-center">Rapor</th>
              <th className="px-5 py-3.5 text-center">CBT</th>
              <th className="px-5 py-3.5 text-center">Wawancara</th>
              <th className="px-5 py-3.5 text-center">Nilai Akhir</th>
              <th className="px-5 py-3.5">Kelulusan</th>
              <th className="px-5 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-10 text-center text-sm text-slate-500"
                >
                  Belum ada peserta berstatus Terverifikasi atau Selesai Seleksi.
                </td>
              </tr>
            ) : (
              list.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#1e293b]">
                      {p.pendaftar.nama_lengkap || p.pendaftar.user.email}
                    </p>
                    <p className="font-mono text-xs text-cyan-700">
                      {p.no_pendaftaran}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-700">
                      {p.program_studi.jenjang} {p.program_studi.nama_prodi}
                    </p>
                    <p className="text-xs text-slate-400">
                      {p.jalur_seleksi.nama_jalur}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-center font-mono text-xs">
                    {p.nilai_seleksi?.nilai_rapor ?? "-"}
                  </td>
                  <td className="px-5 py-3.5 text-center font-mono text-xs">
                    {p.nilai_seleksi?.nilai_ujian_cbt ?? "-"}
                  </td>
                  <td className="px-5 py-3.5 text-center font-mono text-xs">
                    {p.nilai_seleksi?.nilai_wawancara ?? "-"}
                  </td>
                  <td className="px-5 py-3.5 text-center font-mono text-sm font-extrabold text-[#1e293b]">
                    {p.nilai_seleksi?.nilai_akhir !== null &&
                    p.nilai_seleksi?.nilai_akhir !== undefined
                      ? p.nilai_seleksi.nilai_akhir.toFixed(2)
                      : "-"}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={p.status_kelulusan} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/admin/pendaftaran/${p.id}`}
                      className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
                    >
                      Kelola Nilai
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
    </div>
  );
}
