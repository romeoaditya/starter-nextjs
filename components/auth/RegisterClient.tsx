"use client";

import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { Button } from "@/components/ui/Button";
import {
  VALIDATION_LIMITS,
  validateApplicantProfileFields,
  validateEmail,
  validatePassword,
} from "@/lib/validation";

export function RegisterClient() {
  const router = useRouter();

  const [nama, setNama] = useState("");
  const [asalSekolah, setAsalSekolah] = useState("");
  const [noHp, setNoHp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const trimmedNama = nama.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedAsal = asalSekolah.trim() || null;
    const trimmedHp = noHp.trim() || null;

    if (!trimmedNama || !trimmedEmail || !password || !confirmPassword) {
      setError("Nama lengkap, email, dan kata sandi wajib diisi.");
      return;
    }

    const profileError = validateApplicantProfileFields({
      nama: trimmedNama,
      asal_sekolah: trimmedAsal,
      no_hp: trimmedHp,
    });
    if (profileError) {
      setError(profileError);
      return;
    }

    const emailError = validateEmail(trimmedEmail);
    if (emailError) {
      setError(emailError);
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: trimmedNama,
          asal_sekolah: asalSekolah.trim(),
          no_hp: noHp.trim(),
          email: trimmedEmail,
          password,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data?.error || "Registrasi gagal. Silakan coba lagi.");
        return;
      }

      const loginResult = await signIn("credentials", {
        email: trimmedEmail,
        password,
        redirect: false,
      });

      if (loginResult?.ok) {
        router.push("/daftar");
        router.refresh();
      } else {
        router.push("/login?registered=1");
      }
    } catch {
      setError("Gagal menghubungi server. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }

  const INPUT_CLASS =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20";

  return (
    <AuthCardShell
      title="Daftar Akun SPMB Tunas Media"
      subtitle="Buat akun baru untuk mendaftar jurusan di SMK Tunas Media"
      footerText="Sudah memiliki akun?"
      footerLinkText="Masuk di sini"
      footerHref="/login"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="register-nama"
            className="block text-sm font-medium text-slate-700"
          >
            Nama Lengkap
          </label>
          <input
            id="register-nama"
            name="nama"
            type="text"
            required
            minLength={VALIDATION_LIMITS.namaMin}
            maxLength={VALIDATION_LIMITS.namaMax}
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Nama sesuai ijazah SMP/MTs"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="register-asal"
              className="block text-sm font-medium text-slate-700"
            >
              Asal Sekolah (SMP/MTs)
            </label>
            <input
              id="register-asal"
              name="asal_sekolah"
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
              htmlFor="register-hp"
              className="block text-sm font-medium text-slate-700"
            >
              No. HP / WhatsApp
            </label>
            <input
              id="register-hp"
              name="no_hp"
              type="tel"
              maxLength={VALIDATION_LIMITS.noHpMax}
              value={noHp}
              onChange={(e) => setNoHp(e.target.value.replace(/\D/g, ""))}
              placeholder="0812xxxxxxxx"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-email"
            className="block text-sm font-medium text-slate-700"
          >
            Alamat Email
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="calon.siswa@email.com"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-slate-700"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={VALIDATION_LIMITS.passwordMin}
                maxLength={VALIDATION_LIMITS.passwordMax}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className={`${INPUT_CLASS} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                }
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-confirm-password"
              className="block text-sm font-medium text-slate-700"
            >
              Konfirmasi Sandi
            </label>
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={VALIDATION_LIMITS.passwordMin}
              maxLength={VALIDATION_LIMITS.passwordMax}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="pt-1">
          <Button type="submit" fullWidth size="lg" loading={isLoading}>
            Daftar Akun Calon Siswa
          </Button>
        </div>
      </form>
    </AuthCardShell>
  );
}
