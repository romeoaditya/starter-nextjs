import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentApplicant } from "@/lib/auth";
import { getApplicantFlowState } from "@/lib/daftar-guard";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/layout/DashboardShell";

export default async function DaftarLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    redirect("/login");
  }

  const flow = await getApplicantFlowState(ctx.user.id);
  const missingBerkasCount = Math.max(
    0,
    flow.requiredCount - flow.uploadedRequiredCount
  );

  const navItems: DashboardNavItem[] = [
    { href: "/daftar", label: "Dashboard", icon: "dashboard", exact: true },
    { href: "/daftar/jurusan", label: "Jurusan SMK", icon: "jalur" },
    {
      href: "/daftar/berkas",
      label: "Unggah Berkas",
      icon: "berkas",
      badge:
        flow.hasPendaftaran && missingBerkasCount > 0
          ? missingBerkasCount
          : undefined,
      disabled: !flow.hasPendaftaran,
      lockedReason: "Pilih minimal 1 jurusan terlebih dahulu",
    },
    {
      href: "/daftar/pembayaran",
      label: "Pembayaran",
      icon: "pembayaran",
      disabled: !flow.hasPendaftaran,
      lockedReason: "Pilih jurusan terlebih dahulu",
    },
    {
      href: "/daftar/status",
      label: "Kartu Peserta",
      icon: "status",
      disabled: !flow.hasPendaftaran,
      lockedReason: "Pilih jurusan terlebih dahulu",
    },
  ];

  const displayName =
    ctx.user.nama || ctx.user.email.split("@")[0] || "Pendaftar";

  return (
    <DashboardShell
      brandTitle="SMK Tunas Media"
      brandSubtitle="SPMB Portal Siswa"
      userName={displayName}
      userEmail={ctx.user.email}
      navItems={navItems}
      pageHeaders={{
        "/daftar/jurusan": {
          title: "Daftar Kompetensi Keahlian (Jurusan)",
          subtitle:
            "Lihat profil jurusan SMK dan pilih maksimal 2 jurusan untuk mendaftar.",
        },
        "/daftar/berkas": {
          title: "Unggah Berkas Persyaratan",
          subtitle:
            "Unggah dokumen sesuai format dan batas ukuran masing-masing persyaratan.",
        },
        "/daftar/pembayaran": {
          title: "Checkout & Pembayaran Pendaftaran",
          subtitle:
            "Total biaya Rp 50.000 per jurusan pilihan, aktif setelah berkas Terverifikasi.",
        },
        "/daftar/status": {
          title: "Status Verifikasi & Kartu Peserta",
          subtitle:
            "Pantau verifikasi admin dan cetak Kartu Peserta setelah pembayaran Sukses.",
        },
        "/daftar/profil": {
          title: "Profil Calon Siswa",
          subtitle: "Perbarui nama lengkap, asal sekolah SMP/MTs, dan nomor HP.",
        },
      }}
      profileHref="/daftar/profil"
    >
      {children}
    </DashboardShell>
  );
}
