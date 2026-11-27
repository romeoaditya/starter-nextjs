import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/layout/DashboardShell";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getAuthSession();

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "admin") {
    redirect("/daftar");
  }

  const [pendingBerkas, pendingPembayaran] = await Promise.all([
    prisma.berkasPendaftar.count({ where: { status_validasi: "menunggu" } }),
    prisma.pembayaran.count({
      where: {
        status_bayar: "pending",
        bukti_bayar_path: { not: null },
      },
    }),
  ]);

  const navItems: DashboardNavItem[] = [
    { href: "/admin/dashboard", label: "Dashboard", icon: "dashboard", exact: true },
    { href: "/admin/pendaftaran", label: "Pendaftaran", icon: "pendaftaran" },
    { href: "/admin/master", label: "Master Data", icon: "master" },
    {
      href: "/admin/verifikasi",
      label: "Verifikasi Berkas",
      icon: "verifikasi",
      badge: pendingBerkas > 0 ? pendingBerkas : undefined,
    },
    {
      href: "/admin/pembayaran",
      label: "Pembayaran",
      icon: "pembayaran",
      badge: pendingPembayaran > 0 ? pendingPembayaran : undefined,
    },
    { href: "/admin/nilai", label: "Nilai & Kelulusan", icon: "nilai" },
    { href: "/admin/pengaturan", label: "Pengaturan", icon: "pengaturan" },
  ];

  const adminName = session.user.email?.split("@")[0] || "Admin";

  return (
    <DashboardShell
      brandTitle="SPMB 2026"
      brandSubtitle="Panel Admin"
      userName={adminName}
      userEmail={session.user.email ?? ""}
      navItems={navItems}
      profileHref="/admin/pengaturan"
      profileLabel="Pengaturan Akun"
      searchConfig={{
        actionPath: "/admin/pendaftaran",
        placeholder: "Cari nama / no. pendaftaran...",
      }}
      pageHeaders={{
        "/admin/pendaftaran": {
          title: "Data Pendaftaran",
          subtitle:
            "Filter status dan jalur seleksi, lalu klik baris untuk melihat detail.",
        },
        "/admin/master": {
          title: "Master Data SPMB",
          subtitle:
            "Kelola data jalur seleksi dan program studi yang dibuka.",
        },
        "/admin/verifikasi": {
          title: "Verifikasi Berkas Pendaftar",
          subtitle:
            "Tinjau berkas yang diunggah calon pendaftar dan lakukan validasi.",
        },
        "/admin/pembayaran": {
          title: "Monitoring & Konfirmasi Pembayaran",
          subtitle:
            "Konfirmasi transfer manual yang masuk atau pantau riwayat tagihan.",
        },
        "/admin/nilai": {
          title: "Nilai Seleksi & Kelulusan",
          subtitle:
            "Input nilai rapor, CBT, wawancara serta tetapkan kelulusan peserta.",
        },
        "/admin/pengaturan": {
          title: "Pengaturan Panel Admin",
          subtitle: "Informasi akun admin dan konfigurasi bobot seleksi aktif.",
        },
      }}
      sidebarCardTitle="Antrian Verifikasi"
      sidebarCardDesc={`${pendingBerkas} berkas & ${pendingPembayaran} pembayaran menunggu tindakan.`}
      sidebarCardHref="/admin/pendaftaran"
      sidebarCardCta="Buka Pendaftaran"
    >
      {children}
    </DashboardShell>
  );
}
