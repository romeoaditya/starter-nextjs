import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-6 py-16 text-center">
      <span className="mb-4 inline-flex items-center rounded-full border border-cyan-200 bg-cyan-50 px-3.5 py-1 text-xs font-semibold text-cyan-700">
        Next.js 16 &bull; Prisma 7 &bull; NextAuth &bull; Tailwind CSS v4
      </span>

      <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-slate-800 sm:text-5xl sm:leading-[1.15]">
        Full-Stack Starter Kit Siap Dikembangkan
      </h1>

      <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
        Fondasi awal telah dikonfigurasi dengan Prisma + SQLite, NextAuth
        Credentials Provider, TypeScript, dan struktur folder App Router
        <code className="mx-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
          (public)
        </code>
        ,
        <code className="mx-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
          admin
        </code>
        , dan
        <code className="mx-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
          api
        </code>
        .
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
        <Link
          href="/api/health"
          className="inline-flex items-center justify-center rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-900"
        >
          Cek API Health
        </Link>
        <Link
          href="/admin"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Panel Admin Starter
        </Link>
      </div>
    </main>
  );
}
