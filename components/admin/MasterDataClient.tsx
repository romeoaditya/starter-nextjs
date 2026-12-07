"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  GraduationCap,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  VALIDATION_LIMITS,
  parseJurusanPayload,
  parsePersyaratanPayload,
} from "@/lib/validation";

export interface JurusanAdminRow {
  id: number;
  kode_jurusan: string;
  nama_jurusan: string;
  deskripsi: string;
  kata_kunci: string;
  foto_url: string;
  video_url: string | null;
  kuota: number;
  is_aktif: boolean;
}

export interface PersyaratanAdminRow {
  id: number;
  kode: string;
  nama: string;
  wajib: boolean;
  format: string;
  ukuran_maks_mb: number;
  keterangan: string | null;
  is_aktif: boolean;
}

const DEFAULT_JURUSAN_FORM = {
  kode_jurusan: "",
  nama_jurusan: "",
  deskripsi: "",
  kata_kunci: "",
  foto_url: "/images/jurusan/rpl.png",
  video_url: "",
  kuota: "72",
  is_aktif: true,
};

const DEFAULT_PERSYARATAN_FORM = {
  kode: "",
  nama: "",
  wajib: true,
  format: "pdf,jpg,png",
  ukuran_maks_mb: "2",
  keterangan: "",
  is_aktif: true,
};

export function MasterDataClient({
  jurusanList,
  persyaratanList,
}: {
  jurusanList: JurusanAdminRow[];
  persyaratanList: PersyaratanAdminRow[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"jurusan" | "persyaratan">(
    "jurusan",
  );
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal Jurusan
  const [jurusanModalOpen, setJurusanModalOpen] = useState(false);
  const [editingJurusanId, setEditingJurusanId] = useState<number | null>(null);
  const [jurusanForm, setJurusanForm] = useState(DEFAULT_JURUSAN_FORM);

  // Modal Persyaratan
  const [persyaratanModalOpen, setPersyaratanModalOpen] = useState(false);
  const [editingPersyaratanId, setEditingPersyaratanId] = useState<
    number | null
  >(null);
  const [persyaratanForm, setPersyaratanForm] = useState(
    DEFAULT_PERSYARATAN_FORM,
  );
  const [modalError, setModalError] = useState("");

  // Konfirmasi hapus
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: "jurusan" | "persyaratan";
    id: number;
    label: string;
  } | null>(null);

  function openCreateJurusan() {
    setMessage(null);
    setModalError("");
    setEditingJurusanId(null);
    setJurusanForm(DEFAULT_JURUSAN_FORM);
    setJurusanModalOpen(true);
  }

  function openEditJurusan(row: JurusanAdminRow) {
    setMessage(null);
    setModalError("");
    setEditingJurusanId(row.id);
    setJurusanForm({
      kode_jurusan: row.kode_jurusan,
      nama_jurusan: row.nama_jurusan,
      deskripsi: row.deskripsi,
      kata_kunci: row.kata_kunci,
      foto_url: row.foto_url,
      video_url: row.video_url ?? "",
      kuota: String(row.kuota),
      is_aktif: row.is_aktif,
    });
    setJurusanModalOpen(true);
  }

  async function handleSubmitJurusan(e: FormEvent) {
    e.preventDefault();
    setModalError("");
    setMessage(null);

    const parsed = parseJurusanPayload(
      {
        kode_jurusan: jurusanForm.kode_jurusan,
        nama_jurusan: jurusanForm.nama_jurusan,
        deskripsi: jurusanForm.deskripsi,
        kata_kunci: jurusanForm.kata_kunci,
        foto_url: jurusanForm.foto_url,
        video_url: jurusanForm.video_url,
        kuota: Number(jurusanForm.kuota),
        is_aktif: jurusanForm.is_aktif,
      },
      true,
    );
    if (!parsed.ok) {
      setModalError(parsed.error);
      return;
    }

    setSubmitting(true);
    try {
      const url = editingJurusanId
        ? `/api/admin/jurusan/${editingJurusanId}`
        : "/api/admin/jurusan";
      const method = editingJurusanId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data?.error || "Gagal menyimpan data jurusan.");
        setSubmitting(false);
        return;
      }

      setJurusanModalOpen(false);
      setMessage({
        type: "success",
        text: data?.message || "Data jurusan berhasil disimpan.",
      });
      router.refresh();
    } catch {
      setModalError("Terjadi kesalahan jaringan.");
    } finally {
      setSubmitting(false);
    }
  }

  function openCreatePersyaratan() {
    setMessage(null);
    setModalError("");
    setEditingPersyaratanId(null);
    setPersyaratanForm(DEFAULT_PERSYARATAN_FORM);
    setPersyaratanModalOpen(true);
  }

  function openEditPersyaratan(row: PersyaratanAdminRow) {
    setMessage(null);
    setModalError("");
    setEditingPersyaratanId(row.id);
    setPersyaratanForm({
      kode: row.kode,
      nama: row.nama,
      wajib: row.wajib,
      format: row.format,
      ukuran_maks_mb: String(row.ukuran_maks_mb),
      keterangan: row.keterangan ?? "",
      is_aktif: row.is_aktif,
    });
    setPersyaratanModalOpen(true);
  }

  async function handleSubmitPersyaratan(e: FormEvent) {
    e.preventDefault();
    setModalError("");
    setMessage(null);

    const parsed = parsePersyaratanPayload(
      {
        kode: persyaratanForm.kode,
        nama: persyaratanForm.nama,
        wajib: persyaratanForm.wajib,
        format: persyaratanForm.format,
        ukuran_maks_mb: Number(persyaratanForm.ukuran_maks_mb),
        keterangan: persyaratanForm.keterangan,
        is_aktif: persyaratanForm.is_aktif,
      },
      true,
    );
    if (!parsed.ok) {
      setModalError(parsed.error);
      return;
    }

    setSubmitting(true);
    try {
      const url = editingPersyaratanId
        ? `/api/admin/persyaratan/${editingPersyaratanId}`
        : "/api/admin/persyaratan";
      const method = editingPersyaratanId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data?.error || "Gagal menyimpan data persyaratan.");
        setSubmitting(false);
        return;
      }

      setPersyaratanModalOpen(false);
      setMessage({
        type: "success",
        text: data?.message || "Data persyaratan berhasil disimpan.",
      });
      router.refresh();
    } catch {
      setModalError("Terjadi kesalahan jaringan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function executeDelete() {
    if (!confirmDelete) return;
    setSubmitting(true);
    setMessage(null);

    try {
      const url =
        confirmDelete.kind === "jurusan"
          ? `/api/admin/jurusan/${confirmDelete.id}`
          : `/api/admin/persyaratan/${confirmDelete.id}`;

      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json();

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data?.error || "Gagal menghapus data.",
        });
      } else {
        setMessage({
          type: "success",
          text: data?.message || "Data berhasil dihapus.",
        });
        router.refresh();
      }
    } catch {
      setMessage({ type: "error", text: "Terjadi kesalahan jaringan." });
    } finally {
      setConfirmDelete(null);
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div
          role={message.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            message.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {message.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Tab Switcher + Action Button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("jurusan")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "jurusan"
                ? "bg-[#1e293b] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Jurusan ({jurusanList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("persyaratan")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "persyaratan"
                ? "bg-[#1e293b] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            Persyaratan Berkas ({persyaratanList.length})
          </button>
        </div>

        {activeTab === "jurusan" ? (
          <Button
            type="button"
            variant="primary"
            onClick={openCreateJurusan}
            className="gap-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Jurusan
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            onClick={openCreatePersyaratan}
            className="gap-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Persyaratan
          </Button>
        )}
      </div>

      {/* Tabel Jurusan */}
      {activeTab === "jurusan" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Kode</th>
                  <th className="px-5 py-3.5">Nama Jurusan</th>
                  <th className="px-5 py-3.5">Kata Kunci AI</th>
                  <th className="px-5 py-3.5">Kuota</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jurusanList.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#1e293b]">
                      {row.kode_jurusan}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#1e293b]">
                        {row.nama_jurusan}
                      </p>
                      <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500">
                        {row.deskripsi}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {row.kata_kunci}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#1e293b]">
                      {row.kuota} kursi
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        status={row.is_aktif ? "Aktif" : "Nonaktif"}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/master/jurusan/${row.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-50"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Detail
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditJurusan(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              kind: "jurusan",
                              id: row.id,
                              label: row.nama_jurusan,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Kode</th>
                  <th className="px-5 py-3.5">Nama Persyaratan</th>
                  <th className="px-5 py-3.5">Kategori</th>
                  <th className="px-5 py-3.5">Format &amp; Ukuran</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {persyaratanList.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#1e293b]">
                      {row.kode}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#1e293b]">{row.nama}</p>
                      {row.keterangan && (
                        <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500">
                          {row.keterangan}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={row.wajib ? "Wajib" : "Opsional"} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <span className="font-semibold text-[#1e293b]">
                        {row.format}
                      </span>{" "}
                      · Maks {row.ukuran_maks_mb} MB
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        status={row.is_aktif ? "Aktif" : "Nonaktif"}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditPersyaratan(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              kind: "persyaratan",
                              id: row.id,
                              label: row.nama,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Form Jurusan */}
      <ModalDialog
        open={jurusanModalOpen}
        onClose={() => setJurusanModalOpen(false)}
        title={editingJurusanId ? "Edit Jurusan" : "Tambah Jurusan Baru"}
        subtitle="Lengkapi informasi kompetensi keahlian beserta kata kunci untuk rekomendasi AI."
      >
        <form onSubmit={handleSubmitJurusan} noValidate className="space-y-4">
          {modalError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{modalError}</span>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
                Kode Jurusan
              </label>
              <input
                type="text"
                required
                minLength={VALIDATION_LIMITS.kodeJurusanMin}
                maxLength={VALIDATION_LIMITS.kodeJurusanMax}
                value={jurusanForm.kode_jurusan}
                onChange={(e) =>
                  setJurusanForm((prev) => ({
                    ...prev,
                    kode_jurusan: e.target.value,
                  }))
                }
                placeholder="RPL"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
                Kuota Kursi
              </label>
              <input
                type="number"
                min={VALIDATION_LIMITS.kuotaMin}
                max={VALIDATION_LIMITS.kuotaMax}
                required
                value={jurusanForm.kuota}
                onChange={(e) =>
                  setJurusanForm((prev) => ({ ...prev, kuota: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
              Nama Jurusan
            </label>
            <input
              type="text"
              required
              minLength={VALIDATION_LIMITS.namaJurusanMin}
              maxLength={VALIDATION_LIMITS.namaJurusanMax}
              value={jurusanForm.nama_jurusan}
              onChange={(e) =>
                setJurusanForm((prev) => ({
                  ...prev,
                  nama_jurusan: e.target.value,
                }))
              }
              placeholder="Rekayasa Perangkat Lunak"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
              Deskripsi Lengkap
            </label>
            <textarea
              required
              minLength={VALIDATION_LIMITS.deskripsiJurusanMin}
              maxLength={VALIDATION_LIMITS.deskripsiJurusanMax}
              rows={3}
              value={jurusanForm.deskripsi}
              onChange={(e) =>
                setJurusanForm((prev) => ({
                  ...prev,
                  deskripsi: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
              Kata Kunci
            </label>
            <input
              type="text"
              required
              minLength={VALIDATION_LIMITS.kataKunciMin}
              maxLength={VALIDATION_LIMITS.kataKunciMax}
              value={jurusanForm.kata_kunci}
              onChange={(e) =>
                setJurusanForm((prev) => ({
                  ...prev,
                  kata_kunci: e.target.value,
                }))
              }
              placeholder="coding, web, aplikasi, teknologi"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
                URL Foto Sampul
              </label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.urlMax}
                value={jurusanForm.foto_url}
                onChange={(e) =>
                  setJurusanForm((prev) => ({
                    ...prev,
                    foto_url: e.target.value,
                  }))
                }
                placeholder="/images/jurusan/rpl.png"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
                URL Video Profil
              </label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.urlMax}
                value={jurusanForm.video_url}
                onChange={(e) =>
                  setJurusanForm((prev) => ({
                    ...prev,
                    video_url: e.target.value,
                  }))
                }
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={jurusanForm.is_aktif}
              onChange={(e) =>
                setJurusanForm((prev) => ({
                  ...prev,
                  is_aktif: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-cyan-600"
            />
            Jurusan Aktif Dibuka
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setJurusanModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Simpan Jurusan
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Form Persyaratan */}
      <ModalDialog
        open={persyaratanModalOpen}
        onClose={() => setPersyaratanModalOpen(false)}
        title={
          editingPersyaratanId
            ? "Edit Persyaratan Berkas"
            : "Tambah Persyaratan Berkas"
        }
        subtitle="Atur jenis dokumen, sifat wajib/opsional, format yang diterima, dan batas ukuran file."
      >
        <form
          onSubmit={handleSubmitPersyaratan}
          noValidate
          className="space-y-4"
        >
          {modalError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{modalError}</span>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
                Kode Persyaratan
              </label>
              <input
                type="text"
                required
                minLength={VALIDATION_LIMITS.kodePersyaratanMin}
                maxLength={VALIDATION_LIMITS.kodePersyaratanMax}
                value={persyaratanForm.kode}
                onChange={(e) =>
                  setPersyaratanForm((prev) => ({
                    ...prev,
                    kode: e.target.value,
                  }))
                }
                placeholder="IJAZAH_SKL"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
                Ukuran Maksimal (MB)
              </label>
              <input
                type="number"
                min={VALIDATION_LIMITS.ukuranMaksMbMin}
                max={VALIDATION_LIMITS.ukuranMaksMbMax}
                required
                value={persyaratanForm.ukuran_maks_mb}
                onChange={(e) =>
                  setPersyaratanForm((prev) => ({
                    ...prev,
                    ukuran_maks_mb: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
                Nama Dokumen
              </label>
              <input
                type="text"
                required
                minLength={VALIDATION_LIMITS.namaPersyaratanMin}
                maxLength={VALIDATION_LIMITS.namaPersyaratanMax}
                value={persyaratanForm.nama}
                onChange={(e) =>
                  setPersyaratanForm((prev) => ({
                    ...prev,
                    nama: e.target.value,
                  }))
                }
                placeholder="Scan Ijazah / SKL SMP"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
                Format Diizinkan
              </label>
              <input
                type="text"
                required
                value={persyaratanForm.format}
                onChange={(e) =>
                  setPersyaratanForm((prev) => ({
                    ...prev,
                    format: e.target.value,
                  }))
                }
                placeholder="pdf,jpg,png"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1e293b]">
              Keterangan Tambahan
            </label>
            <textarea
              rows={2}
              maxLength={VALIDATION_LIMITS.keteranganMax}
              value={persyaratanForm.keterangan}
              onChange={(e) =>
                setPersyaratanForm((prev) => ({
                  ...prev,
                  keterangan: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={persyaratanForm.wajib}
                onChange={(e) =>
                  setPersyaratanForm((prev) => ({
                    ...prev,
                    wajib: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-cyan-600"
              />
              Dokumen Wajib Diunggah
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={persyaratanForm.is_aktif}
                onChange={(e) =>
                  setPersyaratanForm((prev) => ({
                    ...prev,
                    is_aktif: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-cyan-600"
              />
              Aktif
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPersyaratanModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Simpan Persyaratan
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Konfirmasi Hapus */}
      <ModalDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Konfirmasi Hapus Data"
        subtitle={`Apakah Anda yakin ingin menghapus "${confirmDelete?.label ?? ""}"?`}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setConfirmDelete(null)}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={submitting}
            onClick={executeDelete}
          >
            Ya, Hapus
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
