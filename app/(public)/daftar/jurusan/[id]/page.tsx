import { notFound, redirect } from "next/navigation";
import { getCurrentApplicant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rekomendasiJurusanByKeywords } from "@/lib/spmb";
import { JurusanDetailClient } from "@/components/daftar/JurusanDetailClient";

export default async function DaftarJurusanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    redirect("/login");
  }

  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    notFound();
  }

  const [jurusan, allJurusan, existing] = await Promise.all([
    prisma.jurusan.findUnique({ where: { id } }),
    prisma.jurusan.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
    }),
    prisma.pendaftaran.findFirst({
      where: { user_id: ctx.user.id },
      select: { no_pendaftaran: true },
    }),
  ]);

  if (!jurusan) {
    notFound();
  }

  const initialRecommendations = rekomendasiJurusanByKeywords(
    jurusan,
    allJurusan,
    2
  );

  return (
    <JurusanDetailClient
      initialJurusan={jurusan}
      allJurusan={allJurusan}
      initialRecommendations={initialRecommendations}
      hasExistingPendaftaran={Boolean(existing)}
      existingNoPendaftaran={existing?.no_pendaftaran ?? null}
    />
  );
}
