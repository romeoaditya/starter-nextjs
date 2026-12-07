import { redirect } from "next/navigation";
import { getCurrentApplicant } from "@/lib/auth";
import { ProfilFormClient } from "@/components/daftar/ProfilFormClient";

export default async function ProfilPage() {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    redirect("/login");
  }

  return (
    <ProfilFormClient
      initialData={{
        nama: ctx.user.nama,
        email: ctx.user.email,
        asal_sekolah: ctx.user.asal_sekolah ?? "",
        no_hp: ctx.user.no_hp ?? "",
      }}
    />
  );
}
