"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileCheck2,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  PASSING_GRADE_NILAI,
  hitungNilaiAkhir,
  tentukanStatusKelulusan,
} from "@/lib/nilai";
import {
  formatRupiah,
  formatTanggal,
  getJenisBerkasLabel,
} from "@/lib/spmb";

export interface DetailPendaftaranData {
  id: number;
  no_pendaftaran: string;
  status_pendaftaran: string;
  status_kelulusan: string;
  catatan_verifikator: string | null;
  tanggal_daftar: string;
  jalur_seleksi: {
    nama_jalur: string;
    kode_jalur: string;
    biaya_pendaftaran: number;
  };
  program_studi: {
    jenjang: string;
    nama_prodi: string;
    fakultas: string;
  };
  pendaftar: {
    email: string;
    nik: string | null;
    nisn: string | null;
    nama_lengkap: string | null;
    jenis_kelamin: string | null;
    tempat_lahir: string | null;
    tanggal_lahir: string | null;
    agama: string | null;
    no_hp: string | null;
    alamat: string | null;
    asal_sekolah: string | null;
    jurusan_sekolah: string | null;
    tahun_lulus: number | null;
    nama_ayah: string | null;
    nama_ibu: string | null;
    pekerjaan_ortu: string | null;
  };
  berkas_pendaftar: {
    id: number;
    jenis_berkas: string;
    file_path: string;
    status_validasi: string;
    keterangan_tolak: string | null;
    uploaded_at: string;
  }[];
  pembayaran: {
    id: number;
    kode_invoice: string;
    jumlah_bayar: number;
    metode_pembayaran: string;
    bukti_bayar_path: string | null;
    status_bayar: string;
    waktu_bayar: string | null;
    created_at: string;
  }[];
  nilai_seleksi: {
    nilai_rapor: number | null;
    nilai_ujian_cbt: number | null;
    nilai_wawancara: number | null;
    nilai_akhir: number | null;
    catatan_penguji: string | null;
  } | null;
}

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20";

export function PendaftaranDetailClient({
  data,
}: {
  data: DetailPendaftaranData;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Reject reason inline state per berkas
  const [rejectingBerkasId, setRejectingBerkasId] = useState<number | null>(
    null
  );
  const [rejectReason, setRejectReason] = useState("");

  // Verifier note
  const [catatanVerifikator, setCatatanVerifikator] = useState(
    data.catatan_verifikator ?? ""
  );

  // Nilai form state
  const [nilaiRapor, setNilaiRapor] = useState(
    data.nilai_seleksi?.nilai_rapor !== null &&
      data.nilai_seleksi?.nilai_rapor !== undefined
      ? String(data.nilai_seleksi.nilai_rapor)
      : ""
  );
  const [nilaiCbt, setNilaiCbt] = useState(
    data.nilai_seleksi?.nilai_ujian_cbt !== null &&
      data.nilai_seleksi?.nilai_ujian_cbt !== undefined
      ? String(data.nilai_seleksi.nilai_ujian_cbt)
      : ""
  );
  const [nilaiWawancara, setNilaiWawancara] = useState(
    data.nilai_seleksi?.nilai_wawancara !== null &&
      data.nilai_seleksi?.nilai_wawancara !== undefined
      ? String(data.nilai_seleksi.nilai_wawancara)
      : ""
  );
  const [catatanPenguji, setCatatanPenguji] = useState(
    data.nilai_seleksi?.catatan_penguji ?? ""
  );

  function handleScoreChange(raw: string, setter: (val: string) => void) {
    const normalized = raw.replace(",", ".");
    if (normalized === "") {
      setter("");
      return;
    }
    if (!/^\d*\.?\d{0,2}$/.test(normalized)) {
      return;
    }
    const num = Number(normalized);
    if (!Number.isFinite(num)) return;
    if (num > 100) {
      setter("100");
      return;
    }
    setter(normalized);
  }

  const raporNum = Number(nilaiRapor);
  const cbtNum = Number(nilaiCbt);
  const wawancaraNum = Number(nilaiWawancara);
  const canPreviewNilaiAkhir =
    nilaiRapor !== "" &&
    nilaiCbt !== "" &&
    nilaiWawancara !== "" &&
    Number.isFinite(raporNum) &&
    Number.isFinite(cbtNum) &&
    Number.isFinite(wawancaraNum) &&
    raporNum >= 0 &&
    raporNum <= 100 &&
    cbtNum >= 0 &&
    cbtNum <= 100 &&
    wawancaraNum >= 0 &&
    wawancaraNum <= 100;
  const previewNilaiNum = canPreviewNilaiAkhir
    ? hitungNilaiAkhir(raporNum, cbtNum, wawancaraNum)
    : null;
  const previewNilaiAkhir =
    previewNilaiNum !== null ? previewNilaiNum.toFixed(2) : "-";
  const previewAutoKelulusan =
    previewNilaiNum !== null
      ? tentukanStatusKelulusan(previewNilaiNum)
      : "belum_diumumkan";

  async function handleVerifyBerkas(
    berkasId: number,
    statusValidasi: "valid" | "ditolak",
    keteranganTolak?: string
  ) {
    setError("");
    setSuccess("");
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
        setError(json?.error || "Gagal memvalidasi berkas.");
        return;
      }
      setRejectingBerkasId(null);
      setRejectReason("");
      setSuccess("Status berkas berhasil diperbarui.");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleConfirmPayment(
    pembayaranId: number,
    statusBayar: "lunas" | "gagal"
  ) {
    setError("");
    setSuccess("");
    setBusyKey(`pay-${pembayaranId}`);
    try {
      const res = await fetch(`/api/admin/pembayaran/${pembayaranId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status_bayar: statusBayar }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || "Gagal mengonfirmasi pembayaran.");
        return;
      }
      setSuccess(json?.message || "Status pembayaran diperbarui.");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdatePendaftaranStatus(statusPendaftaran?: string) {
    setError("");
    setSuccess("");
    setBusyKey("pendaftaran-status");
    try {
      const payload: Record<string, unknown> = {
        catatan_verifikator: catatanVerifikator,
      };
      if (statusPendaftaran) {
        payload.status_pendaftaran = statusPendaftaran;
      }

      const res = await fetch(`/api/admin/pendaftaran/${data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || "Gagal memperbarui status pendaftaran.");
        return;
      }
      setSuccess("Status dan catatan pendaftaran berhasil disimpan.");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveNilai(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const scores = [
      { label: "Rapor", val: nilaiRapor },
      { label: "CBT", val: nilaiCbt },
      { label: "Wawancara", val: nilaiWawancara },
    ];
    for (const item of scores) {
      if (item.val === "") continue;
      const n = Number(item.val);
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        setError(`Nilai ${item.label} harus di antara 0 sampai 100.`);
        return;
      }
    }

    setBusyKey("nilai");
    try {
      const res = await fetch(`/api/nilai/${data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nilai_rapor: nilaiRapor === "" ? null : Number(nilaiRapor),
          nilai_ujian_cbt: nilaiCbt === "" ? null : Number(nilaiCbt),
          nilai_wawancara:
            nilaiWawancara === "" ? null : Number(nilaiWawancara),
          catatan_penguji: catatanPenguji,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || "Gagal menyimpan nilai seleksi.");
        return;
      }
      setSuccess(json?.message || "Nilai seleksi berhasil disimpan.");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan.");
    } finally {
      setBusyKey(null);
    }
  }

  const biodataRows = [
    { label: "Nama Lengkap", value: data.pendaftar.nama_lengkap },
    { label: "Email Akun", value: data.pendaftar.email },
    { label: "NIK", value: data.pendaftar.nik },
    { label: "NISN", value: data.pendaftar.nisn },
    { label: "Jenis Kelamin", value: data.pendaftar.jenis_kelamin },
    { label: "Agama", value: data.pendaftar.agama },
    {
      label: "Tempat / Tgl Lahir",
      value:
        data.pendaftar.tempat_lahir && data.pendaftar.tanggal_lahir
          ? `${data.pendaftar.tempat_lahir}, ${formatTanggal(
              data.pendaftar.tanggal_lahir
            )}`
          : data.pendaftar.tempat_lahir,
    },
    { label: "No. HP", value: data.pendaftar.no_hp },
    { label: "Alamat", value: data.pendaftar.alamat },
    { label: "Asal Sekolah", value: data.pendaftar.asal_sekolah },
    { label: "Jurusan Sekolah", value: data.pendaftar.jurusan_sekolah },
    {
      label: "Tahun Lulus",
      value: data.pendaftar.tahun_lulus
        ? String(data.pendaftar.tahun_lulus)
        : null,
    },
    { label: "Nama Ayah", value: data.pendaftar.nama_ayah },
    { label: "Nama Ibu", value: data.pendaftar.nama_ibu },
    { label: "Pekerjaan Ortu", value: data.pendaftar.pekerjaan_ortu },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/pendaftaran"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            aria-label="Kembali ke daftar pendaftaran"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-extrabold text-cyan-700">
                {data.no_pendaftaran}
              </span>
              <span className="text-xs text-slate-400">
                &bull; Daftar {formatTanggal(data.tanggal_daftar)}
              </span>
            </div>
            <p className="text-sm font-bold text-[#1e293b]">
              {data.program_studi.jenjang} {data.program_studi.nama_prodi} (
              {data.jalur_seleksi.nama_jalur})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={data.status_pendaftaran} />
          <StatusBadge status={data.status_kelulusan} />
        </div>
      </div>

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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column (7 cols): Biodata + Berkas + Pembayaran */}
        <div className="space-y-6 lg:col-span-7">
          {/* Biodata */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <UserRound className="h-5 w-5 text-cyan-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#1e293b]">
                Biodata Pendaftar
              </h2>
            </div>

            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {biodataRows.map((item) => (
                <div key={item.label} className="space-y-0.5">
                  <dt className="text-xs font-medium text-slate-400">
                    {item.label}
                  </dt>
                  <dd className="font-semibold text-[#1e293b]">
                    {item.value || "-"}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Daftar Berkas */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <FileCheck2 className="h-5 w-5 text-cyan-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#1e293b]">
                Berkas Pendaftar ({data.berkas_pendaftar.length})
              </h2>
            </div>

            {data.berkas_pendaftar.length === 0 ? (
              <p className="text-sm text-slate-500">
                Pendaftar belum mengunggah berkas apa pun.
              </p>
            ) : (
              <div className="space-y-3">
                {data.berkas_pendaftar.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#1e293b]">
                          {getJenisBerkasLabel(b.jenis_berkas)}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span>Diunggah {formatTanggal(b.uploaded_at)}</span>
                          <a
                            href={b.file_path}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-cyan-700 hover:underline"
                          >
                            Buka berkas
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>

                      <StatusBadge status={b.status_validasi} />
                    </div>

                    {b.status_validasi === "ditolak" && b.keterangan_tolak && (
                      <p className="mt-2 text-xs font-medium text-rose-600">
                        Alasan tolak: {b.keterangan_tolak}
                      </p>
                    )}

                    {b.status_validasi === "menunggu" && (
                      <>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            loading={busyKey === `berkas-${b.id}`}
                            onClick={() => void handleVerifyBerkas(b.id, "valid")}
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Approve (Valid)
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            disabled={busyKey === `berkas-${b.id}`}
                            onClick={() => {
                              setRejectingBerkasId(b.id);
                              setRejectReason("");
                            }}
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            Reject
                          </Button>
                        </div>

                        {rejectingBerkasId === b.id && (
                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                            <input
                              type="text"
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Tulis alasan penolakan berkas..."
                              className="min-w-[200px] flex-1 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-rose-500 focus:outline-none"
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="danger"
                              loading={busyKey === `berkas-${b.id}`}
                              onClick={() =>
                                void handleVerifyBerkas(
                                  b.id,
                                  "ditolak",
                                  rejectReason
                                )
                              }
                            >
                              Kirim Penolakan
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => setRejectingBerkasId(null)}
                            >
                              Batal
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Pembayaran */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <CreditCard className="h-5 w-5 text-cyan-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#1e293b]">
                Status Pembayaran ({data.pembayaran.length})
              </h2>
            </div>

            {data.pembayaran.length === 0 ? (
              <p className="text-sm text-slate-500">
                Belum ada tagihan pembayaran untuk pendaftaran ini.
              </p>
            ) : (
              <div className="space-y-3">
                {data.pembayaran.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#1e293b]">
                          {pay.kode_invoice}
                        </span>
                        <StatusBadge status={pay.status_bayar} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        <strong className="text-[#1e293b]">
                          {formatRupiah(pay.jumlah_bayar)}
                        </strong>{" "}
                        &bull; Metode:{" "}
                        <span className="capitalize">
                          {pay.metode_pembayaran}
                        </span>
                        {pay.waktu_bayar &&
                          ` • Bayar: ${formatTanggal(pay.waktu_bayar)}`}
                      </p>
                      {pay.bukti_bayar_path && (
                        <a
                          href={pay.bukti_bayar_path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
                        >
                          Lihat bukti transfer
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    {pay.status_bayar === "pending" && pay.bukti_bayar_path ? (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          loading={busyKey === `pay-${pay.id}`}
                          onClick={() =>
                            void handleConfirmPayment(pay.id, "lunas")
                          }
                        >
                          Konfirmasi Lunas
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          disabled={busyKey === `pay-${pay.id}`}
                          onClick={() =>
                            void handleConfirmPayment(pay.id, "gagal")
                          }
                        >
                          Tolak
                        </Button>
                      </div>
                    ) : pay.status_bayar === "pending" ? (
                      <span className="text-xs font-medium text-slate-400">
                        Menunggu pendaftar membayar / unggah bukti
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column (5 cols): Verifikator Status + Nilai + Kelulusan */}
        <div className="space-y-6 lg:col-span-5">
          {/* Verifikasi & Catatan Verifikator */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="text-base font-bold text-[#1e293b]">
              Verifikasi &amp; Catatan Verifikator
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Ubah status administrasi pendaftaran dan berikan catatan bagi
              pendaftar.
            </p>

            <div className="mt-4 space-y-3">
              <label
                htmlFor="catatan_verifikator"
                className="block text-xs font-semibold text-slate-700"
              >
                Catatan Verifikator
              </label>
              <textarea
                id="catatan_verifikator"
                rows={3}
                value={catatanVerifikator}
                onChange={(e) => setCatatanVerifikator(e.target.value)}
                placeholder="Catatan verifikasi atau alasan penolakan..."
                className={INPUT_CLASS}
              />

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  loading={busyKey === "pendaftaran-status"}
                  onClick={() =>
                    void handleUpdatePendaftaranStatus("terverifikasi")
                  }
                >
                  Setujui (Terverifikasi)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={busyKey === "pendaftaran-status"}
                  onClick={() => void handleUpdatePendaftaranStatus("ditolak")}
                >
                  Tolak Pendaftaran
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={busyKey === "pendaftaran-status"}
                  onClick={() => void handleUpdatePendaftaranStatus()}
                >
                  Simpan Catatan
                </Button>
              </div>
            </div>
          </section>

          {/* Form Input Nilai Seleksi */}
          <form
            onSubmit={handleSaveNilai}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
          >
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <Award className="h-5 w-5 text-cyan-600" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-[#1e293b]">
                  Input Nilai Seleksi
                </h2>
                <p className="text-xs text-slate-500">
                  Bobot: Rapor 30% + CBT 50% + Wawancara 20%
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Rapor (30%)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={nilaiRapor}
                    onChange={(e) =>
                      handleScoreChange(e.target.value, setNilaiRapor)
                    }
                    placeholder="0–100"
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    CBT (50%)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={nilaiCbt}
                    onChange={(e) =>
                      handleScoreChange(e.target.value, setNilaiCbt)
                    }
                    placeholder="0–100"
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Wawancara (20%)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={nilaiWawancara}
                    onChange={(e) =>
                      handleScoreChange(e.target.value, setNilaiWawancara)
                    }
                    placeholder="0–100"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">
                    Nilai Akhir (Otomatis)
                  </span>
                  <input
                    type="text"
                    readOnly
                    value={previewNilaiAkhir}
                    aria-label="Nilai akhir otomatis"
                    className="w-24 bg-transparent text-right font-mono text-lg font-extrabold text-[#1e293b] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-between border-t border-slate-200/80 pt-2">
                  <span className="text-xs font-medium text-slate-500">
                    Hasil Otomatis (Batas &ge; {PASSING_GRADE_NILAI})
                  </span>
                  <StatusBadge status={previewAutoKelulusan} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Catatan Penguji
                </label>
                <textarea
                  rows={2}
                  value={catatanPenguji}
                  onChange={(e) => setCatatanPenguji(e.target.value)}
                  placeholder="Catatan evaluasi penguji..."
                  className={INPUT_CLASS}
                />
              </div>

              <Button
                type="submit"
                fullWidth
                loading={busyKey === "nilai"}
              >
                Simpan Nilai Seleksi
              </Button>
            </div>
          </form>

          {/* Status Kelulusan (otomatis & read-only berdasarkan nilai akhir) */}
          {data.status_pendaftaran === "selesai_seleksi" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#1e293b]">
                    Hasil Kelulusan Akhir
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Ditetapkan otomatis dari nilai akhir (&ge;{" "}
                    {PASSING_GRADE_NILAI} = Lulus, &lt; {PASSING_GRADE_NILAI} =
                    Tidak Lulus).
                  </p>
                </div>
                <StatusBadge status={data.status_kelulusan} />
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
