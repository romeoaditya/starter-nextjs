"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Filter, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah, formatTanggal } from "@/lib/spmb";

export interface PendaftaranAdminRow {
  id: number;
  no_pendaftaran: string;
  nama: string;
  email: string;
  asal_sekolah: string;
  jurusan_summary: string;
  total_bayar: number;
  status_verifikasi: string;
  status_pembayaran: string;
  tanggal_daftar: string;
}

export function PendaftaranTableClient({
  rows,
  jurusanOptions,
  initialFilters,
}: {
  rows: PendaftaranAdminRow[];
  jurusanOptions: { id: number; nama_jurusan: string }[];
  initialFilters: { q: string; status: string; jurusan: string };
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialFilters.q);
  const [status, setStatus] = useState(initialFilters.status);
  const [jurusan, setJurusan] = useState(initialFilters.jurusan);

  function applyFilter(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    if (jurusan) params.set("jurusan", jurusan);
    const qs = params.toString();
    router.push(qs ? `/admin/pendaftaran?${qs}` : "/admin/pendaftaran");
  }

  function resetFilter() {
    setQ("");
    setStatus("");
    setJurusan("");
    router.push("/admin/pendaftaran");
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={applyFilter}
        className="flex flex-wrap items-center gap-3"
      >
        <div className="relative min-w-60 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari no. pendaftaran, nama, atau email..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-700 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
        >
          <option value="">Semua Status Verifikasi</option>
          <option value="Menunggu">Menunggu</option>
          <option value="Terverifikasi">Terverifikasi</option>
          <option value="Ditolak">Ditolak</option>
        </select>

        <select
          value={jurusan}
          onChange={(e) => setJurusan(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
        >
          <option value="">Semua Jurusan</option>
          {jurusanOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.nama_jurusan}
            </option>
          ))}
        </select>

        <Button type="submit" variant="primary" size="sm" className="gap-1.5">
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
          Filter
        </Button>
        {(q || status || jurusan) && (
          <button
            type="button"
            onClick={resetFilter}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset
          </button>
        )}
      </form>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <Users className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h3 className="mt-3 text-base font-bold text-[#1e293b]">
            Belum Ada Data Pendaftaran
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Data pendaftaran yang cocok dengan pencarian Anda tidak ditemukan.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">No. Daftar</th>
                  <th className="px-5 py-3.5">Calon Murid</th>
                  <th className="px-5 py-3.5">Jurusan</th>
                  <th className="px-5 py-3.5">Biaya</th>
                  <th className="px-5 py-3.5">Verifikasi</th>
                  <th className="px-5 py-3.5">Pembayaran</th>
                  <th className="px-5 py-3.5 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs font-bold text-cyan-700">
                        {row.no_pendaftaran}
                      </span>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatTanggal(row.tanggal_daftar)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#1e293b]">{row.nama}</p>
                      <p className="text-xs text-slate-500">
                        {row.asal_sekolah}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                      {row.jurusan_summary}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-bold text-[#1e293b]">
                      {formatRupiah(row.total_bayar)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={row.status_verifikasi} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={row.status_pembayaran} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/pendaftaran/${row.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b] hover:border-cyan-400 hover:bg-cyan-50"
                      >
                        Detail
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
