import { NextResponse } from "next/server";
import { getCurrentPendaftar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateBiodataInput } from "@/lib/spmb";

export async function GET() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ pendaftar: ctx.pendaftar });
}

export async function PUT(request: Request) {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Payload tidak valid." },
        { status: 400 }
      );
    }

    const { data, errors } = validateBiodataInput(
      body as Record<string, unknown>
    );

    if (errors || !data) {
      return NextResponse.json(
        { error: "Data biodata belum valid.", errors },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const pendaftar = await tx.pendaftar.update({
        where: { id: ctx.pendaftar.id },
        data,
      });

      // Draft registrations automatically advance once biodata is complete
      await tx.pendaftaran.updateMany({
        where: {
          pendaftar_id: ctx.pendaftar.id,
          status_pendaftaran: "draft",
        },
        data: {
          status_pendaftaran: "menunggu_pembayaran",
        },
      });

      return pendaftar;
    });

    return NextResponse.json({
      message: "Biodata berhasil disimpan.",
      pendaftar: updated,
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        {
          error: "NIK sudah terdaftar pada akun pendaftar lain.",
          errors: { nik: "NIK sudah digunakan oleh pendaftar lain." },
        },
        { status: 409 }
      );
    }

    console.error("Update biodata error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan biodata." },
      { status: 500 }
    );
  }
}
