"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { getSession, signIn, signOut } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { Button } from "@/components/ui/Button";

function LoginForm({ staleSession }: { staleSession: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered") === "1";
  const callbackUrl = searchParams.get("callbackUrl");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (staleSession) {
      void signOut({ redirect: false });
    }
  }, [staleSession]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    setIsLoading(true);
    try {
      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (!result || result.error || !result.ok) {
        setError("Email atau kata sandi salah, atau akun tidak aktif.");
        return;
      }

      const session = await getSession();
      const role = session?.user?.role;

      if (role === "admin") {
        const target =
          callbackUrl && callbackUrl.startsWith("/admin")
            ? callbackUrl
            : "/admin";
        router.push(target);
      } else {
        const target =
          callbackUrl && callbackUrl.startsWith("/daftar")
            ? callbackUrl
            : "/daftar";
        router.push(target);
      }
      router.refresh();
    } catch {
      setError("Gagal menghubungi server. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthCardShell
      title="Masuk ke SPMB Tunas Media"
      subtitle="Masukkan email dan kata sandi akun terdaftar Anda"
      footerText="Belum punya akun pendaftar?"
      footerLinkText="Daftar Sekarang"
      footerHref="/register"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {staleSession && !error && (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
          >
            Sesi Anda sudah tidak berlaku atau akun telah dihapus. Silakan masuk
            kembali.
          </div>
        )}

        {registered && !error && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            Registrasi berhasil. Silakan masuk dengan email dan kata sandi Anda.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="space-y-2">
          <label
            htmlFor="email"
            className="block text-sm font-medium text-slate-700"
          >
            Alamat Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="password"
            className="block text-sm font-medium text-slate-700"
          >
            Kata Sandi
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 pr-11 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
              }
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition hover:text-slate-600"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="pt-1">
          <Button type="submit" fullWidth size="lg" loading={isLoading}>
            Masuk
          </Button>
        </div>
      </form>
    </AuthCardShell>
  );
}

export function LoginClient({
  staleSession = false,
}: {
  staleSession?: boolean;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-sm text-slate-500">
          Memuat halaman login...
        </div>
      }
    >
      <LoginForm staleSession={staleSession} />
    </Suspense>
  );
}
