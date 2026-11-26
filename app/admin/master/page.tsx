import { prisma } from "@/lib/prisma";
import {
  MasterDataClient,
  type JalurAdminRow,
} from "@/components/admin/MasterDataClient";

export default async function AdminMasterPage() {
  const [jalurRows, prodiRows] = await Promise.all([
    prisma.jalurSeleksi.findMany({ orderBy: { id: "asc" } }),
    prisma.programStudi.findMany({ orderBy: { id: "asc" } }),
  ]);

  const jalurList: JalurAdminRow[] = jalurRows.map((j) => ({
    id: j.id,
    kode_jalur: j.kode_jalur,
    nama_jalur: j.nama_jalur,
    tahun_akademik: j.tahun_akademik,
    biaya_pendaftaran: j.biaya_pendaftaran,
    tanggal_buka: j.tanggal_buka.toISOString(),
    tanggal_tutup: j.tanggal_tutup.toISOString(),
    is_aktif: j.is_aktif,
  }));

  return <MasterDataClient jalurList={jalurList} prodiList={prodiRows} />;
}
