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

  const pendingBerkas = await prisma.berkasPendaftaran.count({
    where: { status_validasi: "Menunggu" },
  });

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
    { href: "/admin/pengaturan", label: "Pengaturan", icon: "pengaturan" },
  ];

  const adminName = session.user.name || session.user.email?.split("@")[0] || "Admin";

  return (
    <DashboardShell
      brandTitle="SMK Tunas Media"
      brandSubtitle="Panel Admin SPMB"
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
            "Filter status verifikasi, pembayaran, dan jurusan pilihan calon murid.",
        },
        "/admin/master": {
          title: "Master Data SPMB",
          subtitle:
            "Kelola kompetensi keahlian (jurusan) dan daftar persyaratan unggah berkas.",
        },
        "/admin/verifikasi": {
          title: "Verifikasi Berkas Pendaftar",
          subtitle:
            "Periksa berkas calon murid per pendaftar, tinjau file, lalu setujui atau tolak.",
        },
        "/admin/pengaturan": {
          title: "Pengaturan Sistem & Akun",
          subtitle:
            "Informasi akun pengelola serta konfigurasi biaya dan batas pilihan SPMB.",
        },
      }}
    >
      {children}
    </DashboardShell>
  );
}
