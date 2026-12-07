import { prisma } from "@/lib/prisma";
import { MasterDataClient } from "@/components/admin/MasterDataClient";

export const dynamic = "force-dynamic";

export default async function AdminMasterPage() {
  const [jurusanRows, persyaratanRows] = await Promise.all([
    prisma.jurusan.findMany({ orderBy: { id: "asc" } }),
    prisma.persyaratan.findMany({ orderBy: [{ wajib: "desc" }, { id: "asc" }] }),
  ]);

  return (
    <MasterDataClient
      jurusanList={jurusanRows}
      persyaratanList={persyaratanRows}
    />
  );
}
