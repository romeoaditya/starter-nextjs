import { redirect } from "next/navigation";
import { getCurrentPendaftar } from "@/lib/auth";
import { getApplicantFlowState } from "@/lib/daftar-guard";
import {
  BiodataForm,
  type BiodataInitialValues,
} from "@/components/daftar/BiodataForm";

export default async function BiodataPage() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    redirect("/login");
  }

  const flow = await getApplicantFlowState(ctx.pendaftar);

  const p = ctx.pendaftar;
  const initialValues: BiodataInitialValues = {
    nik: p.nik ?? "",
    nisn: p.nisn ?? "",
    nama_lengkap: p.nama_lengkap ?? "",
    jenis_kelamin: p.jenis_kelamin ?? "",
    tempat_lahir: p.tempat_lahir ?? "",
    tanggal_lahir: p.tanggal_lahir
      ? p.tanggal_lahir.toISOString().slice(0, 10)
      : "",
    agama: p.agama ?? "",
    no_hp: p.no_hp ?? "",
    alamat: p.alamat ?? "",
    asal_sekolah: p.asal_sekolah ?? "",
    jurusan_sekolah: p.jurusan_sekolah ?? "",
    tahun_lulus: p.tahun_lulus ? String(p.tahun_lulus) : "",
    nama_ayah: p.nama_ayah ?? "",
    nama_ibu: p.nama_ibu ?? "",
    pekerjaan_ortu: p.pekerjaan_ortu ?? "",
  };

  return (
    <BiodataForm
      initialValues={initialValues}
      nextHref={flow.hasPendaftaran ? flow.nextStepHref : "/daftar/pilih-jalur"}
      nextLabel={
        flow.hasPendaftaran
          ? `Simpan & ${flow.nextStepLabel}`
          : "Simpan & Lanjut Pilih Jalur"
      }
    />
  );
}
