"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  VALIDATION_LIMITS,
  validateApplicantProfileFields,
} from "@/lib/validation";

export function ProfilFormClient({
  initialData,
}: {
  initialData: {
    nama: string;
    email: string;
    asal_sekolah: string;
    no_hp: string;
  };
}) {
  const router = useRouter();
  const [nama, setNama] = useState(initialData.nama);
  const [asalSekolah, setAsalSekolah] = useState(initialData.asal_sekolah);
  const [noHp, setNoHp] = useState(initialData.no_hp);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const trimmedNama = nama.trim();
    const trimmedAsal = asalSekolah.trim() || null;
    const trimmedHp = noHp.trim() || null;
    const validationError = validateApplicantProfileFields({
      nama: trimmedNama,
      asal_sekolah: trimmedAsal,
      no_hp: trimmedHp,
    });
    if (validationError) {
      setFeedback({ type: "error", text: validationError });
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama,
          asal_sekolah: asalSekolah,
          no_hp: noHp,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error || "Gagal menyimpan profil.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: "Profil berhasil diperbarui.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi gangguan jaringan.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  const INPUT_CLASS =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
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

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">
          Alamat Email
        </label>
        <input
          type="email"
          disabled
          value={initialData.email}
          className={`${INPUT_CLASS} bg-slate-50 text-slate-500`}
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="profil-nama"
          className="block text-sm font-medium text-slate-700"
        >
          Nama Lengkap (Tampil di Kartu Peserta)
        </label>
        <input
          id="profil-nama"
          type="text"
          required
          minLength={VALIDATION_LIMITS.namaMin}
          maxLength={VALIDATION_LIMITS.namaMax}
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="profil-asal"
            className="block text-sm font-medium text-slate-700"
          >
            Asal Sekolah (SMP/MTs/Sederajat)
          </label>
          <input
            id="profil-asal"
            type="text"
            maxLength={VALIDATION_LIMITS.asalSekolahMax}
            value={asalSekolah}
            onChange={(e) => setAsalSekolah(e.target.value)}
            placeholder="Contoh: SMPN 1 Depok"
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profil-hp"
            className="block text-sm font-medium text-slate-700"
          >
            Nomor HP / WhatsApp
          </label>
          <input
            id="profil-hp"
            type="tel"
            maxLength={VALIDATION_LIMITS.noHpMax}
            value={noHp}
            onChange={(e) => setNoHp(e.target.value.replace(/\D/g, ""))}
            placeholder="0812xxxxxxxx"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" loading={isSaving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          Simpan Perubahan
        </Button>
      </div>
    </form>
  );
}
