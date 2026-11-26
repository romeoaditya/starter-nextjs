"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface BiodataInitialValues {
  nik: string;
  nisn: string;
  nama_lengkap: string;
  jenis_kelamin: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  agama: string;
  no_hp: string;
  alamat: string;
  asal_sekolah: string;
  jurusan_sekolah: string;
  tahun_lulus: string;
  nama_ayah: string;
  nama_ibu: string;
  pekerjaan_ortu: string;
}

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20";

const ERROR_INPUT_CLASS =
  "w-full rounded-xl border border-rose-400 bg-rose-50/30 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20";

const STEPS = [
  {
    id: 0,
    title: "Identitas Pribadi",
    subtitle: "NIK, NISN, dan data kelahiran",
  },
  {
    id: 1,
    title: "Kontak & Alamat",
    subtitle: "Nomor aktif dan domisili",
  },
  {
    id: 2,
    title: "Sekolah Asal",
    subtitle: "Riwayat pendidikan terakhir",
  },
  {
    id: 3,
    title: "Data Orang Tua",
    subtitle: "Informasi ayah, ibu, dan pekerjaan",
  },
] as const;

function validateBiodataStep(
  stepIndex: number,
  form: BiodataInitialValues
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (stepIndex === 0) {
    if (form.nama_lengkap.trim().length < 2) {
      errors.nama_lengkap = "Nama lengkap wajib diisi.";
    }
    if (!/^\d{16}$/.test(form.nik.trim())) {
      errors.nik = "NIK harus terdiri dari tepat 16 digit angka.";
    }
    if (!/^\d{10}$/.test(form.nisn.trim())) {
      errors.nisn = "NISN harus terdiri dari tepat 10 digit angka.";
    }
    if (!["Laki-laki", "Perempuan"].includes(form.jenis_kelamin)) {
      errors.jenis_kelamin = "Pilih jenis kelamin.";
    }
    if (!form.agama) {
      errors.agama = "Agama wajib dipilih.";
    }
    if (!form.tempat_lahir.trim()) {
      errors.tempat_lahir = "Tempat lahir wajib diisi.";
    }
    if (!form.tanggal_lahir) {
      errors.tanggal_lahir = "Tanggal lahir wajib diisi.";
    }
  }

  if (stepIndex === 1) {
    if (!/^\d{9,15}$/.test(form.no_hp.trim())) {
      errors.no_hp = "Nomor HP harus berupa angka (9–15 digit).";
    }
    if (form.alamat.trim().length < 5) {
      errors.alamat = "Alamat lengkap wajib diisi.";
    }
  }

  if (stepIndex === 2) {
    if (!form.asal_sekolah.trim()) {
      errors.asal_sekolah = "Asal sekolah wajib diisi.";
    }
    if (!form.jurusan_sekolah.trim()) {
      errors.jurusan_sekolah = "Jurusan sekolah wajib diisi.";
    }
    const year = Number(form.tahun_lulus);
    if (!Number.isInteger(year) || year < 1990 || year > 2030) {
      errors.tahun_lulus = "Tahun lulus harus di antara 1990–2030.";
    }
  }

  if (stepIndex === 3) {
    if (!form.nama_ayah.trim()) {
      errors.nama_ayah = "Nama ayah wajib diisi.";
    }
    if (!form.nama_ibu.trim()) {
      errors.nama_ibu = "Nama ibu wajib diisi.";
    }
    if (!form.pekerjaan_ortu.trim()) {
      errors.pekerjaan_ortu = "Pekerjaan orang tua wajib diisi.";
    }
  }

  return errors;
}

export function BiodataForm({
  initialValues,
  nextHref = "/daftar/pilih-jalur",
  nextLabel = "Simpan & Lanjut Pilih Jalur",
}: {
  initialValues: BiodataInitialValues;
  nextHref?: string;
  nextLabel?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(() => {
    let unlocked = 0;
    for (let i = 0; i < STEPS.length - 1; i++) {
      if (Object.keys(validateBiodataStep(i, initialValues)).length === 0) {
        unlocked = i + 1;
      } else {
        break;
      }
    }
    return unlocked;
  });
  const [form, setForm] = useState<BiodataInitialValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function updateField(name: keyof BiodataInitialValues, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function handleNextStep() {
    setServerError("");
    const stepErrors = validateBiodataStep(step, form);
    if (Object.keys(stepErrors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...stepErrors }));
      setServerError("Lengkapi kolom pada langkah ini sebelum melanjutkan.");
      return;
    }
    const nextStep = Math.min(STEPS.length - 1, step + 1);
    setMaxUnlockedStep((prev) => Math.max(prev, nextStep));
    setStep(nextStep);
  }

  function handleStepClick(targetId: number) {
    if (targetId > maxUnlockedStep) {
      return;
    }
    setServerError("");
    setStep(targetId);
  }

  function handlePrevStep() {
    setServerError("");
    setStep((prev) => Math.max(0, prev - 1));
  }

  async function submitBiodata(redirectAfter: boolean) {
    setServerError("");
    setSuccessMsg("");

    const allErrors: Record<string, string> = {};
    let firstInvalidStep = -1;
    for (let i = 0; i < STEPS.length; i++) {
      const errs = validateBiodataStep(i, form);
      if (Object.keys(errs).length > 0) {
        Object.assign(allErrors, errs);
        if (firstInvalidStep === -1) firstInvalidStep = i;
      }
    }

    if (Object.keys(allErrors).length > 0) {
      setFieldErrors(allErrors);
      if (firstInvalidStep !== -1) setStep(firstInvalidStep);
      setServerError("Periksa kembali kolom yang masih belum sesuai.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/pendaftar/biodata", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          tahun_lulus: Number(form.tahun_lulus),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data?.errors && typeof data.errors === "object") {
          setFieldErrors(data.errors);
        }
        setServerError(data?.error || "Gagal menyimpan biodata.");
        return;
      }

      setSuccessMsg("Biodata berhasil disimpan.");
      router.refresh();
      if (redirectAfter) {
        router.push(nextHref);
      }
    } catch {
      setServerError("Terjadi gangguan jaringan saat menyimpan biodata.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void submitBiodata(false);
  }

  const currentStepMeta = STEPS[step];

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Minimalist Horizontal Stepper */}
      <div className="py-2">
        <div className="flex flex-wrap items-center gap-y-3">
          {STEPS.map((item, idx) => {
            const isCurrent = item.id === step;
            const isUnlocked = item.id <= maxUnlockedStep;
            const isCompleted = item.id < step;

            return (
              <div
                key={item.id}
                className={`flex items-center ${
                  idx < STEPS.length - 1 ? "flex-1 min-w-[140px]" : ""
                }`}
              >
                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => handleStepClick(item.id)}
                  className={`flex items-center gap-2.5 text-left transition ${
                    isUnlocked
                      ? "cursor-pointer"
                      : "cursor-not-allowed opacity-70"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                      isCurrent
                        ? "bg-[#06b6d4] text-white"
                        : isCompleted
                        ? "bg-emerald-500 text-white"
                        : isUnlocked
                        ? "bg-[#1e293b] text-white"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      item.id + 1
                    )}
                  </span>
                  <span
                    className={`whitespace-nowrap text-xs sm:text-sm font-semibold ${
                      isCurrent
                        ? "text-[#0891b2]"
                        : isUnlocked
                        ? "text-[#1e293b]"
                        : "text-slate-400"
                    }`}
                  >
                    {item.title}
                  </span>
                </button>

                {idx < STEPS.length - 1 && (
                  <div
                    className={`mx-3 hidden h-px flex-1 sm:block ${
                      isCompleted ? "bg-emerald-300" : "bg-slate-200"
                    }`}
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-700"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Active Step Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-7">
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#1e293b]">
              {step + 1}. {currentStepMeta.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {currentStepMeta.subtitle}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {step + 1} / {STEPS.length}
          </span>
        </div>

        {/* Step 1: Identitas Pribadi */}
        {step === 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="nama_lengkap" className="block text-sm font-medium text-slate-700">
                Nama Lengkap
              </label>
              <input
                id="nama_lengkap"
                type="text"
                value={form.nama_lengkap}
                onChange={(e) => updateField("nama_lengkap", e.target.value)}
                placeholder="Sesuai akta kelahiran / ijazah"
                className={fieldErrors.nama_lengkap ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.nama_lengkap && (
                <p className="text-xs text-rose-600">{fieldErrors.nama_lengkap}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="nik" className="block text-sm font-medium text-slate-700">
                NIK (16 Digit)
              </label>
              <input
                id="nik"
                type="text"
                inputMode="numeric"
                maxLength={16}
                value={form.nik}
                onChange={(e) => updateField("nik", e.target.value.replace(/\D/g, ""))}
                placeholder="3201xxxxxxxxxxxx"
                className={fieldErrors.nik ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.nik && (
                <p className="text-xs text-rose-600">{fieldErrors.nik}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="nisn" className="block text-sm font-medium text-slate-700">
                NISN (10 Digit)
              </label>
              <input
                id="nisn"
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={form.nisn}
                onChange={(e) => updateField("nisn", e.target.value.replace(/\D/g, ""))}
                placeholder="00xxxxxxxx"
                className={fieldErrors.nisn ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.nisn && (
                <p className="text-xs text-rose-600">{fieldErrors.nisn}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="jenis_kelamin" className="block text-sm font-medium text-slate-700">
                Jenis Kelamin
              </label>
              <select
                id="jenis_kelamin"
                value={form.jenis_kelamin}
                onChange={(e) => updateField("jenis_kelamin", e.target.value)}
                className={fieldErrors.jenis_kelamin ? ERROR_INPUT_CLASS : INPUT_CLASS}
              >
                <option value="">Pilih jenis kelamin</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
              {fieldErrors.jenis_kelamin && (
                <p className="text-xs text-rose-600">{fieldErrors.jenis_kelamin}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="agama" className="block text-sm font-medium text-slate-700">
                Agama
              </label>
              <select
                id="agama"
                value={form.agama}
                onChange={(e) => updateField("agama", e.target.value)}
                className={fieldErrors.agama ? ERROR_INPUT_CLASS : INPUT_CLASS}
              >
                <option value="">Pilih agama</option>
                <option value="Islam">Islam</option>
                <option value="Kristen">Kristen</option>
                <option value="Katolik">Katolik</option>
                <option value="Hindu">Hindu</option>
                <option value="Buddha">Buddha</option>
                <option value="Konghucu">Konghucu</option>
              </select>
              {fieldErrors.agama && (
                <p className="text-xs text-rose-600">{fieldErrors.agama}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tempat_lahir" className="block text-sm font-medium text-slate-700">
                Tempat Lahir
              </label>
              <input
                id="tempat_lahir"
                type="text"
                value={form.tempat_lahir}
                onChange={(e) => updateField("tempat_lahir", e.target.value)}
                placeholder="Kota / Kabupaten kelahiran"
                className={fieldErrors.tempat_lahir ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.tempat_lahir && (
                <p className="text-xs text-rose-600">{fieldErrors.tempat_lahir}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tanggal_lahir" className="block text-sm font-medium text-slate-700">
                Tanggal Lahir
              </label>
              <input
                id="tanggal_lahir"
                type="date"
                value={form.tanggal_lahir}
                onChange={(e) => updateField("tanggal_lahir", e.target.value)}
                className={fieldErrors.tanggal_lahir ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.tanggal_lahir && (
                <p className="text-xs text-rose-600">{fieldErrors.tanggal_lahir}</p>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Kontak & Domisili */}
        {step === 1 && (
          <div className="grid gap-5">
            <div className="space-y-1.5 sm:max-w-sm">
              <label htmlFor="no_hp" className="block text-sm font-medium text-slate-700">
                Nomor HP / WhatsApp
              </label>
              <input
                id="no_hp"
                type="tel"
                inputMode="numeric"
                maxLength={15}
                value={form.no_hp}
                onChange={(e) => updateField("no_hp", e.target.value.replace(/\D/g, ""))}
                placeholder="0812xxxxxxxx"
                className={fieldErrors.no_hp ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.no_hp && (
                <p className="text-xs text-rose-600">{fieldErrors.no_hp}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="alamat" className="block text-sm font-medium text-slate-700">
                Alamat Lengkap
              </label>
              <textarea
                id="alamat"
                rows={4}
                value={form.alamat}
                onChange={(e) => updateField("alamat", e.target.value)}
                placeholder="Nama jalan, RT/RW, kelurahan, kecamatan, kota/kabupaten"
                className={fieldErrors.alamat ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.alamat && (
                <p className="text-xs text-rose-600">{fieldErrors.alamat}</p>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Sekolah Asal */}
        {step === 2 && (
          <div className="grid gap-5 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="asal_sekolah" className="block text-sm font-medium text-slate-700">
                Nama Sekolah Asal (SMA/SMK/MA)
              </label>
              <input
                id="asal_sekolah"
                type="text"
                value={form.asal_sekolah}
                onChange={(e) => updateField("asal_sekolah", e.target.value)}
                placeholder="Contoh: SMAN 1 Bandung"
                className={fieldErrors.asal_sekolah ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.asal_sekolah && (
                <p className="text-xs text-rose-600">{fieldErrors.asal_sekolah}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tahun_lulus" className="block text-sm font-medium text-slate-700">
                Tahun Lulus
              </label>
              <input
                id="tahun_lulus"
                type="number"
                min={1990}
                max={2030}
                value={form.tahun_lulus}
                onChange={(e) => updateField("tahun_lulus", e.target.value)}
                placeholder="2026"
                className={fieldErrors.tahun_lulus ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.tahun_lulus && (
                <p className="text-xs text-rose-600">{fieldErrors.tahun_lulus}</p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-3">
              <label htmlFor="jurusan_sekolah" className="block text-sm font-medium text-slate-700">
                Jurusan / Peminatan Sekolah
              </label>
              <input
                id="jurusan_sekolah"
                type="text"
                value={form.jurusan_sekolah}
                onChange={(e) => updateField("jurusan_sekolah", e.target.value)}
                placeholder="Contoh: IPA / IPS / Rekayasa Perangkat Lunak"
                className={fieldErrors.jurusan_sekolah ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.jurusan_sekolah && (
                <p className="text-xs text-rose-600">{fieldErrors.jurusan_sekolah}</p>
              )}
            </div>
          </div>
        )}

        {/* Step 4: Data Orang Tua */}
        {step === 3 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="nama_ayah" className="block text-sm font-medium text-slate-700">
                Nama Ayah
              </label>
              <input
                id="nama_ayah"
                type="text"
                value={form.nama_ayah}
                onChange={(e) => updateField("nama_ayah", e.target.value)}
                placeholder="Nama lengkap ayah"
                className={fieldErrors.nama_ayah ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.nama_ayah && (
                <p className="text-xs text-rose-600">{fieldErrors.nama_ayah}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="nama_ibu" className="block text-sm font-medium text-slate-700">
                Nama Ibu
              </label>
              <input
                id="nama_ibu"
                type="text"
                value={form.nama_ibu}
                onChange={(e) => updateField("nama_ibu", e.target.value)}
                placeholder="Nama lengkap ibu"
                className={fieldErrors.nama_ibu ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.nama_ibu && (
                <p className="text-xs text-rose-600">{fieldErrors.nama_ibu}</p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="pekerjaan_ortu" className="block text-sm font-medium text-slate-700">
                Pekerjaan Orang Tua / Wali
              </label>
              <input
                id="pekerjaan_ortu"
                type="text"
                value={form.pekerjaan_ortu}
                onChange={(e) => updateField("pekerjaan_ortu", e.target.value)}
                placeholder="Contoh: Wiraswasta / Pegawai Negeri / Karyawan Swasta"
                className={fieldErrors.pekerjaan_ortu ? ERROR_INPUT_CLASS : INPUT_CLASS}
              />
              {fieldErrors.pekerjaan_ortu && (
                <p className="text-xs text-rose-600">{fieldErrors.pekerjaan_ortu}</p>
              )}
            </div>
          </div>
        )}

        {/* Step Navigation Footer */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <div>
            {step > 0 && (
              <Button
                type="button"
                variant="secondary"
                onClick={handlePrevStep}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Sebelumnya
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {step < STEPS.length - 1 ? (
              <Button
                key="btn-next-step"
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  handleNextStep();
                }}
              >
                Selanjutnya
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <>
                <Button
                  key="btn-save-biodata"
                  type="button"
                  variant="secondary"
                  loading={isSaving}
                  onClick={() => void submitBiodata(false)}
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Simpan Biodata
                </Button>
                <Button
                  key="btn-save-continue"
                  type="button"
                  loading={isSaving}
                  onClick={() => void submitBiodata(true)}
                >
                  {nextLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </>
            )}
          </div>
        </div>
      </section>
    </form>
  );
}
