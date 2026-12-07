import { redirect } from "next/navigation";
import { Award, Database, Mail, ShieldCheck } from "lucide-react";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  BIAYA_PER_JURUSAN,
  MAX_JURUSAN_PILIHAN,
  formatRupiah,
  formatTanggal,
} from "@/lib/spmb";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function AdminPengaturanPage() {
  const session = await getAuthSession();
  if (!session?.user || session.user.role !== "admin") {
    redirect("/login");
  }

  const [adminUser, jurusanAktifCount, persyaratanAktifCount] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: Number(session.user.id) },
        select: {
          nama: true,
          email: true,
          role: true,
          is_active: true,
          created_at: true,
        },
      }),
      prisma.jurusan.count({ where: { is_aktif: true } }),
      prisma.persyaratan.count({ where: { is_aktif: true } }),
    ]);

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="mb-4 flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1e293b] text-cyan-300">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1e293b]">Akun Admin</h2>
            <p className="text-xs text-slate-500">
              Detail akun pengelola aktif
            </p>
          </div>
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Nama</dt>
            <dd className="font-semibold text-[#1e293b]">
              {adminUser?.nama ?? session.user.name ?? "Administrator"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="flex items-center gap-2 text-slate-500">
              <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Email
            </dt>
            <dd className="font-semibold text-[#1e293b]">
              {adminUser?.email ?? session.user.email}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Role</dt>
            <dd className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
              {adminUser?.role ?? session.user.role}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Status</dt>
            <dd>
              <StatusBadge
                status={adminUser?.is_active ? "Aktif" : "Nonaktif"}
              />
            </dd>
          </div>
          {adminUser?.created_at && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Dibuat Pada</dt>
              <dd className="font-medium text-slate-700">
                {formatTanggal(adminUser.created_at)}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="mb-4 flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
            <Award className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1e293b]">
              Aturan Pendaftaran SPMB SMK Tunas Media
            </h2>
            <p className="text-xs text-slate-500">
              Biaya jurusan &amp; ringkasan master data aktif
            </p>
          </div>
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">Biaya per Jurusan</dt>
            <dd className="font-bold text-[#1e293b]">
              {formatRupiah(BIAYA_PER_JURUSAN)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">Maksimal Pilihan Jurusan</dt>
            <dd className="font-bold text-[#1e293b]">
              {MAX_JURUSAN_PILIHAN} Jurusan
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <dt className="flex items-center gap-2 text-slate-500">
              <Database className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Jurusan Aktif
            </dt>
            <dd className="font-semibold text-cyan-700">
              {jurusanAktifCount} Jurusan
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">Persyaratan Berkas Aktif</dt>
            <dd className="font-semibold text-cyan-700">
              {persyaratanAktifCount} Item
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
