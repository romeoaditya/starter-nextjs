import Link from "next/link";

export default function PublicHomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-6 py-16 text-center">
      <span className="mb-4 inline-flex items-center rounded-full border border-cyan-200 bg-cyan-50 px-3.5 py-1 text-xs font-semibold text-cyan-700">
        SPMB Tahun Akademik 2026/2027
      </span>
      <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-slate-800 sm:text-5xl sm:leading-[1.15]">
        Daftar Resmi Tanpa Perlu Datang ke Kampus
      </h1>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
        Lengkapi biodata, pilih jalur dan program studi, unggah berkas, hingga
        pantau hasil seleksi langsung dari akun Anda.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
        <Link
          href="/login"
          className="btn-primary inline-flex items-center justify-center px-6 py-3 text-sm font-semibold"
        >
          Masuk
        </Link>
        <Link
          href="/register"
          className="inline-flex items-center justify-center rounded-[12px] border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Buat Akun Baru
        </Link>
      </div>
    </main>
  );
}
