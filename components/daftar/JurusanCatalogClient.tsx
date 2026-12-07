"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lock,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  BIAYA_PER_JURUSAN,
  MAX_JURUSAN_PILIHAN,
  formatRupiah,
  formatTanggal,
  hitungTotalBayar,
  ringkasDeskripsiJS,
} from "@/lib/spmb";

export interface JurusanItem {
  id: number;
  kode_jurusan: string;
  nama_jurusan: string;
  deskripsi: string;
  kata_kunci: string;
  foto_url: string;
  video_url: string;
  kuota: number;
}

export interface ExistingPendaftaranSummary {
  id: number;
  no_pendaftaran: string;
  status_verifikasi: string;
  status_pembayaran: string;
  total_bayar: number;
  created_at: string;
  detail_pendaftaran: {
    id: number;
    pilihan_ke: number;
    jurusan: JurusanItem;
  }[];
}

export function JurusanCatalogClient({
  initialJurusan,
  existingPendaftaran,
}: {
  initialJurusan: JurusanItem[];
  existingPendaftaran: ExistingPendaftaranSummary | null;
}) {
  const router = useRouter();
  const [jurusanList, setJurusanList] = useState<JurusanItem[]>(initialJurusan);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/jurusan");
        if (!res.ok) return;
        const json = await res.json();
        if (active && Array.isArray(json?.jurusan)) {
          setJurusanList(json.jurusan);
        }
      } catch {
        // Keep initial SSR data on network hiccup
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function toggleJurusan(id: number) {
    if (existingPendaftaran) return;
    setError("");
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_JURUSAN_PILIHAN) {
        setError(
          `Pemilihan jurusan dibatasi maksimal ${MAX_JURUSAN_PILIHAN} jurusan.`
        );
        return prev;
      }
      return [...prev, id];
    });
  }

  async function handleSubmitPendaftaran() {
    setError("");
    if (selectedIds.length === 0) {
      setError("Pilih minimal 1 jurusan terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/pendaftaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jurusan_ids: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Gagal membuat pendaftaran.");
        return;
      }
      router.refresh();
      router.push("/daftar/berkas");
    } catch {
      setError("Terjadi gangguan jaringan saat membuat pendaftaran.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const selectedJurusan = selectedIds
    .map((id) => jurusanList.find((j) => j.id === id))
    .filter((j): j is JurusanItem => Boolean(j));

  return (
    <div className="space-y-6">
      {existingPendaftaran && (
        <div className="rounded-2xl border border-cyan-200 bg-cyan-50/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Lock
                className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700"
                aria-hidden="true"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-[#1e293b]">
                    Pendaftaran Aktif ({existingPendaftaran.no_pendaftaran})
                  </p>
                  <StatusBadge status={existingPendaftaran.status_verifikasi} />
                  <StatusBadge status={existingPendaftaran.status_pembayaran} />
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Pilihan jurusan Anda sudah tercatat pada{" "}
                  {formatTanggal(existingPendaftaran.created_at)} dengan biaya{" "}
                  <strong className="text-[#1e293b]">
                    {formatRupiah(existingPendaftaran.total_bayar)}
                  </strong>
                  .
                </p>
              </div>
            </div>

            <Link
              href="/daftar/berkas"
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
            >
              Lanjut Unggah Berkas
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {existingPendaftaran.detail_pendaftaran.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-xl border border-cyan-200/80 bg-white px-4 py-3"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-700">
                    Pilihan {d.pilihan_ke} &bull; {d.jurusan.kode_jurusan}
                  </span>
                  <p className="text-sm font-bold text-[#1e293b]">
                    {d.jurusan.nama_jurusan}
                  </p>
                </div>
                <Link
                  href={`/daftar/jurusan/${d.jurusan.id}`}
                  className="text-xs font-semibold text-cyan-700 hover:underline"
                >
                  Detail
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Catalog Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {jurusanList.map((jurusan) => {
          const orderIndex = selectedIds.indexOf(jurusan.id);
          const isSelected = orderIndex !== -1;

          return (
            <article
              key={jurusan.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-2xs transition ${
                isSelected
                  ? "border-cyan-500 ring-2 ring-cyan-500/20"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <Link
                href={`/daftar/jurusan/${jurusan.id}`}
                className="relative block aspect-video w-full overflow-hidden bg-slate-900"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={jurusan.foto_url}
                  alt={jurusan.nama_jurusan}
                  className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]"
                />
                <span className="absolute left-3 top-3 rounded-lg bg-[#1e293b]/90 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-300 backdrop-blur-xs">
                  {jurusan.kode_jurusan}
                </span>
                {isSelected && (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-cyan-500 px-2.5 py-1 text-[11px] font-bold text-[#0f172a] shadow-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Pilihan {orderIndex + 1}
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h2 className="text-base font-extrabold text-[#1e293b]">
                    {jurusan.nama_jurusan}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {ringkasDeskripsiJS(jurusan.deskripsi, 125)}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      Kuota: {jurusan.kuota} siswa
                    </span>
                    <span className="font-semibold text-cyan-700">
                      {formatRupiah(BIAYA_PER_JURUSAN)}/pilihan
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/daftar/jurusan/${jurusan.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-cyan-400 hover:text-cyan-700"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Detail &amp; Video
                    </Link>

                    {!existingPendaftaran && (
                      <Button
                        type="button"
                        size="sm"
                        variant={isSelected ? "secondary" : "primary"}
                        onClick={() => toggleJurusan(jurusan.id)}
                      >
                        {isSelected ? "Batalkan" : "Daftar Sekarang"}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom Sticky Selection Bar (when registering) */}
      {!existingPendaftaran && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-600" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Ringkasan Pilihan Jurusan (Maks. {MAX_JURUSAN_PILIHAN})
              </p>
            </div>
            <p className="mt-1 text-sm font-bold text-[#1e293b]">
              {selectedJurusan.length === 0
                ? "Belum ada jurusan yang dipilih"
                : selectedJurusan
                    .map((j, idx) => `${idx + 1}. ${j.nama_jurusan}`)
                    .join("  •  ")}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Estimasi biaya pendaftaran:{" "}
              <strong className="text-cyan-700">
                {formatRupiah(hitungTotalBayar(selectedJurusan.length))}
              </strong>{" "}
              ({formatRupiah(BIAYA_PER_JURUSAN)} per jurusan pilihan)
            </p>
          </div>

          <Button
            type="button"
            size="md"
            loading={isSubmitting}
            disabled={selectedJurusan.length === 0}
            onClick={() => void handleSubmitPendaftaran()}
          >
            Simpan &amp; Lanjut Unggah Berkas
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </section>
      )}
    </div>
  );
}
