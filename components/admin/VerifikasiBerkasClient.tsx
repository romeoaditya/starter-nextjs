"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileCheck2,
  FileX2,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  REQUIRED_BERKAS,
  formatTanggal,
  normalizeJenisBerkas,
} from "@/lib/spmb";

export interface VerifikasiBerkasItem {
  id: number;
  jenis_berkas: string;
  file_path: string;
  status_validasi: string;
  keterangan_tolak: string | null;
  uploaded_at: string;
}

export interface VerifikasiPendaftarRow {
  pendaftaranId: number;
  no_pendaftaran: string;
  nama_lengkap: string;
  email: string;
  jalur_nama: string;
  prodi_nama: string;
  status_pendaftaran: string;
  latestUploadAt: string;
  berkas: VerifikasiBerkasItem[];
}

type FilterTab = "semua" | "menunggu" | "ditolak" | "lengkap";

export function VerifikasiBerkasClient({
  rows,
}: {
  rows: VerifikasiPendaftarRow[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<FilterTab>("semua");
  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<number[]>(() => {
    const firstPending = rows.find((r) =>
      r.berkas.some((b) => b.status_validasi === "menunggu"),
    );
    return firstPending ? [firstPending.pendaftaranId] : [];
  });
  const [rejectingBerkasId, setRejectingBerkasId] = useState<number | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const counts = useMemo(() => {
    let menunggu = 0;
    let ditolak = 0;
    let lengkap = 0;
    for (const r of rows) {
      const hasMenunggu = r.berkas.some(
        (b) => b.status_validasi === "menunggu",
      );
      const hasDitolak = r.berkas.some((b) => b.status_validasi === "ditolak");
      const validCount = r.berkas.filter(
        (b) => b.status_validasi === "valid",
      ).length;
      if (hasMenunggu) menunggu += 1;
      if (hasDitolak) ditolak += 1;
      if (!hasMenunggu && !hasDitolak && validCount >= REQUIRED_BERKAS.length) {
        lengkap += 1;
      }
    }
    return {
      semua: rows.length,
      menunggu,
      ditolak,
      lengkap,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (activeTab === "menunggu") {
        if (!r.berkas.some((b) => b.status_validasi === "menunggu"))
          return false;
      } else if (activeTab === "ditolak") {
        if (!r.berkas.some((b) => b.status_validasi === "ditolak"))
          return false;
      } else if (activeTab === "lengkap") {
        const hasPendingOrReject = r.berkas.some(
          (b) =>
            b.status_validasi === "menunggu" || b.status_validasi === "ditolak",
        );
        const validCount = r.berkas.filter(
          (b) => b.status_validasi === "valid",
        ).length;
        if (hasPendingOrReject || validCount < REQUIRED_BERKAS.length)
          return false;
      }

      if (!q) return true;
      return (
        r.nama_lengkap.toLowerCase().includes(q) ||
        r.no_pendaftaran.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q)
      );
    });
  }, [rows, activeTab, query]);

  function toggleExpand(pendaftaranId: number) {
    setExpandedIds((prev) =>
      prev.includes(pendaftaranId)
        ? prev.filter((id) => id !== pendaftaranId)
        : [...prev, pendaftaranId],
    );
  }

  async function handleVerifyBerkas(
    berkasId: number,
    statusValidasi: "valid" | "ditolak",
    keteranganTolak?: string,
  ) {
    setFeedback(null);
    setBusyKey(`berkas-${berkasId}`);
    try {
      const res = await fetch(`/api/admin/berkas/${berkasId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status_validasi: statusValidasi,
          keterangan_tolak: keteranganTolak ?? "",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error || "Gagal memvalidasi berkas.",
        });
        return;
      }
      setRejectingBerkasId(null);
      setRejectReason("");
      setFeedback({
        type: "success",
        text:
          statusValidasi === "valid"
            ? "Berkas berhasil disetujui."
            : "Berkas ditandai ditolak dengan keterangan.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi gangguan jaringan saat menghubungi server.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: "semua", label: "Semua Pendaftar", count: counts.semua },
    { key: "menunggu", label: "Menunggu Review", count: counts.menunggu },
    { key: "ditolak", label: "Ada Ditolak", count: counts.ditolak },
    { key: "lengkap", label: "Valid Lengkap", count: counts.lengkap },
  ];

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "border-[#1e293b] bg-[#1e293b] text-white shadow-2xs"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#1e293b]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? "bg-cyan-500/20 text-cyan-200"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Table: 1 Pendaftar = 1 Baris (Expandable) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Pendaftar</th>
                <th className="px-5 py-3.5">Jalur &amp; Prodi</th>
                <th className="px-5 py-3.5">Kelengkapan</th>
                <th className="px-5 py-3.5">Ringkasan Validasi</th>
                <th className="px-5 py-3.5">Upload Terakhir</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    {rows.length === 0
                      ? "Belum ada berkas yang diunggah pendaftar."
                      : "Tidak ada pendaftar yang sesuai dengan filter."}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isExpanded = expandedIds.includes(row.pendaftaranId);
                  const totalReq = REQUIRED_BERKAS.length;
                  const uploadedCount = row.berkas.length;
                  const menungguCount = row.berkas.filter(
                    (b) => b.status_validasi === "menunggu",
                  ).length;
                  const validCount = row.berkas.filter(
                    (b) => b.status_validasi === "valid",
                  ).length;
                  const ditolakCount = row.berkas.filter(
                    (b) => b.status_validasi === "ditolak",
                  ).length;
                  const pct = Math.min(
                    100,
                    Math.round((uploadedCount / totalReq) * 100),
                  );

                  const byJenis = new Map<string, VerifikasiBerkasItem>();
                  for (const b of row.berkas) {
                    const key =
                      normalizeJenisBerkas(b.jenis_berkas) ?? b.jenis_berkas;
                    if (!byJenis.has(key)) {
                      byJenis.set(key, b);
                    }
                  }

                  return (
                    <Fragment key={row.pendaftaranId}>
                      <tr
                        onClick={() => toggleExpand(row.pendaftaranId)}
                        className={`cursor-pointer transition hover:bg-slate-50/80 ${
                          isExpanded ? "bg-slate-50/70" : ""
                        }`}
                      >
                        <td className="px-5 py-4">
                          <p className="font-bold text-[#1e293b]">
                            {row.nama_lengkap}
                          </p>
                          <p className="font-mono text-xs font-medium text-cyan-700">
                            {row.no_pendaftaran}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-700">
                            {row.jalur_nama}
                          </p>
                          <p className="text-xs text-slate-500">
                            {row.prodi_nama}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2.5">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-cyan-500 transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-[#1e293b]">
                              {uploadedCount}/{totalReq}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {menungguCount > 0 && (
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                                {menungguCount} Menunggu
                              </span>
                            )}
                            {validCount > 0 && (
                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                {validCount} Valid
                              </span>
                            )}
                            {ditolakCount > 0 && (
                              <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                                {ditolakCount} Ditolak
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          {formatTanggal(row.latestUploadAt)}
                        </td>

                        <td
                          className="px-5 py-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant={isExpanded ? "secondary" : "primary"}
                              onClick={() => toggleExpand(row.pendaftaranId)}
                            >
                              {isExpanded ? (
                                <>
                                  Tutup
                                  <ChevronUp
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </>
                              ) : (
                                <>
                                  Tinjau Berkas
                                  <ChevronDown
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </>
                              )}
                            </Button>
                            <Link
                              href={`/admin/pendaftaran/${row.pendaftaranId}`}
                              title="Buka detail pendaftaran lengkap"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-cyan-400 hover:text-cyan-700"
                            >
                              <ArrowRight
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            </Link>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={6} className="px-5 py-4">
                            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                <div className="flex items-center gap-2">
                                  <FileCheck2
                                    className="h-4 w-4 text-cyan-600"
                                    aria-hidden="true"
                                  />
                                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                    Berkas Persyaratan — {row.nama_lengkap}
                                  </p>
                                </div>
                              </div>

                              <div className="grid gap-3 md:grid-cols-2">
                                {REQUIRED_BERKAS.map((req) => {
                                  const b = byJenis.get(req.key);
                                  if (!b) {
                                    return (
                                      <div
                                        key={req.key}
                                        className="flex items-center justify-between rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3.5"
                                      >
                                        <div>
                                          <p className="text-sm font-semibold text-slate-600">
                                            {req.label}
                                          </p>
                                          <p className="mt-0.5 text-xs text-slate-400">
                                            Belum diunggah oleh pendaftar
                                          </p>
                                        </div>
                                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                                          <FileX2
                                            className="h-3 w-3"
                                            aria-hidden="true"
                                          />
                                          Kosong
                                        </span>
                                      </div>
                                    );
                                  }

                                  const isBusy = busyKey === `berkas-${b.id}`;
                                  const isRejecting =
                                    rejectingBerkasId === b.id;

                                  return (
                                    <div
                                      key={req.key}
                                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                                    >
                                      <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                          <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-sm font-bold text-[#1e293b]">
                                              {req.label}
                                            </p>
                                            <StatusBadge
                                              status={b.status_validasi}
                                            />
                                          </div>
                                          <p className="mt-1 text-xs text-slate-500">
                                            Diunggah{" "}
                                            {formatTanggal(b.uploaded_at)}
                                          </p>
                                        </div>

                                        <a
                                          href={b.file_path}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-cyan-700 transition hover:border-cyan-400"
                                        >
                                          Lihat File
                                          <ExternalLink
                                            className="h-3 w-3"
                                            aria-hidden="true"
                                          />
                                        </a>
                                      </div>

                                      {b.status_validasi === "ditolak" &&
                                        b.keterangan_tolak && (
                                          <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700">
                                            Alasan ditolak: {b.keterangan_tolak}
                                          </p>
                                        )}

                                      {b.status_validasi === "menunggu" && (
                                        <>
                                          <div className="mt-3 flex flex-wrap items-center gap-2">
                                            <Button
                                              type="button"
                                              size="sm"
                                              loading={isBusy && !isRejecting}
                                              disabled={isBusy}
                                              onClick={() =>
                                                void handleVerifyBerkas(
                                                  b.id,
                                                  "valid",
                                                )
                                              }
                                            >
                                              <Check
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                              />
                                              Approve
                                            </Button>

                                            <Button
                                              type="button"
                                              size="sm"
                                              variant="danger"
                                              disabled={isBusy}
                                              onClick={() => {
                                                setRejectingBerkasId(
                                                  isRejecting ? null : b.id,
                                                );
                                                setRejectReason("");
                                              }}
                                            >
                                              <X
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                              />
                                              Reject
                                            </Button>
                                          </div>

                                          {isRejecting && (
                                            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                                              <input
                                                type="text"
                                                value={rejectReason}
                                                onChange={(e) =>
                                                  setRejectReason(
                                                    e.target.value,
                                                  )
                                                }
                                                placeholder="Tulis alasan penolakan berkas..."
                                                className="min-w-[180px] flex-1 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-rose-500 focus:outline-none"
                                              />
                                              <Button
                                                type="button"
                                                size="sm"
                                                variant="danger"
                                                loading={isBusy}
                                                onClick={() =>
                                                  void handleVerifyBerkas(
                                                    b.id,
                                                    "ditolak",
                                                    rejectReason,
                                                  )
                                                }
                                              >
                                                Kirim
                                              </Button>
                                              <Button
                                                type="button"
                                                size="sm"
                                                variant="secondary"
                                                onClick={() =>
                                                  setRejectingBerkasId(null)
                                                }
                                              >
                                                Batal
                                              </Button>
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
