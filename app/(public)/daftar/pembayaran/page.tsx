import { redirect } from "next/navigation";
import { getCurrentPendaftar } from "@/lib/auth";
import { getApplicantFlowState } from "@/lib/daftar-guard";
import { loadApplicantPaymentsData } from "@/lib/payment/queries";
import { PembayaranClient } from "@/components/daftar/PembayaranClient";

export const dynamic = "force-dynamic";

export default async function PembayaranPage() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    redirect("/login");
  }

  const flow = await getApplicantFlowState(ctx.pendaftar);
  if (!flow.biodataReady) {
    redirect("/daftar/biodata");
  }
  if (!flow.hasPendaftaran) {
    redirect("/daftar/pilih-jalur");
  }
  if (!flow.allBerkasUploaded) {
    redirect("/daftar/berkas");
  }

  const { pendaftaranList, serverNowMs } = await loadApplicantPaymentsData(
    ctx.pendaftar.id
  );

  return (
    <PembayaranClient
      pendaftaranList={pendaftaranList}
      applicantInfo={{
        nama_lengkap:
          ctx.pendaftar.nama_lengkap || ctx.session.user.email || "Pendaftar",
        email: ctx.session.user.email ?? "",
        no_hp: ctx.pendaftar.no_hp ?? "-",
      }}
      initialNowMs={serverNowMs}
    />
  );
}
