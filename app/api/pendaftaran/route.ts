import { NextResponse } from "next/server";
import { getCurrentApplicant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MAX_JURUSAN_PILIHAN, hitungTotalBayar } from "@/lib/spmb";

async function generateNoPendaftaran(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `SPMB-${year}-`;

  const latest = await prisma.pendaftaran.findFirst({
    where: { no_pendaftaran: { startsWith: prefix } },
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
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pendaftaran = await prisma.pendaftaran.findMany({
    where: { user_id: ctx.user.id },
    include: {
      detail_pendaftaran: {
        include: { jurusan: true },
        orderBy: { pilihan_ke: "asc" },
      },
      berkas_pendaftaran: {
        include: { persyaratan: true },
        orderBy: { uploaded_at: "desc" },
      },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json({ pendaftaran });
}

export async function POST(request: Request) {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const rawIds: unknown[] = Array.isArray(body?.jurusan_ids)
      ? body.jurusan_ids
      : [];

    const jurusanIds = rawIds.map((val) => Number(val));
    if (
      jurusanIds.length === 0 ||
      jurusanIds.some((id) => !Number.isInteger(id) || id <= 0)
    ) {
      return NextResponse.json(
        { error: "Pilih minimal 1 jurusan tujuan." },
        { status: 400 }
      );
    }

    if (jurusanIds.length > MAX_JURUSAN_PILIHAN) {
      return NextResponse.json(
        { error: `Pemilihan jurusan dibatasi maksimal ${MAX_JURUSAN_PILIHAN} jurusan.` },
        { status: 400 }
      );
    }

    const uniqueIds = new Set(jurusanIds);
    if (uniqueIds.size !== jurusanIds.length) {
      return NextResponse.json(
        { error: "Jurusan pilihan tidak boleh ganda." },
        { status: 400 }
      );
    }

    const activeJurusan = await prisma.jurusan.findMany({
      where: {
        id: { in: jurusanIds },
        is_aktif: true,
      },
      select: { id: true },
    });

    if (activeJurusan.length !== jurusanIds.length) {
      return NextResponse.json(
        { error: "Salah satu jurusan tidak ditemukan atau tidak aktif." },
        { status: 404 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const existing = await tx.pendaftaran.findFirst({
        where: { user_id: ctx.user.id },
        select: { id: true, no_pendaftaran: true },
      });

      if (existing) {
        throw new Error(`DUPLICATE_REG:${existing.no_pendaftaran}`);
      }

      const noPendaftaran = await generateNoPendaftaran();
      const totalBayar = hitungTotalBayar(jurusanIds.length);

      const pendaftaran = await tx.pendaftaran.create({
        data: {
          no_pendaftaran: noPendaftaran,
          user_id: ctx.user.id,
          total_bayar: totalBayar,
          metode_bayar: "qris",
          status_pembayaran: "Pending",
          status_verifikasi: "Menunggu",
        },
      });

      for (let i = 0; i < jurusanIds.length; i++) {
        await tx.detailPendaftaran.create({
          data: {
            pendaftaran_id: pendaftaran.id,
            jurusan_id: jurusanIds[i],
            pilihan_ke: i + 1,
          },
        });
      }

      return tx.pendaftaran.findUnique({
        where: { id: pendaftaran.id },
        include: {
          detail_pendaftaran: {
            include: { jurusan: true },
            orderBy: { pilihan_ke: "asc" },
          },
        },
      });
    });

    return NextResponse.json(
      {
        message: "Pendaftaran berhasil dibuat.",
        pendaftaran_id: created?.id,
        pendaftaran: created,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      error.message.startsWith("DUPLICATE_REG:")
    ) {
      const noReg = error.message.slice("DUPLICATE_REG:".length);
      return NextResponse.json(
        {
          error: `Anda sudah memiliki pendaftaran aktif (${noReg}). Pendaftaran ganda tidak diizinkan.`,
        },
        { status: 409 }
      );
    }

    console.error("Create pendaftaran error:", error);
    return NextResponse.json(
      { error: "Gagal membuat pendaftaran." },
      { status: 500 }
    );
  }
}
