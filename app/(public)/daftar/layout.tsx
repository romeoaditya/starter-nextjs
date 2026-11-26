import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentPendaftar } from "@/lib/auth";
import { getApplicantFlowState } from "@/lib/daftar-guard";
import { REQUIRED_BERKAS } from "@/lib/spmb";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/layout/DashboardShell";

export default async function DaftarLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await getCurrentPendaftar();

  if (!ctx) {
    redirect("/login");
  }

  const flow = await getApplicantFlowState(ctx.pendaftar);
  const missingBerkasCount =
    REQUIRED_BERKAS.length - flow.uploadedBerkasCount;

  const navItems: DashboardNavItem[] = [
    { href: "/daftar", label: "Dashboard", icon: "dashboard", exact: true },
    { href: "/daftar/biodata", label: "Biodata", icon: "biodata" },
    {
      href: "/daftar/pilih-jalur",
      label: "Jalur & Prodi",
      icon: "jalur",
      disabled: !flow.biodataReady,
      lockedReason: "Lengkapi biodata terlebih dahulu",
    },
    {
      href: "/daftar/berkas",
      label: "Unggah Berkas",
      icon: "berkas",
      badge:
        flow.hasPendaftaran && missingBerkasCount > 0
          ? missingBerkasCount
          : undefined,
      disabled: !flow.biodataReady || !flow.hasPendaftaran,
      lockedReason: !flow.biodataReady
        ? "Lengkapi biodata terlebih dahulu"
        : "Pilih jalur & program studi terlebih dahulu",
    },
    {
      href: "/daftar/pembayaran",
      label: "Pembayaran",
      icon: "pembayaran",
      disabled:
        !flow.biodataReady || !flow.hasPendaftaran || !flow.allBerkasUploaded,
      lockedReason: !flow.biodataReady
        ? "Lengkapi biodata terlebih dahulu"
        : !flow.hasPendaftaran
          ? "Pilih jalur & program studi terlebih dahulu"
          : "Unggah seluruh 4 berkas wajib terlebih dahulu",
    },
    {
      href: "/daftar/status",
      label: "Status Seleksi",
      icon: "status",
      disabled: !flow.biodataReady || !flow.hasPendaftaran,
      lockedReason: !flow.biodataReady
        ? "Lengkapi biodata terlebih dahulu"
        : "Pilih jalur & program studi terlebih dahulu",
    },
  ];

  const displayName =
    ctx.pendaftar.nama_lengkap ||
    ctx.session.user.email?.split("@")[0] ||
    "Pendaftar";

  return (
    <DashboardShell
      brandTitle="SPMB 2026"
      brandSubtitle="Panel Pendaftar"
      userName={displayName}
      userEmail={ctx.session.user.email ?? ""}
      navItems={navItems}
      pageHeaders={{
        "/daftar/biodata": {
          title: "Biodata Calon Pendaftar",
          subtitle:
            "Lengkapi data diri, sekolah asal, dan data orang tua Anda.",
        },
        "/daftar/pilih-jalur": {
          title: "Pilih Jalur & Program Studi",
          subtitle:
            "Tentukan jalur seleksi dan prodi tujuan untuk mendapatkan nomor pendaftaran.",
        },
        "/daftar/berkas": {
          title: "Unggah Berkas Persyaratan",
          subtitle:
            "Format JPG, PNG, atau PDF dengan ukuran maksimum 2MB per berkas.",
        },
        "/daftar/pembayaran": {
          title: "Pembayaran Pendaftaran",
          subtitle:
            "Selesaikan biaya pendaftaran dan unggah bukti transfer manual.",
        },
        "/daftar/status": {
          title: "Status Pendaftaran & Seleksi",
          subtitle:
            "Pantau tahapan verifikasi berkas hingga pengumuman hasil seleksi.",
        },
        "/daftar/profil": {
          title: "Profil Saya",
          subtitle: "Informasi akun login dan ringkasan identitas pendaftar.",
        },
      }}
      profileHref="/daftar/profil"
      sidebarCardTitle={
        flow.hasPendaftaran && flow.allBerkasUploaded
          ? "Progres Seleksi"
          : "Langkah Berikutnya"
      }
      sidebarCardDesc={
        !flow.biodataReady
          ? "Isi data diri Anda untuk membuka pemilihan jalur & prodi."
          : !flow.hasPendaftaran
            ? "Pilih jalur seleksi & prodi untuk mendapat nomor pendaftaran."
            : !flow.allBerkasUploaded
              ? "Lengkapi 4 berkas wajib sebelum melanjutkan pembayaran."
              : "Cek status verifikasi berkas dan hasil kelulusan terbaru."
      }
      sidebarCardHref={flow.nextStepHref}
      sidebarCardCta={flow.nextStepLabel}
    >
      {children}
    </DashboardShell>
  );
}
