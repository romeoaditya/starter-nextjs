import { notFound, redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rekomendasiJurusanByKeywords } from "@/lib/spmb";
import { JurusanDetailClient } from "@/components/daftar/JurusanDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminMasterJurusanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAuthSession();
  if (!session?.user || session.user.role !== "admin") {
    redirect("/login");
  }

  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    notFound();
  }

  const [jurusan, allJurusan] = await Promise.all([
    prisma.jurusan.findUnique({
      where: { id },
      include: {
        _count: {
          select: { detail_pendaftaran: true },
        },
      },
    }),
    prisma.jurusan.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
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
      hasExistingPendaftaran={false}
      existingNoPendaftaran={null}
      basePath="/admin/master/jurusan"
      backHref="/admin/master"
      isAdminView
      applicantCount={jurusan._count.detail_pendaftaran}
    />
  );
}
