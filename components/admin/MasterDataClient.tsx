"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah, formatTanggal } from "@/lib/spmb";

export interface JalurAdminRow {
  id: number;
  kode_jalur: string;
  nama_jalur: string;
  tahun_akademik: string;
  biaya_pendaftaran: number;
  tanggal_buka: string;
  tanggal_tutup: string;
  is_aktif: boolean;
}

export interface ProdiAdminRow {
  id: number;
  kode_prodi: string;
  nama_prodi: string;
  jenjang: string;
  fakultas: string;
  kuota: number;
  is_aktif: boolean;
}

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20";

export function MasterDataClient({
  jalurList,
  prodiList,
}: {
  jalurList: JalurAdminRow[];
  prodiList: ProdiAdminRow[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"jalur" | "prodi">("jalur");
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [success, setSuccess] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  // Jalur form state
  const [editingJalurId, setEditingJalurId] = useState<number | null>(null);
  const [showJalurForm, setShowJalurForm] = useState(false);
  const [kodeJalur, setKodeJalur] = useState("");
  const [namaJalur, setNamaJalur] = useState("");
  const [tahunAkademik, setTahunAkademik] = useState("2026/2027");
  const [biayaPendaftaran, setBiayaPendaftaran] = useState("250000");
  const [tanggalBuka, setTanggalBuka] = useState("");
  const [tanggalTutup, setTanggalTutup] = useState("");
  const [jalurAktif, setJalurAktif] = useState(true);

  // Prodi form state
  const [editingProdiId, setEditingProdiId] = useState<number | null>(null);
  const [showProdiForm, setShowProdiForm] = useState(false);
  const [kodeProdi, setKodeProdi] = useState("");
  const [namaProdi, setNamaProdi] = useState("");
  const [jenjang, setJenjang] = useState("S1");
  const [fakultas, setFakultas] = useState("");
  const [kuota, setKuota] = useState("100");
  const [prodiAktif, setProdiAktif] = useState(true);

  function openNewJalur() {
    setError("");
    setModalError("");
    setSuccess("");
    setEditingJalurId(null);
    setKodeJalur("");
    setNamaJalur("");
    setTahunAkademik("2026/2027");
    setBiayaPendaftaran("250000");
    setTanggalBuka("");
    setTanggalTutup("");
    setJalurAktif(true);
    setShowJalurForm(true);
  }

  function openEditJalur(row: JalurAdminRow) {
    setError("");
    setModalError("");
    setSuccess("");
    setEditingJalurId(row.id);
    setKodeJalur(row.kode_jalur);
    setNamaJalur(row.nama_jalur);
    setTahunAkademik(row.tahun_akademik);
    setBiayaPendaftaran(String(row.biaya_pendaftaran));
    setTanggalBuka(row.tanggal_buka.slice(0, 10));
    setTanggalTutup(row.tanggal_tutup.slice(0, 10));
    setJalurAktif(row.is_aktif);
    setShowJalurForm(true);
  }

  function openNewProdi() {
    setError("");
    setModalError("");
    setSuccess("");
    setEditingProdiId(null);
    setKodeProdi("");
    setNamaProdi("");
    setJenjang("S1");
    setFakultas("");
    setKuota("100");
    setProdiAktif(true);
    setShowProdiForm(true);
  }

  function openEditProdi(row: ProdiAdminRow) {
    setError("");
    setModalError("");
    setSuccess("");
    setEditingProdiId(row.id);
    setKodeProdi(row.kode_prodi);
    setNamaProdi(row.nama_prodi);
    setJenjang(row.jenjang);
    setFakultas(row.fakultas);
    setKuota(String(row.kuota));
    setProdiAktif(row.is_aktif);
    setShowProdiForm(true);
  }

  async function handleSaveJalur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setModalError("");
    setSuccess("");
    setIsBusy(true);

    try {
      const url = editingJalurId
        ? `/api/admin/jalur/${editingJalurId}`
        : "/api/admin/jalur";
      const method = editingJalurId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kode_jalur: kodeJalur,
          nama_jalur: namaJalur,
          tahun_akademik: tahunAkademik,
          biaya_pendaftaran: Number(biayaPendaftaran),
          tanggal_buka: tanggalBuka,
          tanggal_tutup: tanggalTutup,
          is_aktif: jalurAktif,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data?.error || "Gagal menyimpan jalur seleksi.");
        return;
      }
      setSuccess(
        editingJalurId
          ? "Jalur seleksi berhasil diperbarui."
          : "Jalur seleksi baru berhasil ditambahkan."
      );
      setShowJalurForm(false);
      router.refresh();
    } catch {
      setModalError("Terjadi gangguan jaringan.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDeleteJalur(id: number) {
    setError("");
    setSuccess("");
    setIsBusy(true);
    try {
      const res = await fetch(`/api/admin/jalur/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Gagal menghapus jalur seleksi.");
        return;
      }
      setSuccess("Jalur seleksi berhasil dihapus.");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSaveProdi(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setModalError("");
    setSuccess("");
    setIsBusy(true);

    try {
      const url = editingProdiId
        ? `/api/admin/prodi/${editingProdiId}`
        : "/api/admin/prodi";
      const method = editingProdiId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kode_prodi: kodeProdi,
          nama_prodi: namaProdi,
          jenjang,
          fakultas,
          kuota: Number(kuota),
          is_aktif: prodiAktif,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data?.error || "Gagal menyimpan program studi.");
        return;
      }
      setSuccess(
        editingProdiId
          ? "Program studi berhasil diperbarui."
          : "Program studi baru berhasil ditambahkan."
      );
      setShowProdiForm(false);
      router.refresh();
    } catch {
      setModalError("Terjadi gangguan jaringan.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDeleteProdi(id: number) {
    setError("");
    setSuccess("");
    setIsBusy(true);
    try {
      const res = await fetch(`/api/admin/prodi/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Gagal menghapus program studi.");
        return;
      }
      setSuccess("Program studi berhasil dihapus.");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Tabs + Add CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setActiveTab("jalur");
              setError("");
              setSuccess("");
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeTab === "jalur"
                ? "bg-[#1e293b] text-white"
                : "text-slate-600 hover:text-[#1e293b]"
            }`}
          >
            Jalur Seleksi ({jalurList.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("prodi");
              setError("");
              setSuccess("");
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeTab === "prodi"
                ? "bg-[#1e293b] text-white"
                : "text-slate-600 hover:text-[#1e293b]"
            }`}
          >
            Program Studi ({prodiList.length})
          </button>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={activeTab === "jalur" ? openNewJalur : openNewProdi}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {activeTab === "jalur" ? "Tambah Jalur" : "Tambah Prodi"}
        </Button>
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

      {/* Modal Tambah / Edit Jalur Seleksi */}
      <ModalDialog
        open={showJalurForm}
        onClose={() => setShowJalurForm(false)}
        title={editingJalurId ? "Edit Jalur Seleksi" : "Tambah Jalur Seleksi"}
        subtitle="Atur kode jalur, biaya pendaftaran, dan jadwal pembukaan."
      >
        <form onSubmit={handleSaveJalur} className="space-y-4">
          {modalError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{modalError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Kode Jalur
              </label>
              <input
                type="text"
                required
                value={kodeJalur}
                onChange={(e) => setKodeJalur(e.target.value)}
                placeholder="SNBP-2026"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700">
                Nama Jalur
              </label>
              <input
                type="text"
                required
                value={namaJalur}
                onChange={(e) => setNamaJalur(e.target.value)}
                placeholder="Jalur Prestasi (Rapor)"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Tahun Akademik
              </label>
              <input
                type="text"
                required
                value={tahunAkademik}
                onChange={(e) => setTahunAkademik(e.target.value)}
                placeholder="2026/2027"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Biaya Pendaftaran (Rp)
              </label>
              <input
                type="number"
                min={0}
                required
                value={biayaPendaftaran}
                onChange={(e) => setBiayaPendaftaran(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={jalurAktif}
                  onChange={(e) => setJalurAktif(e.target.checked)}
                  className="h-4 w-4 accent-cyan-600"
                />
                Status Aktif
              </label>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Tanggal Buka
              </label>
              <input
                type="date"
                required
                value={tanggalBuka}
                onChange={(e) => setTanggalBuka(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Tanggal Tutup
              </label>
              <input
                type="date"
                required
                value={tanggalTutup}
                onChange={(e) => setTanggalTutup(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowJalurForm(false)}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" loading={isBusy}>
              Simpan Jalur
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Tambah / Edit Program Studi */}
      <ModalDialog
        open={showProdiForm}
        onClose={() => setShowProdiForm(false)}
        title={editingProdiId ? "Edit Program Studi" : "Tambah Program Studi"}
        subtitle="Kelola kode prodi, jenjang, fakultas, dan kuota penerimaan."
      >
        <form onSubmit={handleSaveProdi} className="space-y-4">
          {modalError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{modalError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Kode Prodi
              </label>
              <input
                type="text"
                required
                value={kodeProdi}
                onChange={(e) => setKodeProdi(e.target.value)}
                placeholder="TI-S1"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700">
                Nama Program Studi
              </label>
              <input
                type="text"
                required
                value={namaProdi}
                onChange={(e) => setNamaProdi(e.target.value)}
                placeholder="Teknik Informatika"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Jenjang
              </label>
              <select
                value={jenjang}
                onChange={(e) => setJenjang(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="S1">S1</option>
                <option value="D4">D4</option>
                <option value="D3">D3</option>
                <option value="S2">S2</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Fakultas
              </label>
              <input
                type="text"
                required
                value={fakultas}
                onChange={(e) => setFakultas(e.target.value)}
                placeholder="Fakultas Ilmu Komputer"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Kuota
              </label>
              <input
                type="number"
                min={1}
                required
                value={kuota}
                onChange={(e) => setKuota(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={prodiAktif}
              onChange={(e) => setProdiAktif(e.target.checked)}
              className="h-4 w-4 accent-cyan-600"
            />
            Status Aktif
          </label>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowProdiForm(false)}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" loading={isBusy}>
              Simpan Prodi
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* JALUR TAB */}
      {activeTab === "jalur" && (
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Kode</th>
                    <th className="px-5 py-3.5">Nama Jalur</th>
                    <th className="px-5 py-3.5">Biaya</th>
                    <th className="px-5 py-3.5">Periode</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jalurList.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#1e293b]">
                        {row.kode_jalur}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#1e293b]">
                          {row.nama_jalur}
                        </p>
                        <p className="text-xs text-slate-400">
                          TA {row.tahun_akademik}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-cyan-700">
                        {formatRupiah(row.biaya_pendaftaran)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {formatTanggal(row.tanggal_buka)} &ndash;{" "}
                        {formatTanggal(row.tanggal_tutup)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          status={row.is_aktif ? "valid" : "draft"}
                          labelOverride={row.is_aktif ? "Aktif" : "Nonaktif"}
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => openEditJalur(row)}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            disabled={isBusy}
                            onClick={() => void handleDeleteJalur(row.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PRODI TAB */}
      {activeTab === "prodi" && (
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Kode</th>
                    <th className="px-5 py-3.5">Program Studi</th>
                    <th className="px-5 py-3.5">Jenjang</th>
                    <th className="px-5 py-3.5">Kuota</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {prodiList.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#1e293b]">
                        {row.kode_prodi}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#1e293b]">
                          {row.nama_prodi}
                        </p>
                        <p className="text-xs text-slate-400">{row.fakultas}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-lg bg-[#1e293b] px-2.5 py-0.5 text-xs font-bold text-white">
                          {row.jenjang}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-700">
                        {row.kuota} kursi
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          status={row.is_aktif ? "valid" : "draft"}
                          labelOverride={row.is_aktif ? "Aktif" : "Nonaktif"}
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => openEditProdi(row)}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            disabled={isBusy}
                            onClick={() => void handleDeleteProdi(row.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
