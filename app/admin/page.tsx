import Link from "next/link";
import { getAuthSession } from "@/lib/auth";

export default async function AdminStarterPage() {
  const session = await getAuthSession();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
          Admin Route Starter
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-800">
          Struktur Folder Admin Siap Digunakan
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Status sesi saat ini:{" "}
          <span className="font-mono font-semibold text-slate-800">
            {session?.user
              ? `${session.user.email} (${session.user.role})`
              : "Belum login"}
          </span>
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
