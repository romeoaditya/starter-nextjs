"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Lock,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah, formatTanggal } from "@/lib/spmb";

interface JalurItem {
  id: number;
  kode_jalur: string;
  nama_jalur: string;
  tahun_akademik: string;
  biaya_pendaftaran: number;
  tanggal_buka: string;
  tanggal_tutup: string;
}

interface ProdiItem {
  id: number;
  kode_prodi: string;
  nama_prodi: string;
  jenjang: string;
  fakultas: string;
  kuota: number;
}

interface ExistingPendaftaranItem {
  id: number;
  no_pendaftaran: string;
  status_pendaftaran: string;
  tanggal_daftar: string;
  jalur_seleksi: {
    kode_jalur: string;
    nama_jalur: string;
    biaya_pendaftaran: number;
  };
  program_studi: {
    kode_prodi: string;
    nama_prodi: string;
    jenjang: string;
  };
}

interface PilihJalurClientProps {
  jalurList: JalurItem[];
  prodiList: ProdiItem[];
  biodataComplete: boolean;
  existingPendaftaran: ExistingPendaftaranItem[];
}

export function PilihJalurClient({
  jalurList,
  prodiList,
  biodataComplete,
  existingPendaftaran,
}: PilihJalurClientProps) {
  const router = useRouter();
  const [selectedJalurId, setSelectedJalurId] = useState<number | null>(
    jalurList[0]?.id ?? null
  );
  const [selectedProdiId, setSelectedProdiId] = useState<number | null>(
    prodiList[0]?.id ?? null
  );
  const [error, setError] = useState("");
  const [createdResult, setCreatedResult] = useState<{
    no_pendaftaran: string;
    status_pendaftaran: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedJalur = jalurList.find((j) => j.id === selectedJalurId);
  const selectedProdi = prodiList.find((p) => p.id === selectedProdiId);

  async function handleCreatePendaftaran() {
    setError("");
    setCreatedResult(null);

    if (!selectedJalurId || !selectedProdiId) {
      setError("Pilih jalur seleksi dan program studi terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/pendaftaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jalur_id: selectedJalurId,
          program_studi_id: selectedProdiId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Gagal membuat pendaftaran.");
        return;
      }

      setCreatedResult({
        no_pendaftaran: data.pendaftaran.no_pendaftaran,
        status_pendaftaran: data.pendaftaran.status_pendaftaran,
      });
      router.refresh();
      router.push("/daftar/berkas");
    } catch {
      setError("Terjadi gangguan jaringan saat membuat pendaftaran.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (existingPendaftaran.length > 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-200 bg-cyan-50/70 px-5 py-4 text-sm text-[#1e293b]">
          <div className="flex items-start gap-3">
            <Lock
              className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-bold">
                Jalur &amp; Program Studi Sudah Dipilih
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Pilihan jalur dan program studi Anda sudah terkunci. Lanjutkan
                ke tahap berikutnya untuk mengunggah berkas persyaratan.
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

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-[#1e293b]">
            Pendaftaran Aktif Anda
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {existingPendaftaran.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-cyan-700">
                      {item.no_pendaftaran}
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-slate-800">
                      {item.program_studi.jenjang} {item.program_studi.nama_prodi}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.jalur_seleksi.nama_jalur} &bull;{" "}
                      {formatRupiah(item.jalur_seleksi.biaya_pendaftaran)}
                    </p>
                  </div>
                  <StatusBadge status={item.status_pendaftaran} />
                </div>
                <div className="flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs text-slate-500">
                  <span>Daftar: {formatTanggal(item.tanggal_daftar)}</span>
                  <Link
                    href="/daftar/status"
                    className="font-semibold text-cyan-700 hover:underline"
                  >
                    Lihat Status
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {!biodataComplete && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Biodata Anda belum lengkap.</p>
              <p className="mt-0.5 text-xs text-amber-700">
                Anda tetap bisa memilih jalur &amp; prodi sekarang (status
                tersimpan sebagai <strong>Draft</strong>), lalu lengkapi biodata
                untuk lanjut ke tahap pembayaran.
              </p>
            </div>
          </div>
          <Link
            href="/daftar/biodata"
            className="rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
          >
            Lengkapi Biodata
          </Link>
        </div>
      )}

      {existingPendaftaran.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#1e293b]">
                Pendaftaran Anda Saat Ini
              </h2>
              <p className="text-xs text-slate-500">
                Lanjutkan unggah berkas wajib atau pantau progres pendaftaran.
              </p>
            </div>
            <Link
              href="/daftar/berkas"
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
            >
              Lanjut Unggah Berkas
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {existingPendaftaran.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-cyan-700">
                      {item.no_pendaftaran}
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-slate-800">
                      {item.program_studi.jenjang} {item.program_studi.nama_prodi}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.jalur_seleksi.nama_jalur} &bull;{" "}
                      {formatRupiah(item.jalur_seleksi.biaya_pendaftaran)}
                    </p>
                  </div>
                  <StatusBadge status={item.status_pendaftaran} />
                </div>
                <div className="flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs text-slate-500">
                  <span>Daftar: {formatTanggal(item.tanggal_daftar)}</span>
                  <Link
                    href="/daftar/status"
                    className="font-semibold text-cyan-700 hover:underline"
                  >
                    Lihat Status
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {createdResult && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="font-bold">
                Pendaftaran berhasil dibuat ({createdResult.no_pendaftaran})
              </p>
              <p className="mt-0.5 text-xs text-emerald-700">
                Status saat ini:{" "}
                <strong className="uppercase">
                  {createdResult.status_pendaftaran.replaceAll("_", " ")}
                </strong>
                . Silakan lanjut unggah berkas persyaratan.
              </p>
            </div>
          </div>
          <Link
            href={
              createdResult.status_pendaftaran === "draft"
                ? "/daftar/biodata"
                : "/daftar/berkas"
            }
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
          >
            {createdResult.status_pendaftaran === "draft"
              ? "Lengkapi Biodata"
              : "Unggah Berkas"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Section 1: Jalur Seleksi */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#1e293b]">
            1. Pilih Jalur Seleksi Aktif
          </h2>
          <p className="text-xs text-slate-500">
            Pilih salah satu jalur penerimaan yang sedang dibuka.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {jalurList.map((jalur) => {
            const isSelected = jalur.id === selectedJalurId;
            return (
              <button
                key={jalur.id}
                type="button"
                onClick={() => setSelectedJalurId(jalur.id)}
                className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition cursor-pointer ${
                  isSelected
                    ? "border-cyan-500 bg-cyan-50/40 ring-2 ring-cyan-500/20"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700">
                      {jalur.kode_jalur}
                    </span>
                    {isSelected && (
                      <CheckCircle2
                        className="h-5 w-5 text-cyan-600"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#1e293b]">
                    {jalur.nama_jalur}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Tahun Akademik {jalur.tahun_akademik}
                  </p>
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <CalendarDays className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>
                      {formatTanggal(jalur.tanggal_buka)} &ndash;{" "}
                      {formatTanggal(jalur.tanggal_tutup)}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-cyan-700">
                    {formatRupiah(jalur.biaya_pendaftaran)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Program Studi */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#1e293b]">
            2. Pilih Program Studi Tujuan
          </h2>
          <p className="text-xs text-slate-500">
            Pilih program studi sesuai minat dan jenjang pendidikan.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {prodiList.map((prodi) => {
            const isSelected = prodi.id === selectedProdiId;
            return (
              <button
                key={prodi.id}
                type="button"
                onClick={() => setSelectedProdiId(prodi.id)}
                className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition cursor-pointer ${
                  isSelected
                    ? "border-cyan-500 bg-cyan-50/40 ring-2 ring-cyan-500/20"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e293b] px-2.5 py-1 text-[11px] font-bold text-white">
                      <GraduationCap className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                      {prodi.jenjang}
                    </span>
                    {isSelected ? (
                      <CheckCircle2
                        className="h-5 w-5 text-cyan-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="font-mono text-[11px] text-slate-400">
                        {prodi.kode_prodi}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#1e293b]">
                    {prodi.nama_prodi}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">{prodi.fakultas}</p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600">
                  <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>Kuota: {prodi.kuota} kursi</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Action Confirmation Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Ringkasan Pilihan
          </p>
          <p className="mt-1 text-sm font-bold text-[#1e293b]">
            {selectedJalur ? selectedJalur.nama_jalur : "Belum pilih jalur"}{" "}
            &rarr;{" "}
            {selectedProdi
              ? `${selectedProdi.jenjang} ${selectedProdi.nama_prodi}`
              : "Belum pilih prodi"}
          </p>
          {selectedJalur && (
            <p className="mt-0.5 text-xs text-slate-500">
              Biaya pendaftaran:{" "}
              <span className="font-semibold text-cyan-700">
                {formatRupiah(selectedJalur.biaya_pendaftaran)}
              </span>
            </p>
          )}
        </div>

        <Button
          type="button"
          size="md"
          loading={isSubmitting}
          disabled={!selectedJalurId || !selectedProdiId}
          onClick={handleCreatePendaftaran}
        >
          Buat Pendaftaran
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </section>
    </div>
  );
}
