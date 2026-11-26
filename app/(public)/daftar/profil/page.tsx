import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Mail, ShieldCheck, UserRound } from "lucide-react";
import { getCurrentPendaftar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatTanggal, isBiodataComplete } from "@/lib/spmb";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function ProfilPage() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: ctx.pendaftar.user_id },
    select: {
      email: true,
      role: true,
      is_active: true,
      created_at: true,
    },
  });

  const p = ctx.pendaftar;
  const biodataReady = isBiodataComplete(p);

  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="mb-4 flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1e293b] text-cyan-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1e293b]">
                Informasi Akun
              </h2>
              <p className="text-xs text-slate-500">
                Kredensial masuk &amp; status akun
              </p>
            </div>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2 text-slate-500">
                <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Email
              </dt>
              <dd className="font-semibold text-[#1e293b]">
                {user?.email ?? ctx.session.user.email}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Role</dt>
              <dd className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {user?.role ?? ctx.session.user.role}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Status Akun</dt>
              <dd>
                <StatusBadge
                  status={user?.is_active ? "valid" : "ditolak"}
                  labelOverride={user?.is_active ? "Aktif" : "Nonaktif"}
                />
              </dd>
            </div>
            {user?.created_at && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Terdaftar Sejak</dt>
                <dd className="font-medium text-slate-700">
                  {formatTanggal(user.created_at)}
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1e293b]">
                  Ringkasan Identitas
                </h2>
                <p className="text-xs text-slate-500">
                  Data dari formulir biodata
                </p>
              </div>
            </div>

            <StatusBadge
              status={biodataReady ? "valid" : "draft"}
              labelOverride={biodataReady ? "Biodata Lengkap" : "Belum Lengkap"}
            />
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Nama Lengkap</dt>
              <dd className="font-semibold text-[#1e293b]">
                {p.nama_lengkap || "-"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">NIK</dt>
              <dd className="font-mono text-xs font-semibold text-slate-700">
                {p.nik || "-"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">NISN</dt>
              <dd className="font-mono text-xs font-semibold text-slate-700">
                {p.nisn || "-"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Asal Sekolah</dt>
              <dd className="font-medium text-slate-700">
                {p.asal_sekolah || "-"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">No. HP</dt>
              <dd className="font-medium text-slate-700">{p.no_hp || "-"}</dd>
            </div>
          </dl>

          <div className="mt-5 border-t border-slate-100 pt-4 text-right">
            <Link
              href="/daftar/biodata"
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
            >
              Ubah Biodata
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
