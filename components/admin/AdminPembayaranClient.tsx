"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah, formatTanggal } from "@/lib/spmb";

export interface AdminPembayaranRow {
  id: number;
  pendaftaran_id: number;
  no_pendaftaran: string;
  nama_pendaftar: string;
  kode_invoice: string;
  jumlah_bayar: number;
  metode_pembayaran: string;
  bukti_bayar_path: string | null;
  status_bayar: string;
  waktu_bayar: string | null;
  created_at: string;
}

export function AdminPembayaranClient({
  rows,
}: {
  rows: AdminPembayaranRow[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleConfirm(id: number, statusBayar: "lunas" | "gagal") {
    setError("");
    setSuccess("");
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/pembayaran/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status_bayar: statusBayar }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Gagal memperbarui pembayaran.");
        return;
      }
      setSuccess(data?.message || "Status pembayaran diperbarui.");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Invoice</th>
                <th className="px-5 py-3.5">Pendaftar</th>
                <th className="px-5 py-3.5">Nominal</th>
                <th className="px-5 py-3.5">Bukti</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    Belum ada transaksi pembayaran.
                  </td>
                </tr>
              ) : (
                rows.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-[#1e293b]">
                        {pay.kode_invoice}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatTanggal(pay.waktu_bayar ?? pay.created_at)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/admin/pendaftaran/${pay.pendaftaran_id}`}
                        className="font-semibold text-[#1e293b] hover:text-cyan-700 hover:underline"
                      >
                        {pay.nama_pendaftar}
                      </Link>
                      <p className="font-mono text-xs text-cyan-700">
                        {pay.no_pendaftaran}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#1e293b]">
                        {formatRupiah(pay.jumlah_bayar)}
                      </p>
                      <p className="text-[11px] capitalize text-slate-400">
                        {pay.metode_pembayaran}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      {pay.bukti_bayar_path ? (
                        <a
                          href={pay.bukti_bayar_path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
                        >
                          Lihat bukti
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Belum diunggah
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={pay.status_bayar} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {pay.status_bayar === "pending" && pay.bukti_bayar_path && (
                          <Button
                            type="button"
                            size="sm"
                            loading={busyId === pay.id}
                            onClick={() => void handleConfirm(pay.id, "lunas")}
                          >
                            Konfirmasi Lunas
                          </Button>
                        )}
                        <Link
                          href={`/admin/pendaftaran/${pay.pendaftaran_id}`}
                          className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-cyan-400 hover:text-cyan-700"
                        >
                          Detail
                        </Link>
                      </div>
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
