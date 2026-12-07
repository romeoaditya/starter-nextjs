import { notFound } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rekomendasiJurusanByKeywords } from "@/lib/spmb";
import { JurusanDetailClient } from "@/components/daftar/JurusanDetailClient";

export const dynamic = "force-dynamic";

export default async function PublicJurusanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    notFound();
  }

  const [session, jurusan, allJurusan] = await Promise.all([
    getAuthSession(),
    prisma.jurusan.findUnique({ where: { id } }),
    prisma.jurusan.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
    }),
  ]);

  if (!jurusan || !jurusan.is_aktif) {
    notFound();
  }

  const isApplicantSignedIn = session?.user?.role === "pendaftar";
  const existing = isApplicantSignedIn
    ? await prisma.pendaftaran.findFirst({
        where: { user_id: Number(session.user.id) },
        select: { no_pendaftaran: true },
      })
    : null;

  const initialRecommendations = rekomendasiJurusanByKeywords(
    jurusan,
    allJurusan,
    2
  );

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <JurusanDetailClient
        initialJurusan={jurusan}
        allJurusan={allJurusan}
        initialRecommendations={initialRecommendations}
        hasExistingPendaftaran={Boolean(existing)}
        existingNoPendaftaran={existing?.no_pendaftaran ?? null}
        basePath="/jurusan"
        backHref="/#jurusan"
        isApplicantSignedIn={isApplicantSignedIn}
      />
    </main>
  );
}
