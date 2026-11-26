import { NextResponse } from "next/server";
import { getCurrentPendaftar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isBiodataComplete } from "@/lib/spmb";

async function generateNoPendaftaran(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `SPMB-${year}-`;

  const latest = await prisma.pendaftaran.findFirst({
    where: {
      no_pendaftaran: { startsWith: prefix },
    },
    orderBy: { id: "desc" },
    select: { no_pendaftaran: true },
  });

  let nextSeq = 1;
  if (latest) {
    const tail = latest.no_pendaftaran.slice(prefix.length);
    const parsed = Number.parseInt(tail, 10);
    if (!Number.isNaN(parsed)) {
      nextSeq = parsed + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(6, "0")}`;
}

export async function GET() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pendaftaran = await prisma.pendaftaran.findMany({
    where: { pendaftar_id: ctx.pendaftar.id },
    include: {
      jalur_seleksi: true,
      program_studi: true,
      berkas_pendaftar: {
        orderBy: { uploaded_at: "desc" },
      },
      pembayaran: {
        orderBy: { created_at: "desc" },
      },
      nilai_seleksi: true,
    },
    orderBy: { tanggal_daftar: "desc" },
  });

  return NextResponse.json({ pendaftaran });
}

export async function POST(request: Request) {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (!isBiodataComplete(ctx.pendaftar)) {
      return NextResponse.json(
        {
          error:
            "Lengkapi biodata terlebih dahulu sebelum memilih jalur & program studi.",
        },
        { status: 400 }
      );
    }

    const existingAny = await prisma.pendaftaran.findFirst({
      where: { pendaftar_id: ctx.pendaftar.id },
      select: { id: true, no_pendaftaran: true },
    });

    if (existingAny) {
      return NextResponse.json(
        {
          error: `Anda sudah memiliki pendaftaran aktif (${existingAny.no_pendaftaran}). Satu akun hanya dapat memilih satu jalur & program studi.`,
        },
        { status: 409 }
      );
    }

    const body = await request.json();
    const jalurId = Number(body?.jalur_id);
    const prodiId = Number(body?.program_studi_id);

    if (!Number.isInteger(jalurId) || !Number.isInteger(prodiId)) {
      return NextResponse.json(
        { error: "Jalur seleksi dan program studi wajib dipilih." },
        { status: 400 }
      );
    }

    const [jalur, prodi] = await Promise.all([
      prisma.jalurSeleksi.findFirst({
        where: { id: jalurId, is_aktif: true },
      }),
      prisma.programStudi.findFirst({
        where: { id: prodiId, is_aktif: true },
      }),
    ]);

    if (!jalur) {
      return NextResponse.json(
        { error: "Jalur seleksi tidak ditemukan atau sudah tidak aktif." },
        { status: 404 }
      );
    }

    if (!prodi) {
      return NextResponse.json(
        { error: "Program studi tidak ditemukan atau sudah tidak aktif." },
        { status: 404 }
      );
    }

    const duplicate = await prisma.pendaftaran.findFirst({
      where: {
        pendaftar_id: ctx.pendaftar.id,
        jalur_id: jalurId,
        program_studi_id: prodiId,
      },
      select: { id: true },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: "Anda sudah terdaftar pada jalur dan program studi ini." },
        { status: 409 }
      );
    }

    const biodataReady = isBiodataComplete(ctx.pendaftar);
    const statusPendaftaran = biodataReady ? "menunggu_pembayaran" : "draft";

    let created = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const noPendaftaran = await generateNoPendaftaran();
      try {
        created = await prisma.pendaftaran.create({
          data: {
            no_pendaftaran: noPendaftaran,
            pendaftar_id: ctx.pendaftar.id,
            jalur_id: jalurId,
            program_studi_id: prodiId,
            status_pendaftaran: statusPendaftaran,
            status_kelulusan: "belum_diumumkan",
            tanggal_daftar: new Date(),
          },
          include: {
            jalur_seleksi: true,
            program_studi: true,
          },
        });
        break;
      } catch (err: unknown) {
        const isUniqueErr =
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          (err as { code?: string }).code === "P2002";
        if (!isUniqueErr || attempt === 2) {
          throw err;
        }
      }
    }

    return NextResponse.json(
      {
        message: "Pendaftaran berhasil dibuat.",
        pendaftaran: created,
        biodata_lengkap: biodataReady,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create pendaftaran error:", error);
    return NextResponse.json(
      { error: "Gagal membuat pendaftaran baru." },
      { status: 500 }
    );
  }
}
