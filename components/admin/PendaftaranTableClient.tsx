"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatTanggal } from "@/lib/spmb";

export interface PendaftaranAdminRow {
  id: number;
  no_pendaftaran: string;
  nama_lengkap: string;
  email: string;
  jalur_nama: string;
  prodi_nama: string;
  status_pendaftaran: string;
  status_kelulusan: string;
  tanggal_daftar: string;
}

interface FilterOption {
  id: number;
  nama_jalur: string;
}

const STATUS_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "draft", label: "Draft" },
  { value: "menunggu_pembayaran", label: "Menunggu Pembayaran" },
  { value: "menunggu_verifikasi", label: "Menunggu Verifikasi" },
  { value: "terverifikasi", label: "Terverifikasi" },
  { value: "ditolak", label: "Ditolak" },
  { value: "selesai_seleksi", label: "Selesai Seleksi" },
];

export function PendaftaranTableClient({
  rows,
  jalurOptions,
  initialQuery,
  initialStatus,
  initialJalur,
}: {
  rows: PendaftaranAdminRow[];
  jalurOptions: FilterOption[];
  initialQuery: string;
  initialStatus: string;
  initialJalur: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [jalur, setJalur] = useState(initialJalur);

  function applyFilters(nextQ: string, nextStatus: string, nextJalur: string) {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextStatus) params.set("status", nextStatus);
    if (nextJalur) params.set("jalur", nextJalur);
    const qs = params.toString();
    router.push(qs ? `/admin/pendaftaran?${qs}` : "/admin/pendaftaran");
  }

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    applyFilters(query, status, jalur);
  }

  function handleReset() {
    setQuery("");
    setStatus("");
    setJalur("");
    router.push("/admin/pendaftaran");
  }

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-wrap items-center gap-3"
      >
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            applyFilters(query, e.target.value, jalur);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={jalur}
          onChange={(e) => {
            setJalur(e.target.value);
            applyFilters(query, status, e.target.value);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
        >
          <option value="">Semua Jalur</option>
          {jalurOptions.map((j) => (
            <option key={j.id} value={String(j.id)}>
              {j.nama_jalur}
            </option>
          ))}
        </select>

        <Button type="submit" size="sm">
          Terapkan
        </Button>

        {(query || status || jalur) && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleReset}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
        )}
      </form>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">No. Pendaftaran</th>
                <th className="px-5 py-3.5">Pendaftar</th>
                <th className="px-5 py-3.5">Jalur &amp; Prodi</th>
                <th className="px-5 py-3.5">Tanggal</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Kelulusan</th>
                <th className="px-5 py-3.5 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    Tidak ada data pendaftaran yang sesuai filter.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => router.push(`/admin/pendaftaran/${row.id}`)}
                    className="cursor-pointer transition hover:bg-cyan-50/30"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-cyan-700">
                      {row.no_pendaftaran}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#1e293b]">
                        {row.nama_lengkap}
                      </p>
                      <p className="text-xs text-slate-400">{row.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-700">
                        {row.prodi_nama}
                      </p>
                      <p className="text-xs text-slate-400">{row.jalur_nama}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatTanggal(row.tanggal_daftar)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={row.status_pendaftaran} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={row.status_kelulusan} />
                    </td>
                    <td
                      className="px-5 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link
                        href={`/admin/pendaftaran/${row.id}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-cyan-400 hover:text-cyan-700"
                      >
                        Buka
                        <ArrowRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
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
